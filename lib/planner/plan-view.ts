// Shared numbers for the plan page and the printable PDF, so both always agree.
import { convert } from "./logic";
import { menuTotals } from "./menu";
import type { BudgetItem, Currency, PlannerData, Vendor } from "./types";

/** A vendor's price: the couple's real quote if entered, else the segment estimate. */
export const vendorPrice = (v: Vendor) => (v.quote > 0 ? v.quote : v.estimate ?? 0);

/** Up to `max` options for a need, most expensive first. */
export function optionsFor(vendors: Vendor[], need: string | undefined, max = 10): Vendor[] {
  return vendors.filter((v) => v.need === need).sort((a, b) => vendorPrice(b) - vendorPrice(a) || a.name.localeCompare(b.name)).slice(0, max);
}

/** What an item costs in the plan: signed contract > venue menu > chosen vendor > the planned (average) estimate. */
export function itemAmount(row: BudgetItem, vendors: Vendor[]): { amount: number; basis: "contract" | "menu" | "vendor" | "estimate" } {
  if (row.contract > 0) return { amount: row.contract, basis: "contract" };
  if (row.menu?.enabled) return { amount: menuTotals(row.menu).total, basis: "menu" };
  const v = row.vendorId ? vendors.find((x) => x.id === row.vendorId) : undefined;
  if (v && vendorPrice(v) > 0) return { amount: vendorPrice(v), basis: "vendor" };
  return { amount: row.estimate, basis: "estimate" };
}

export function planTotals(d: PlannerData, cur: Currency) {
  const fx = d.profile?.fx ?? null;
  let included = 0, excluded = 0, low = 0, high = 0, unconverted = 0;
  for (const row of d.budget) {
    const a = convert(itemAmount(row, d.vendors).amount, row.currency, cur, fx);
    if (a === null) { unconverted++; continue; }
    if (row.included === false) { excluded += a; continue; }
    included += a;
    low += convert(row.low ?? itemAmount(row, d.vendors).amount, row.currency, cur, fx) ?? 0;
    high += convert(row.high ?? itemAmount(row, d.vendors).amount, row.currency, cur, fx) ?? 0;
  }
  return { included, excluded, low, high, unconverted };
}

/** Items in display order: ticked first, then by amount (converted) high → low. */
export function sortedItems(d: PlannerData, cur: Currency): BudgetItem[] {
  const fx = d.profile?.fx ?? null;
  const val = (r: BudgetItem) => convert(itemAmount(r, d.vendors).amount, r.currency, cur, fx) ?? 0;
  return d.budget.filter((x) => x.need && x.need !== "contingency")
    .sort((a, b) => Number(b.included !== false) - Number(a.included !== false) || val(b) - val(a));
}
