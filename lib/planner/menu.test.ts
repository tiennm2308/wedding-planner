import { describe, expect, it } from "vitest";
import { defaultMenu, menuTotals, menuUnits } from "./menu";

describe("venue menu", () => {
  it("counts tables of ten in Vietnam and guests in Japan", () => {
    expect(menuUnits("VN", 195)).toBe(20);
    expect(menuUnits("JP", 40)).toBe(40);
  });
  it("defaults to a course by tier with drinks scaled to tables", () => {
    const m = defaultMenu("VN", 200, "mid");
    expect(m.courseId).toBe("vn-plus");
    expect(m.drinks.find((d) => d.id === "beer")!.qty).toBe(360);
    expect(m.drinks.find((d) => d.id === "toast")!.qty).toBe(1);
    expect(defaultMenu("VN", 200, "tight").drinks.find((d) => d.id === "toast")!.qty).toBe(0);
  });
  it("adds service charge and tax on food and drinks", () => {
    const m = { enabled: true, courseId: "x", coursePrice: 1000, units: 10, servicePct: 10,
      drinks: [{ id: "a", label: "a", unit: "u", price: 50, qty: 20 }] };
    expect(menuTotals(m)).toEqual({ food: 10000, drinks: 1000, fee: 1100, total: 12100 });
  });
  it("uses free-flow per guest in Japan", () => {
    const m = defaultMenu("JP", 40, "comfort");
    expect(m.courseId).toBe("jp-premium");
    expect(m.drinks.find((d) => d.id === "nomihodai")!.qty).toBe(40);
    expect(m.servicePct).toBe(21);
  });
});
