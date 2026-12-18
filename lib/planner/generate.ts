// One brief in, a complete first plan out. Pure and offline: no network, no randomness except ids.
// Items made here carry `auto: true`; anything the couple edits becomes theirs (`auto: false`) and
// is never replaced when the plan is regenerated.
import { addDays, emptyData, seedTasks, uid } from "./logic";
import { DECOR_BY_STYLE, NEEDS, STYLES, VIEWS, isVenueNeed, needsFor, quantity, tierIndex, viewPremium, type Need } from "./market";
import { defaultMenu, menuTotals } from "./menu";
import { CEREMONY_KINDS, CHECKLIST, DAY_TEMPLATES, PHASES, POST_CHECKLIST, RISK_TEMPLATES } from "./templates";
import type { Brief, BudgetItem, Ceremony, Currency, DayItem, PlannerData, Risk, WeddingProfile } from "./types";

/** Reference JPY→VND rate used only when the couple has not entered their own (editable in Settings). */
export const REFERENCE_FX = { jpyToVnd: 170, date: "2026-12-01", source: "Tỷ giá tham khảo, hãy cập nhật" };

export function defaultBrief(): Brief {
  return {
    partnerA: "", partnerB: "", date: "", dateFlexible: false, country: "VN", cityVN: "", cityJP: "",
    guestsBride: 100, guestsGroom: 100, guestsFromJP: 0, budget: 0, currency: "VND", tier: "mid",
    style: "classic", priorities: ["photo", "food"], ceremonies: ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn"], views: ["indoor"],
  };
}

/** Older plans made with the wizard have a profile but no brief: rebuild the brief from it. */
export function briefFromProfile(p: WeddingProfile): Brief {
  const kinds = p.ceremonies.map((c) => c.kind);
  const hasVN = p.ceremonies.some((c) => c.country === "VN"), hasJP = p.ceremonies.some((c) => c.country === "JP");
  const half = Math.round((p.guestTarget || 0) / 2);
  return {
    ...defaultBrief(), partnerA: p.partnerA, partnerB: p.partnerB, date: p.weddingDate,
    country: hasVN && hasJP ? "both" : hasJP ? "JP" : "VN",
    cityVN: hasJP && !hasVN ? "" : p.city, cityJP: hasJP && !hasVN ? p.city : "",
    guestsBride: half, guestsGroom: (p.guestTarget || 0) - half, budget: p.budgetTotal, currency: p.budgetCurrency,
    ceremonies: kinds.length ? kinds : defaultBrief().ceremonies,
  };
}

export function briefProblems(b: Brief): string[] {
  const out: string[] = [];
  if (!b.partnerA.trim() || !b.partnerB.trim()) out.push("Nhập tên hai bạn");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) out.push("Chọn ngày (hoặc tháng) cưới");
  if (b.country !== "JP" && !b.cityVN.trim()) out.push("Nhập thành phố ở Việt Nam");
  if (b.country !== "VN" && !b.cityJP.trim()) out.push("Nhập thành phố ở Nhật");
  if (b.guestsBride + b.guestsGroom <= 0) out.push("Nhập số khách");
  return out;
}

const due = (wedding: string, phaseKey: string) => addDays(wedding, -(PHASES.find((p) => p.key === phaseKey)?.daysBefore ?? 0));

/** Booking deadline for a need: the deadline of the checklist task it belongs to (never in the past). */
export function needDeadline(n: Need, wedding: string, today: string): string {
  const row = CHECKLIST.find(([key]) => key === n.task);
  const d = row ? due(wedding, row[1]) : addDays(wedding, -120);
  return d < today && today < wedding ? today : d;
}

/** Average (mid-tier unless the couple chose otherwise) and the low–high range, in the need's currency. */
export function needCost(n: Need, b: Brief) {
  const q = quantity(n, b);
  const i = tierIndex(b.tier);
  const boost = b.priorities.includes(n.priority ?? "-") && i < 2 ? 1.15 : 1; // a priority gets a bit more room
  const view = isVenueNeed(n.key) ? 1 + viewPremium(b.views) : 1;            // sea / mountain / rooftop venues cost more
  return { qty: q, avg: Math.round(n.price[i] * q * boost * view), low: Math.round(n.price[0] * q * view), high: Math.round(n.price[2] * q * view) };
}

