import type {
  BudgetItem, Currency, Guest, PlannerData, Risk, SeatTable, TimelineTask, Venue, WeddingProfile,
} from "./types";
import { BUDGET_GUIDE, CHECKLIST, PHASES, POST_CHECKLIST, RISK_TEMPLATES, VENUE_CRITERIA } from "./templates";

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 12);

// ------------------------------------------------------------------ dates
export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / 86400000);
}

export function todayIso(tz = "Asia/Tokyo"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function countdown(weddingDate: string, now: Date = new Date(), tz = "Asia/Tokyo") {
  // Countdown to 00:00 of the wedding day in the wedding's time zone.
  const offsetMin = tzOffsetMinutes(tz, now);
  const target = Date.parse(weddingDate + "T00:00:00Z") - offsetMin * 60000;
  const ms = Math.max(0, target - now.getTime());
  return {
    past: target <= now.getTime(),
    days: Math.floor(ms / 86400000),
    hours: Math.floor((ms % 86400000) / 3600000),
    minutes: Math.floor((ms % 3600000) / 60000),
    seconds: Math.floor((ms % 60000) / 1000),
  };
}

export function tzOffsetMinutes(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

export function fmtDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" }) {
  if (!iso) return "–";
  const d = new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso);
  return isNaN(+d) ? iso : new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC", ...opts }).format(d);
}

// ------------------------------------------------------------------ money
export function fmtMoney(amount: number, currency: Currency, compact = false): string {
  return new Intl.NumberFormat(currency === "VND" ? "vi-VN" : "ja-JP", {
    style: "currency", currency, maximumFractionDigits: 0, notation: compact ? "compact" : "standard",
  }).format(Math.round(amount || 0));
}

/** Convert with the owner's dated manual rate; returns null when no rate is set. */
export function convert(amount: number, from: Currency, to: Currency, fx: WeddingProfile["fx"]): number | null {
  if (from === to) return Math.round(amount);
  if (!fx || !(fx.jpyToVnd > 0)) return null;
  return Math.round(from === "JPY" ? amount * fx.jpyToVnd : amount / fx.jpyToVnd);
}

export const paidOf = (b: BudgetItem) => b.payments.filter((p) => p.paidDate).reduce((s, p) => s + p.amount, 0);
export const committedOf = (b: BudgetItem) => (b.contract > 0 ? b.contract : b.estimate);
export const outstandingOf = (b: BudgetItem) => Math.max(0, committedOf(b) - paidOf(b));

export function budgetSummary(items: BudgetItem[], profile: WeddingProfile | null) {
  const cur = profile?.displayCurrency ?? profile?.budgetCurrency ?? "VND";
  let estimate = 0, committed = 0, paid = 0, outstanding = 0, unconverted = 0, signed = 0, signedCount = 0;
  const byCategory: Record<string, { estimate: number; committed: number; paid: number }> = {};
  for (const b of items) {
    if (b.included === false) continue; // unticked on the plan page
    const c = (n: number) => convert(n, b.currency, cur, profile?.fx ?? null);
    const e = c(b.estimate), m = c(committedOf(b)), p = c(paidOf(b)), o = c(outstandingOf(b));
    if (e === null || m === null || p === null || o === null) { unconverted++; continue; }
    estimate += e; committed += m; paid += p; outstanding += o;
    if (b.contract > 0) { signed += m; signedCount++; }
    const k = (byCategory[b.category] ??= { estimate: 0, committed: 0, paid: 0 });
    k.estimate += e; k.committed += m; k.paid += p;
  }
  // A total of 0 means "not set" (the plan was priced from the market), not a zero budget.
  const budgetSet = !!profile && profile.budgetTotal > 0;
  const total = budgetSet ? convert(profile!.budgetTotal, profile!.budgetCurrency, cur, profile!.fx) : null;
  return { currency: cur, total, budgetSet, estimate, committed, signed, signedCount, paid, outstanding, unconverted, byCategory,
    remaining: total === null ? null : total - committed };
}

