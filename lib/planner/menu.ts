// Venue menu: course × tables/guests + drinks + service charge & tax. Pure, tested.
import { COURSES, DRINKS, SERVICE_PCT } from "./market";
import type { Brief, Country, MenuChoice } from "./types";

export function menuUnits(country: Country, guests: number) {
  return country === "VN" ? Math.ceil(guests / 10) : guests;
}

export function defaultMenu(country: Country, guests: number, tier: Brief["tier"]): MenuChoice {
  const list = COURSES.filter((c) => c.country === country);
  const course = country === "VN" ? list[tier === "tight" ? 0 : tier === "mid" ? 1 : 2] : list[tier === "tight" ? 0 : tier === "mid" ? 1 : 3];
  const units = menuUnits(country, guests);
  return {
    enabled: true, courseId: course.id, coursePrice: course.price, units, servicePct: SERVICE_PCT[country],
    drinks: DRINKS[country].map(([id, label, unit, price, per]) => ({
      id, label, unit, price,
      // a champagne toast is included above the tight tier (one tower in VN, one glass per guest in JP)
      qty: id === "toast" ? (tier === "tight" ? 0 : country === "VN" ? 1 : units) : Math.round(per * units),
    })),
  };
}

export function menuTotals(m: MenuChoice) {
  const food = m.coursePrice * m.units;
  const drinks = m.drinks.reduce((s, d) => s + d.price * d.qty, 0);
  const fee = Math.round(((food + drinks) * m.servicePct) / 100);
  return { food, drinks, fee, total: food + drinks + fee };
}
