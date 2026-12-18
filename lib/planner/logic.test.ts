import { describe, expect, it } from "vitest";
import {
  addDays, budgetSummary, convert, countdown, criticalPath, daysBetween, emptyData, giftTotals, hasCycle, rsvpStats,
  riskLevel, riskScore, seedTasks, setupWedding, tableLoad, venueScore,
} from "./logic";
import type { BudgetItem, Guest, TimelineTask, WeddingProfile } from "./types";

const profile = (over: Partial<WeddingProfile> = {}): WeddingProfile => ({
  partnerA: "Sample A", partnerB: "Sample B", weddingDate: "2099-06-01", timezone: "Asia/Tokyo", city: "Sample City",
  guestTarget: 100, budgetTotal: 1_000_000, budgetCurrency: "JPY", displayCurrency: "JPY", fx: null, ceremonies: [], createdAt: "2099-01-01", ...over,
});
const item = (over: Partial<BudgetItem>): BudgetItem => ({ id: "b", category: "X", name: "X", currency: "JPY", estimate: 0, contract: 0, vendorId: null, payments: [], notes: "", ...over });
const guest = (over: Partial<Guest>): Guest => ({ id: Math.random().toString(), name: "Sample Guest", side: "bride", group: "", country: "VN", partySize: 1, rsvp: "pending", phone: "", dietary: "", tableId: null, invited: true, giftAmount: 0, giftCurrency: "VND", thanked: false, notes: "", ...over });

describe("dates", () => {
  it("adds days and counts between", () => {
    expect(addDays("2099-03-01", -1)).toBe("2099-02-28");
    expect(daysBetween("2099-01-01", "2099-01-31")).toBe(30);
  });
  it("counts down to midnight in the wedding time zone", () => {
    const c = countdown("2099-01-02", new Date("2099-01-01T14:00:00Z"), "Asia/Tokyo"); // 23:00 JST
    expect(c).toMatchObject({ past: false, days: 0, hours: 1, minutes: 0 });
    expect(countdown("2000-01-01", new Date("2099-01-01T00:00:00Z")).past).toBe(true);
  });
});

describe("money", () => {
  it("converts only with a dated rate", () => {
    const fx = { jpyToVnd: 170, date: "2099-01-01", source: "test" };
    expect(convert(1000, "JPY", "VND", fx)).toBe(170000);
    expect(convert(170000, "VND", "JPY", fx)).toBe(1000);
    expect(convert(1000, "JPY", "VND", null)).toBeNull();
  });
  it("summarises committed, paid and outstanding; skips unconvertible items", () => {
    const s = budgetSummary([
      item({ estimate: 500, contract: 600, payments: [{ id: "p", label: "cọc", amount: 200, dueDate: "", paidDate: "2099-01-01" }, { id: "q", label: "cuối", amount: 400, dueDate: "", paidDate: null }] }),
      item({ id: "c", currency: "VND", estimate: 1000 }),
    ], profile());
    expect(s).toMatchObject({ committed: 600, paid: 200, outstanding: 400, unconverted: 1, total: 1_000_000, remaining: 999_400, budgetSet: true, signed: 600, signedCount: 1 });
  });
  it("treats a zero total as 'no budget set' instead of reporting everything as over budget", () => {
    const s = budgetSummary([item({ estimate: 500 })], profile({ budgetTotal: 0 }));
    expect(s).toMatchObject({ budgetSet: false, total: null, remaining: null, committed: 500, signed: 0, signedCount: 0 });
  });
});

describe("timeline", () => {
  it("seeds the expert checklist with due dates before the wedding and valid dependencies", () => {
    const t = seedTasks("2099-06-01");
    expect(t.length).toBeGreaterThan(20);
    expect(t.find((x) => x.title === "Ngày cưới")!.dueDate).toBe("2099-06-01");
    expect(hasCycle(t)).toBe(false);
    expect(t.every((x) => x.dependsOn.every((d) => t.some((y) => y.id === d)))).toBe(true);
  });
  it("does not seed overdue deadlines when planning starts late", () => {
    const t = seedTasks("2099-06-01", "2099-03-01");
    expect(t.every((x) => x.dueDate >= "2099-03-01")).toBe(true);
    expect(t.find((x) => x.title === "Ngày cưới")!.dueDate).toBe("2099-06-01");
    expect(t.some((x) => x.dueDate > "2099-06-01")).toBe(true); // post-wedding tasks keep their dates
  });
  it("finds the critical chain and detects cycles", () => {
    const mk = (id: string, dur: number, deps: string[] = [], status: TimelineTask["status"] = "todo"): TimelineTask =>
      ({ id, title: id, detail: "", phase: "", category: "", dueDate: "2099-01-01", status, owner: "", milestone: false, durationDays: dur, dependsOn: deps, notes: "" });
    const tasks = [mk("a", 5), mk("b", 1), mk("c", 3, ["a", "b"]), mk("d", 2, ["c"])];
    expect(criticalPath(tasks)).toEqual(["a", "c", "d"]);
    expect(criticalPath([mk("a", 5, [], "done"), mk("b", 1), mk("c", 3, ["a", "b"])])).toEqual(["b", "c"]);
    expect(hasCycle([mk("x", 1, ["y"]), mk("y", 1, ["x"])])).toBe(true);
  });
});

describe("guests", () => {
  it("counts people (party size), sides and countries", () => {
    const s = rsvpStats([guest({ partySize: 3, rsvp: "yes", side: "groom", country: "JP" }), guest({ rsvp: "no" }), guest({})]);
    expect(s).toMatchObject({ invitedPeople: 5, yes: 3, no: 1, pending: 1, groom: 3, bride: 2, jp: 3 });
  });
  it("flags over-capacity tables and ignores declined guests", () => {
    const tables = [{ id: "t", name: "Bàn 1", capacity: 4, event: "" }];
    const l = tableLoad(tables, [guest({ tableId: "t", partySize: 3 }), guest({ tableId: "t", partySize: 2 }), guest({ tableId: "t", rsvp: "no" })]);
    expect(l[0]).toMatchObject({ people: 5, over: true });
  });
  it("totals gift money per currency and side", () => {
    const t = giftTotals([guest({ giftAmount: 500000 }), guest({ giftAmount: 30000, giftCurrency: "JPY", side: "groom" })]);
    expect(t.VND.bride).toBe(500000); expect(t.JPY.groom).toBe(30000);
  });
});

describe("risk & venue", () => {
  it("scores risk", () => { expect(riskScore({ likelihood: 3, impact: 5 })).toBe(15); expect(riskLevel(15)).toBe("high"); expect(riskLevel(4)).toBe("low"); });
  it("weights venue criteria", () => {
    const v = { id: "v", name: "Venue A", city: "", country: "VN" as const, capacity: 0, pricePerGuest: 0, fixedCost: 0, currency: "VND" as const, scores: { cost: 5, space: 1 }, pros: "", cons: "", selected: false };
    expect(venueScore(v, { cost: 1, space: 1, capacity: 0, location: 0, food: 0, rain: 0, flex: 0 })).toBe(60);
  });
});

describe("setup", () => {
  it("creates checklist, budget split and risks from templates without inventing personal data", () => {
    const d = setupWedding(emptyData(), profile(), { checklist: true, budget: true, risks: true });
    expect(d.tasks.length).toBeGreaterThan(20);
    expect(d.budget.reduce((s, b) => s + b.estimate, 0)).toBe(1_000_000);
    expect(d.risks.length).toBe(10);
    expect(d.guests).toEqual([]); expect(d.vendors).toEqual([]);
  });
});