export function upcomingPayments(items: BudgetItem[], horizonDays = 45, today = todayIso()) {
  return items.flatMap((b) => b.payments.filter((p) => !p.paidDate && p.dueDate)
    .map((p) => ({ ...p, item: b.name, currency: b.currency, days: daysBetween(today, p.dueDate) })))
    .filter((p) => p.days <= horizonDays).sort((a, b) => a.days - b.days);
}

// --------------------------------------------------------------- timeline
export function seedTasks(weddingDate: string, today?: string): TimelineTask[] {
  const ids = new Map(CHECKLIST.map(([key]) => [key, uid()]));
  return CHECKLIST.map(([key, phase, category, title, detail, duration, milestone, deps]) => {
    const ph = PHASES.find((p) => p.key === phase)!;
    return {
      id: ids.get(key)!, templateKey: key, title, detail, phase, category, status: "todo", owner: "", notes: "",
      dueDate: clampDue(addDays(weddingDate, -ph.daysBefore), weddingDate, today), milestone, durationDays: duration,
      dependsOn: deps.map((d) => ids.get(d)!).filter(Boolean),
    };
  });
}

/** A late start (wedding < 12 months away) compresses early deadlines to today instead of
 * showing them overdue on day one; nothing moves past the wedding date. */
function clampDue(due: string, weddingDate: string, today?: string): string {
  if (!today || due >= today) return due;
  return today < weddingDate ? today : due;
}

export function hasCycle(tasks: TimelineTask[]): boolean {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    if (state.get(id) === 1) return true;
    if (state.get(id) === 2) return false;
    state.set(id, 1);
    for (const d of byId.get(id)?.dependsOn ?? []) if (byId.has(d) && visit(d)) return true;
    state.set(id, 2);
    return false;
  };
  return tasks.some((t) => visit(t.id));
}

/** Longest chain of unfinished work (by duration) ending at each task; returns the critical chain ids. */
export function criticalPath(tasks: TimelineTask[]): string[] {
  if (hasCycle(tasks)) return [];
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const memo = new Map<string, { len: number; prev: string | null }>();
  const best = (id: string): { len: number; prev: string | null } => {
    const hit = memo.get(id);
    if (hit) return hit;
    const t = byId.get(id)!;
    const own = t.status === "done" ? 0 : t.durationDays;
    let r = { len: own, prev: null as string | null };
    for (const d of t.dependsOn) {
      if (!byId.has(d)) continue;
      const b = best(d);
      if (b.len + own > r.len) r = { len: b.len + own, prev: d };
    }
    memo.set(id, r);
    return r;
  };
  let end: string | null = null, max = -1;
  for (const t of tasks) { const b = best(t.id); if (b.len > max) { max = b.len; end = t.id; } }
  const chain: string[] = [];
  for (let cur = end; cur; cur = memo.get(cur)!.prev) if (byId.get(cur)!.status !== "done") chain.unshift(cur);
  return chain;
}

