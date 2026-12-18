import { describe, expect, it } from "vitest";
import { emptyData } from "./logic";
import { itemAmount, optionsFor, planTotals, sortedItems } from "./plan-view";
import type { BudgetItem, PlannerData, Vendor } from "./types";

const item = (id: string, estimate: number, extra: Partial<BudgetItem> = {}): BudgetItem =>
  ({ id, category: "C", name: id, currency: "VND", estimate, contract: 0, vendorId: null, payments: [], notes: "", need: id, ...extra });
const vendor = (id: string, need: string, estimate: number, quote = 0): Vendor =>
  ({ id, type: "", name: id, contact: "", status: "research", quote, currency: "VND", rating: 0, contractUrl: "", notes: "", need, estimate });

describe("plan view", () => {
  const d: PlannerData = { ...emptyData(),
    budget: [item("a", 100), item("b", 300, { vendorId: "v2" }), item("c", 50, { included: false }), item("e", 10, { contract: 999 })],
    vendors: [vendor("v1", "b", 500), vendor("v2", "b", 200, 250), vendor("v3", "b", 900), vendor("x", "a", 1)] };

  it("prices: contract > chosen vendor (quote over estimate) > average", () => {
    expect(itemAmount(d.budget[0], d.vendors)).toEqual({ amount: 100, basis: "estimate" });
    expect(itemAmount(d.budget[1], d.vendors)).toEqual({ amount: 250, basis: "vendor" });
    expect(itemAmount(d.budget[3], d.vendors)).toEqual({ amount: 999, basis: "contract" });
  });
  it("leaves unticked items out of the total", () => {
    const t = planTotals(d, "VND");
    expect(t.included).toBe(100 + 250 + 999);
    expect(t.excluded).toBe(50);
  });
  it("lists options most expensive first, capped", () => {
    expect(optionsFor(d.vendors, "b").map((v) => v.id)).toEqual(["v3", "v1", "v2"]);
    expect(optionsFor(d.vendors, "b", 2)).toHaveLength(2);
  });
  it("orders ticked items by amount, unticked last", () => {
    expect(sortedItems(d, "VND").map((r) => r.id)).toEqual(["e", "b", "a", "c"]);
  });
});
