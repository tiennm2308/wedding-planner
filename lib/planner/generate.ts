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

export function validIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
}

/** Keep the existing split when changing total; new plans start with an equal split. */
export function withGuestTotal(b: Brief, total: number): Brief {
  const before = b.guestsBride + b.guestsGroom;
  const guestsBride = Math.round(total * (before > 0 ? b.guestsBride / before : 0.5));
  return { ...b, guestsBride, guestsGroom: total - guestsBride };
}

export function briefProblems(b: Brief): string[] {
  const out: string[] = [];
  if (!validIsoDate(b.date)) out.push("Chọn ngày (hoặc tháng) cưới");
  if (b.country !== "JP" && !b.cityVN.trim()) out.push("Nhập thành phố ở Việt Nam");
  if (b.country !== "VN" && !b.cityJP.trim()) out.push("Nhập thành phố ở Nhật");
  if (![b.guestsBride, b.guestsGroom, b.guestsFromJP].every((n) => Number.isInteger(n) && n >= 0 && n <= 10000) || b.guestsBride + b.guestsGroom <= 0 || b.guestsBride + b.guestsGroom > 10000) out.push("Nhập tổng số khách từ 1 đến 10.000");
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
      const suggested = {
        id: old?.id ?? uid(), kind: c.kind, name: c.name, date: early ? addDays(wedding, c.kind === "an-hoi" ? -30 : -120) : wedding,
        time: "", location: c.country === "JP" ? brief.cityJP : brief.cityVN, country: c.country,
        guests: c.country === "JP" ? Math.max(brief.guestsFromJP, brief.country === "JP" ? guests : Math.round(guests * 0.3)) : guests,
      };
      const previous = prev.brief;
      if (!old || !previous || !validIsoDate(previous.date)) return old ?? suggested;
      const oldDate = early ? addDays(previous.date, c.kind === "an-hoi" ? -30 : -120) : previous.date;
      const oldLocation = c.country === "JP" ? previous.cityJP : previous.cityVN;
      const oldTotal = previous.guestsBride + previous.guestsGroom;
      const oldGuests = c.country === "JP" ? Math.max(previous.guestsFromJP, previous.country === "JP" ? oldTotal : Math.round(oldTotal * 0.3)) : oldTotal;
      const legacyJP = c.country === "JP" && previous.country === "both" && previous.guestsFromJP === 0 && old.guests === 0;
      return { ...old, date: old.date === oldDate ? suggested.date : old.date,
        location: old.location === oldLocation ? suggested.location : old.location,
        guests: old.guests === oldGuests || legacyJP ? suggested.guests : old.guests };
    });

  const profile: WeddingProfile = {
    partnerA: brief.partnerA.trim() || "Cô dâu", partnerB: brief.partnerB.trim() || "Chú rể", weddingDate: wedding,
    timezone: brief.country === "JP" ? "Asia/Tokyo" : "Asia/Ho_Chi_Minh",
    city: [brief.country !== "JP" ? brief.cityVN : "", brief.country !== "VN" ? brief.cityJP : ""].filter(Boolean).join(" + "),
    guestTarget: guests, budgetTotal: brief.budget, budgetCurrency: brief.currency, displayCurrency: prev.profile?.displayCurrency ?? brief.currency,
    fx: prev.profile?.fx ?? (brief.country === "both" || brief.currency === "JPY" || brief.guestsFromJP > 0 ? REFERENCE_FX : null),
    ceremonies, createdAt: prev.profile?.createdAt ?? new Date().toISOString(),
  };

  // Timeline: expert checklist filtered to this wedding; user's own/edited tasks are kept.
  const keys = relevantChecklistKeys(brief);
  const seeded = seedTasks(wedding, today);
  const templateKey = (t: typeof seeded[number]) => t.templateKey ?? CHECKLIST.find((r) => r[3] === t.title)?.[0];
  const existingByKey = new Map<string, typeof seeded[number]>();
  for (const t of prev.tasks) {
    const key = templateKey(t);
    if (key && (!existingByKey.has(key) || !t.auto)) existingByKey.set(key, t);
  }
  const idMap = new Map(seeded.map((t) => [t.id, existingByKey.get(t.templateKey!)?.id ?? t.id]));
  const userTasks = prev.tasks.filter((t) => !t.auto || t.status !== "todo" || !!t.owner || !!t.notes);
  const keptIds = new Set(userTasks.map((t) => t.id));
  const generated = seeded.filter((t) => keys.has(t.templateKey!) && !keptIds.has(idMap.get(t.id)!))
    .map((t) => ({ ...t, id: idMap.get(t.id)!, dependsOn: t.dependsOn.map((id) => idMap.get(id) ?? id), auto: true }));
  const combined = [...userTasks, ...generated];
  const validIds = new Set(combined.map((t) => t.id));
  const tasks = combined.map((t) => ({ ...t, templateKey: templateKey(t), dependsOn: t.dependsOn.filter((id) => validIds.has(id)) }));

  // Budget: one line per thing to book, with market average and range; plus a contingency line.
  const needs = needsFor(brief);
  const userBudget = prev.budget.filter((x) => !x.auto || x.contract > 0 || x.payments.length > 0 || !!x.vendorId || x.included === false);
  const previousBudgetIds = new Map(prev.budget.filter((x) => x.need).map((x) => [x.need, x.id]));
  const keptNeeds = new Set(userBudget.map((x) => x.need).filter(Boolean));
  const budget: BudgetItem[] = [
    ...userBudget,
    ...needs.filter((n) => !keptNeeds.has(n.key)).map((n) => {
      const c = needCost(n, brief);
      return {
        id: previousBudgetIds.get(n.key) ?? uid(), category: n.category, name: n.label, currency: n.currency, estimate: c.avg, low: c.low, high: c.high,
        contract: 0, vendorId: null, payments: [], need: n.key, auto: true,
        ...(isVenueNeed(n.key) ? venueMenu(n, c.qty, brief) : {}),
        notes: `${c.qty > 1 ? `${c.qty} × ` : ""}giá tham khảo thị trường (${n.country === "VN" ? "VN" : "Nhật"}). Liên hệ: ${n.who}.`,
      };
    }),
  ];
  const contingencyCur: Currency = brief.currency;
  if (!userBudget.some((x) => x.need === "contingency") && brief.budget > 0)
    budget.push({ id: previousBudgetIds.get("contingency") ?? uid(), category: "Dự phòng", name: "Quỹ dự phòng (6%)", currency: contingencyCur,
      estimate: Math.round(brief.budget * 0.06), contract: 0, vendorId: null, payments: [], need: "contingency", auto: true,
      notes: "Cho chi phí phát sinh; chỉ dùng khi có báo giá bằng văn bản." });

  // Discovered vendors are kept only while their need still exists.
  const needKeys = new Set([...needs.map((n) => n.key), ...keptNeeds]);
  const selectedVendorIds = new Set(budget.map((item) => item.vendorId).filter(Boolean));
  const vendors = prev.vendors.filter((v) => !v.auto || selectedVendorIds.has(v.id) || v.status !== "research" || (v.need && needKeys.has(v.need)));

  // Wedding-day run sheets for the chosen ceremonies.
  const day: DayItem[] = keepUser(prev.day);
  const addDay = (tplKey: string, cer?: Ceremony) => {
    if (!cer) return;
    const existing = prev.day.filter((d) => d.ceremonyId === cer.id);
    if (existing.length) {
      // Preserve the whole ceremony's existing run sheet, not just the edited rows.
      const previousLocation = prev.profile?.ceremonies.find((c) => c.id === cer.id)?.location;
      day.push(...existing.filter((d) => d.auto).map((d) => ({ ...d, location: d.location === previousLocation ? cer.location : d.location })));
      return;
    }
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

  // Keep assigned tables and manual tables; reuse empty generated tables before adding any.
  const assigned = new Set(prev.guests.map((g) => g.tableId).filter(Boolean));
  const tables = prev.tables.filter((t) => !t.auto || assigned.has(t.id));
  let capacity = tables.reduce((sum, t) => sum + t.capacity, 0);
  const names = new Set(tables.map((t) => t.name));
  for (const t of prev.tables) {
    if (capacity >= guests) break;
    if (t.auto && !assigned.has(t.id)) { tables.push(t); capacity += t.capacity; names.add(t.name); }
  }
  let tableNumber = 1;
  while (capacity < guests) {
    while (names.has(`Bàn ${tableNumber}`)) tableNumber++;
    const name = `Bàn ${tableNumber++}`;
    names.add(name);
    tables.push({ id: uid(), name, capacity: 10, event: ceremonies.find((c) => c.kind === "tiec-vn" || c.kind === "hiroen")?.name ?? "Tiệc cưới", auto: true });
    capacity += 10;
  }

  // Travel for guests coming from Japan.
  const trips = keepUser(prev.trips), hotels = keepUser(prev.hotels);
  if (cross && brief.guestsFromJP > 0 && !trips.length) {
    trips.push({ id: uid(), who: "Khách từ Nhật", people: brief.guestsFromJP, from: brief.cityJP || "Tokyo", to: brief.cityVN || city,
      flight: "", depart: addDays(wedding, -2), arrive: addDays(wedding, -2), pickup: true, status: "planning", notes: "Gom lịch bay, đặt vé đoàn sớm 3–4 tháng.", auto: true });
    hotels.push({ id: uid(), name: `Khách sạn gần địa điểm (${brief.cityVN || city})`, city: brief.cityVN || city, checkIn: addDays(wedding, -2),
      checkOut: addDays(wedding, 1), rooms: Math.ceil(brief.guestsFromJP / 2), guests: "Khách từ Nhật", booked: false, auto: true });
  }

  const inv = prev.invitation;
  const messageFor = (a: string, b: string) => `Trân trọng kính mời bạn đến chung vui cùng ${a} & ${b} trong ngày trọng đại của chúng tôi.`;
  const previousProfile = prev.profile;
  const priorDate = prev.brief?.date;
  const invitation = {
    ...inv,
    hostsA: !inv.hostsA || inv.hostsA === previousProfile?.partnerA ? profile.partnerA : inv.hostsA,
    hostsB: !inv.hostsB || inv.hostsB === previousProfile?.partnerB ? profile.partnerB : inv.hostsB,
    rsvpBy: !inv.rsvpBy || (priorDate && validIsoDate(priorDate) && inv.rsvpBy === addDays(priorDate, -21)) ? addDays(wedding, -21) : inv.rsvpBy,
    style: inv.message ? inv.style : (brief.style === "modern" ? "modern" : brief.style === "garden" || brief.style === "vintage" ? "floral" : "classic") as "classic" | "floral" | "modern",
    message: !inv.message || (previousProfile && inv.message === messageFor(previousProfile.partnerA, previousProfile.partnerB)) ? messageFor(profile.partnerA, profile.partnerB) : inv.message,
  };

  return {
    ...base, profile, brief, tasks, budget, vendors, day, risks, concept, tables, trips, hotels, invitation,
    postChecklist: prev.postChecklist.length ? prev.postChecklist : POST_CHECKLIST.map((title) => ({ id: uid(), title, done: false })),
  };
}

export { NEEDS };