function relevantChecklistKeys(b: Brief): Set<string> {
  const keys = new Set(CHECKLIST.map(([k]) => k));
  const cross = b.country === "both" || b.guestsFromJP > 0;
  if (!cross) { keys.delete("visa"); keys.delete("flights"); }
  if (!b.ceremonies.includes("an-hoi") && !b.ceremonies.includes("dam-ngo")) keys.delete("engagement");
  return keys;
}

const keepUser = <T extends { auto?: boolean }>(items: T[]) => items.filter((x) => x.auto === false || x.auto === undefined);

/** Venue line: course + drinks by tier, course price lifted for view venues; the estimate follows the menu. */
function venueMenu(n: Need, guests: number, brief: Brief) {
  const menu = defaultMenu(n.country, guests, brief.tier);
  const lift = 1 + viewPremium(brief.views);
  menu.coursePrice = Math.round((menu.coursePrice * lift) / 1000) * 1000;
  return { menu, estimate: menuTotals(menu).total };
}

export function generatePlan(prev: PlannerData, brief: Brief, today: string): PlannerData {
  const base = { ...emptyData(), ...prev };
  const wedding = brief.date;
  const guests = brief.guestsBride + brief.guestsGroom;
  const style = STYLES.find((s) => s.key === brief.style) ?? STYLES[0];
  const city = brief.country === "JP" ? brief.cityJP : brief.cityVN;

  const ceremonies: Ceremony[] = CEREMONY_KINDS.filter((c) => brief.ceremonies.includes(c.kind))
    .filter((c) => brief.country === "both" || c.country === brief.country)
    .map((c) => {
      const old = prev.profile?.ceremonies.find((x) => x.kind === c.kind);
      const early = c.kind === "an-hoi" || c.kind === "dam-ngo";
      return old ?? {
        id: uid(), kind: c.kind, name: c.name, date: early ? addDays(wedding, c.kind === "an-hoi" ? -30 : -120) : wedding,
        time: "", location: c.country === "JP" ? brief.cityJP : brief.cityVN, country: c.country,
        guests: c.country === "JP" ? Math.max(brief.guestsFromJP, brief.country === "JP" ? guests : 0) : guests,
      };
    });

  const profile: WeddingProfile = {
    partnerA: brief.partnerA.trim(), partnerB: brief.partnerB.trim(), weddingDate: wedding,
    timezone: brief.country === "JP" ? "Asia/Tokyo" : "Asia/Ho_Chi_Minh",
    city: [brief.country !== "JP" ? brief.cityVN : "", brief.country !== "VN" ? brief.cityJP : ""].filter(Boolean).join(" + "),
    guestTarget: guests, budgetTotal: brief.budget, budgetCurrency: brief.currency, displayCurrency: brief.currency,
    fx: prev.profile?.fx ?? (brief.country === "both" || brief.currency === "JPY" || brief.guestsFromJP > 0 ? REFERENCE_FX : null),
    ceremonies, createdAt: prev.profile?.createdAt ?? new Date().toISOString(),
  };

  // Timeline: expert checklist filtered to this wedding; user's own/edited tasks are kept.
  const userTasks = keepUser(prev.tasks);
  const keys = relevantChecklistKeys(brief);
  const seeded = seedTasks(wedding, today);
  const allowedTitles = new Set(CHECKLIST.filter(([k]) => keys.has(k)).map((r) => r[3]));
  const taken = new Set(userTasks.map((t) => t.title));
  const tasks = [
    ...userTasks,
    ...seeded.filter((t) => allowedTitles.has(t.title) && !taken.has(t.title)).map((t) => ({ ...t, auto: true })),
  ];
  const validIds = new Set(tasks.map((t) => t.id));
  tasks.forEach((t) => { t.dependsOn = t.dependsOn.filter((d) => validIds.has(d)); });

  // Budget: one line per thing to book, with market average and range; plus a contingency line.
  const needs = needsFor(brief);
  const userBudget = keepUser(prev.budget);
  const keptNeeds = new Set(userBudget.map((x) => x.need).filter(Boolean));
  const budget: BudgetItem[] = [
    ...userBudget,
    ...needs.filter((n) => !keptNeeds.has(n.key)).map((n) => {
      const c = needCost(n, brief);
      return {
        id: uid(), category: n.category, name: n.label, currency: n.currency, estimate: c.avg, low: c.low, high: c.high,
        contract: 0, vendorId: null, payments: [], need: n.key, auto: true,
        ...(isVenueNeed(n.key) ? venueMenu(n, c.qty, brief) : {}),
        notes: `${c.qty > 1 ? `${c.qty} × ` : ""}giá tham khảo thị trường (${n.country === "VN" ? "VN" : "Nhật"}). Liên hệ: ${n.who}.`,
      };
    }),
  ];
  const contingencyCur: Currency = brief.currency;
  if (!userBudget.some((x) => x.need === "contingency") && brief.budget > 0)
    budget.push({ id: uid(), category: "Dự phòng", name: "Quỹ dự phòng (6%)", currency: contingencyCur,
      estimate: Math.round(brief.budget * 0.06), contract: 0, vendorId: null, payments: [], need: "contingency", auto: true,
      notes: "Cho chi phí phát sinh; chỉ dùng khi có báo giá bằng văn bản." });

  // Discovered vendors are kept only while their need still exists.
  const needKeys = new Set([...needs.map((n) => n.key), ...keptNeeds]);
  const vendors = prev.vendors.filter((v) => !v.auto || (v.need && needKeys.has(v.need)));

  // Wedding-day run sheets for the chosen ceremonies.
  const day: DayItem[] = keepUser(prev.day);
  const addDay = (tplKey: string, cer?: Ceremony) => {
    if (!cer || day.some((d) => d.ceremonyId === cer.id)) return;
    DAY_TEMPLATES[tplKey].items.forEach(([start, end, title, owner]) =>
      day.push({ id: uid(), ceremonyId: cer.id, start, end, title, location: cer.location, owner, notes: "", auto: true }));
  };
  addDay("vn-traditional", ceremonies.find((c) => c.kind === "tiec-vn") ?? ceremonies.find((c) => c.kind === "vu-quy"));
  addDay("jp-reception", ceremonies.find((c) => c.kind === "hiroen") ?? ceremonies.find((c) => c.kind === "kyoshiki"));

  // Risks relevant to this wedding, with a season note.
  const cross = brief.country === "both" || brief.guestsFromJP > 0;
  const month = Number(wedding.slice(5, 7));
  const userRisks = keepUser(prev.risks);
  const riskTitles = new Set(userRisks.map((r) => r.title));
  const risks: Risk[] = [
    ...userRisks,
    ...RISK_TEMPLATES.filter(([title, cat]) => cross || !(cat === "Giấy tờ" || cat === "Di chuyển" || title.includes("tỷ giá") || title.includes("ngôn ngữ")))
      .filter(([title]) => !riskTitles.has(title))
      .map(([title, category, likelihood, impact, mitigation, contingency]) => ({
        id: uid(), title, category, owner: "", status: "open" as const, auto: true, mitigation, contingency,
        likelihood: title.startsWith("Mưa") ? (month >= 5 && month <= 10 ? 4 : 2) : likelihood, impact,
      })),
  ];

  // Outdoor or far-away settings bring their own risks.
  const views = VIEWS.filter((v) => brief.views?.includes(v.key));
  if (views.some((v) => v.outdoor) && !risks.some((r) => r.title.startsWith("Tiệc ngoài trời")))
    risks.push({ id: uid(), title: "Tiệc ngoài trời gặp mưa, gió hoặc nắng nóng", category: "Thời tiết", likelihood: month >= 5 && month <= 10 ? 4 : 3, impact: 4,
      mitigation: "Hỏi địa điểm phương án sảnh trong nhà; đặt lều/nhà bạt dự phòng; quạt, ô, nước mát cho khách.", contingency: "Chuyển nghi lễ vào sảnh; rút gọn phần ngoài trời.", owner: "", status: "open", auto: true });
  if (views.some((v) => v.far) && !risks.some((r) => r.title.startsWith("Địa điểm xa")))
    risks.push({ id: uid(), title: "Địa điểm xa trung tâm: khách đi lại và lưu trú", category: "Di chuyển", likelihood: 3, impact: 3,
      mitigation: "Thuê xe đưa đón theo giờ cố định; giữ phòng gần địa điểm cho khách ở xa.", contingency: "Livestream cho khách không đi được.", owner: "", status: "open", auto: true });

  // Concept: palette and decor list from the chosen style; mood board keeps the couple's picks.
  const userDecor = keepUser(prev.concept.decor);
  const concept = {
    ...base.concept,
    theme: prev.concept.theme && prev.brief?.style === brief.style ? prev.concept.theme : style.label,
    style: style.key, palette: prev.brief?.style === brief.style && prev.concept.palette.length ? prev.concept.palette : style.palette,
    decor: [...userDecor, ...(DECOR_BY_STYLE[style.key] ?? []).filter((n) => !userDecor.some((d) => d.name === n))
      .map((name) => ({ id: uid(), name, qty: 1, owner: "", done: false, auto: true }))],
  };

  // Seating: ten per table at the main reception.
  const userTables = keepUser(prev.tables);
  const tables = [...userTables, ...(userTables.length ? [] : Array.from({ length: Math.ceil(guests / 10) }, (_, i) => ({
    id: uid(), name: `Bàn ${i + 1}`, capacity: 10, event: ceremonies.find((c) => c.kind === "tiec-vn" || c.kind === "hiroen")?.name ?? "Tiệc cưới", auto: true,
  })))];

  // Travel for guests coming from Japan.
  const trips = keepUser(prev.trips), hotels = keepUser(prev.hotels);
  if (cross && brief.guestsFromJP > 0 && !trips.length) {
    trips.push({ id: uid(), who: "Khách từ Nhật", people: brief.guestsFromJP, from: brief.cityJP || "Tokyo", to: brief.cityVN || city,
      flight: "", depart: addDays(wedding, -2), arrive: addDays(wedding, -2), pickup: true, status: "planning", notes: "Gom lịch bay, đặt vé đoàn sớm 3–4 tháng.", auto: true });
    hotels.push({ id: uid(), name: `Khách sạn gần địa điểm (${brief.cityVN || city})`, city: brief.cityVN || city, checkIn: addDays(wedding, -2),
      checkOut: addDays(wedding, 1), rooms: Math.ceil(brief.guestsFromJP / 2), guests: "Khách từ Nhật", booked: false, auto: true });
  }

  const inv = prev.invitation;
  const invitation = inv.message ? inv : {
    ...inv, hostsA: inv.hostsA || profile.partnerA, hostsB: inv.hostsB || profile.partnerB, rsvpBy: addDays(wedding, -21),
    style: (brief.style === "modern" ? "modern" : brief.style === "garden" || brief.style === "vintage" ? "floral" : "classic") as "classic" | "floral" | "modern",
    message: `Trân trọng kính mời bạn đến chung vui cùng ${profile.partnerA} & ${profile.partnerB} trong ngày trọng đại của chúng tôi.`,
  };

  return {
    ...base, profile, brief, tasks, budget, vendors, day, risks, concept, tables, trips, hotels, invitation,
    postChecklist: prev.postChecklist.length ? prev.postChecklist : POST_CHECKLIST.map((title) => ({ id: uid(), title, done: false })),
  };
}

export { NEEDS };
