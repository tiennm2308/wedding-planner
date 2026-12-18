import { describe, expect, it } from "vitest";
import { defaultBrief, generatePlan, briefProblems, needDeadline } from "./generate";
import { emptyData } from "./logic";
import { NEEDS } from "./market";
import { menuTotals } from "./menu";
import type { Brief } from "./types";

const brief = (over: Partial<Brief> = {}): Brief => ({
  ...defaultBrief(), partnerA: "Sample A", partnerB: "Sample B", date: "2099-10-10", cityVN: "City VN", cityJP: "City JP", ...over,
});
const TODAY = "2099-01-01";

describe("generatePlan", () => {
  it("builds a full plan from a VN-only brief", () => {
    const d = generatePlan(emptyData(), brief(), TODAY);
    expect(d.profile?.weddingDate).toBe("2099-10-10");
    expect(d.tasks.length).toBeGreaterThan(20);
    expect(d.tasks.some((t) => t.title.includes("visa"))).toBe(false);
    const venue = d.budget.find((x) => x.need === "vn-venue")!;
    expect(venue.menu?.courseId).toBe("vn-plus");          // mid tier
    expect(venue.menu?.units).toBe(20);                    // 200 guests → 20 tables
    expect(venue.estimate).toBe(menuTotals(venue.menu!).total);
    expect(venue.high).toBe(900_000 * 200);
    expect(d.budget.some((x) => x.need?.startsWith("jp-"))).toBe(false);
    expect(d.day.length).toBeGreaterThan(5);
    expect(d.tables).toHaveLength(20);
    expect(d.concept.palette).toHaveLength(5);
    expect(d.trips).toHaveLength(0);
    expect(d.profile?.fx).toBeNull();
  });

  it("adds Japan needs, travel and a reference rate for a cross-border wedding", () => {
    const d = generatePlan(emptyData(), brief({ country: "both", guestsFromJP: 12, ceremonies: ["tiec-vn", "hiroen"] }), TODAY);
    expect(d.budget.some((x) => x.need === "jp-venue")).toBe(true);
    expect(d.budget.find((x) => x.need === "travel")?.estimate).toBe(14_000_000 * 12);
    expect(d.trips[0].people).toBe(12);
    const jp = d.budget.find((x) => x.need === "jp-venue")!;
    expect(jp.menu?.units).toBe(12);                       // Japan side: 12 guests, per person
    expect(jp.menu?.drinks.find((x) => x.id === "nomihodai")?.qty).toBe(12);
    expect(d.hotels[0].rooms).toBe(6);
    expect(d.profile?.fx?.jpyToVnd).toBeGreaterThan(0);
    expect(d.tasks.some((t) => t.title.toLowerCase().includes("visa"))).toBe(true);
  });

  it("gives priorities more room and keeps ranges", () => {
    const d = generatePlan(emptyData(), brief({ priorities: ["photo"] }), TODAY);
    const photo = d.budget.find((x) => x.need === "vn-photo")!;
    expect(photo.estimate).toBe(Math.round(25_000_000 * 1.15));
    expect(photo.low).toBe(12_000_000);
    expect(photo.high).toBe(50_000_000);
  });

  it("keeps everything the couple edited when regenerating", () => {
    const first = generatePlan(emptyData(), brief(), TODAY);
    const venue = first.budget.find((x) => x.need === "vn-venue")!;
    const edited = { ...first, budget: first.budget.map((x) => (x.id === venue.id ? { ...x, estimate: 1, auto: false } : x)),
      tasks: [...first.tasks, { ...first.tasks[0], id: "mine", title: "Own task", auto: undefined }] };
    const again = generatePlan(edited, brief({ guestsBride: 50, guestsGroom: 50 }), TODAY);
    expect(again.budget.filter((x) => x.need === "vn-venue")).toHaveLength(1);
    expect(again.budget.find((x) => x.need === "vn-venue")!.estimate).toBe(1);
    expect(again.tasks.some((t) => t.id === "mine")).toBe(true);
    expect(again.budget.find((x) => x.need === "vn-photo")!.auto).toBe(true);
    expect(again.tables).toHaveLength(10);
  });

  it("drops auto-found vendors whose need disappeared but keeps own vendors", () => {
    const d = generatePlan(emptyData(), brief({ country: "both", ceremonies: ["tiec-vn", "hiroen"] }), TODAY);
    const withVendors = { ...d, vendors: [
      { id: "a", type: "", name: "Venue A", contact: "", status: "research" as const, quote: 0, currency: "JPY" as const, rating: 0, contractUrl: "", notes: "", need: "jp-venue", auto: true },
      { id: "b", type: "", name: "Venue B", contact: "", status: "booked" as const, quote: 0, currency: "JPY" as const, rating: 0, contractUrl: "", notes: "" },
    ] };
    const vnOnly = generatePlan(withVendors, brief(), TODAY);
    expect(vnOnly.vendors.map((v) => v.id)).toEqual(["b"]);
  });

  it("never sets a booking deadline in the past on a late start", () => {
    const venue = NEEDS.find((n) => n.key === "vn-venue")!;
    expect(needDeadline(venue, "2099-03-01", "2099-01-01")).toBe("2099-01-01");
    expect(needDeadline(venue, "2099-12-31", "2099-01-01")).toBe("2099-03-06");
  });

  it("lifts venue prices for a sea view and adds outdoor/far-away risks", () => {
    const indoor = generatePlan(emptyData(), brief(), TODAY).budget.find((x) => x.need === "vn-venue")!;
    const sea = generatePlan(emptyData(), brief({ views: ["sea"] }), TODAY);
    const v = sea.budget.find((x) => x.need === "vn-venue")!;
    expect(v.menu!.coursePrice).toBe(Math.round((4_800_000 * 1.2) / 1000) * 1000);
    expect(v.estimate).toBeGreaterThan(indoor.estimate);
    expect(sea.risks.some((r) => r.title.startsWith("Tiệc ngoài trời"))).toBe(true);
    expect(sea.risks.some((r) => r.title.startsWith("Địa điểm xa"))).toBe(true);
  });

  it("validates the brief", () => {
    expect(briefProblems(brief())).toEqual([]);
    expect(briefProblems(brief({ partnerA: "", date: "" })).length).toBe(2);
    expect(briefProblems(brief({ country: "JP", cityJP: "" }))).toContain("Nhập thành phố ở Nhật");
  });
});