export function timelineStats(tasks: TimelineTask[], today = todayIso()) {
  const done = tasks.filter((t) => t.status === "done").length;
  const overdue = tasks.filter((t) => t.status !== "done" && t.dueDate < today);
  const upcoming = tasks.filter((t) => t.status !== "done" && t.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return { total: tasks.length, done, percent: tasks.length ? Math.round((100 * done) / tasks.length) : 0, overdue, upcoming };
}

// ------------------------------------------------------------------ guests
export function rsvpStats(guests: Guest[]) {
  const sum = (f: (g: Guest) => boolean) => guests.filter(f).reduce((s, g) => s + Math.max(1, g.partySize), 0);
  return {
    invitedPeople: sum((g) => g.invited), yes: sum((g) => g.rsvp === "yes"), no: sum((g) => g.rsvp === "no"),
    pending: sum((g) => g.invited && g.rsvp === "pending"),
    bride: sum((g) => g.side === "bride"), groom: sum((g) => g.side === "groom"),
    vn: sum((g) => g.country === "VN"), jp: sum((g) => g.country === "JP"), entries: guests.length,
  };
}

export function tableLoad(tables: SeatTable[], guests: Guest[]) {
  return tables.map((t) => {
    const seated = guests.filter((g) => g.tableId === t.id && g.rsvp !== "no");
    const people = seated.reduce((s, g) => s + Math.max(1, g.partySize), 0);
    return { table: t, guests: seated, people, over: people > t.capacity };
  });
}

export function giftTotals(guests: Guest[]) {
  const out = { VND: { bride: 0, groom: 0, both: 0 }, JPY: { bride: 0, groom: 0, both: 0 } } as Record<Currency, Record<string, number>>;
  for (const g of guests) if (g.giftAmount > 0) out[g.giftCurrency][g.side] += g.giftAmount;
  return out;
}

// ------------------------------------------------------------- risk / venue
export const riskScore = (r: Pick<Risk, "likelihood" | "impact">) => r.likelihood * r.impact;
export const riskLevel = (score: number) => (score >= 15 ? "high" : score >= 8 ? "medium" : "low");

export function venueScore(v: Venue, weights: Record<string, number>): number {
  let w = 0, s = 0;
  for (const c of VENUE_CRITERIA) {
    const wt = weights[c.key] ?? c.weight;
    if (wt <= 0) continue;
    w += wt;
    s += wt * (v.scores[c.key] ?? 0);
  }
  return w ? Math.round((s / (w * 5)) * 100) : 0;
}

export const venueCost = (v: Venue, guests: number) => v.fixedCost + v.pricePerGuest * guests;

// ------------------------------------------------------------------- seed
export function emptyData(): PlannerData {
  return {
    version: 1, profile: null, tasks: [], budget: [], guests: [], tables: [], vendors: [], venues: [],
    venueWeights: Object.fromEntries(VENUE_CRITERIA.map((c) => [c.key, c.weight])),
    concept: { theme: "", style: "", palette: [], mood: [], decor: [], notes: "" },
    day: [], trips: [], hotels: [], risks: [],
    invitation: { headline: "Trân trọng kính mời", message: "", hostsA: "", hostsB: "", rsvpBy: "", dress: "", style: "classic" },
    gifts: [], postChecklist: [],
  };
}

/** First-run setup: profile + expert templates scaled to the owner's own numbers. */
export function setupWedding(data: PlannerData, profile: WeddingProfile, opts: { checklist: boolean; budget: boolean; risks: boolean }): PlannerData {
  const next: PlannerData = { ...data, profile };
  if (opts.checklist && data.tasks.length === 0) next.tasks = seedTasks(profile.weddingDate, todayIso(profile.timezone));
  if (opts.budget && data.budget.length === 0 && profile.budgetTotal > 0)
    next.budget = BUDGET_GUIDE.map((g) => ({
      id: uid(), category: g.category, name: g.category, currency: profile.budgetCurrency,
      estimate: Math.round(profile.budgetTotal * g.share), contract: 0, vendorId: null, payments: [], notes: "Phân bổ gợi ý",
    }));
  if (opts.risks && data.risks.length === 0)
    next.risks = RISK_TEMPLATES.map(([title, category, likelihood, impact, mitigation, contingency]) => ({
      id: uid(), title, category, likelihood, impact, mitigation, contingency, owner: "", status: "open" as const,
    }));
  if (data.postChecklist.length === 0) next.postChecklist = POST_CHECKLIST.map((title) => ({ id: uid(), title, done: false }));
  if (!data.invitation.hostsA && !data.invitation.hostsB) next.invitation = { ...data.invitation, hostsA: profile.partnerA, hostsB: profile.partnerB };
  return next;
}

export function overallProgress(d: PlannerData) {
  const t = timelineStats(d.tasks);
  const r = rsvpStats(d.guests);
  const booked = d.vendors.filter((v) => v.status === "booked" || v.status === "paid").length;
  return { timeline: t.percent, rsvp: r.invitedPeople ? Math.round((100 * (r.yes + r.no)) / r.invitedPeople) : 0,
    vendors: d.vendors.length ? Math.round((100 * booked) / d.vendors.length) : 0 };
}
