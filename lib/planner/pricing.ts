// Segment-based price estimate for a discovered vendor. OpenStreetMap has no prices, so we place each
// business in a market segment from public signals (hotel stars, chain brand, "palace/convention/hotel"
// style names, distance to the centre) and read the price from the need's market range.
// The UI always labels this "ước tính theo phân khúc"; a real quote typed by the couple replaces it.
import type { Need } from "./market";

export type Segment = "high" | "mid" | "low";
type Tags = Record<string, string>;

const PREMIUM = /palace|grand|luxury|royal|imperial|hotel|khách sạn|convention|hội nghị|trung tâm tiệc|resort|plaza|landmark|marriott|sheraton|hilton|intercontinental|hyatt|sofitel|meli[aá]|lotte|pullman|novotel|metropole|daewoo|ホテル|会館|パレス|グランド|迎賓館|ロイヤル|帝国|オークラ|ニューオータニ|プリンス/i;
const BUDGET = /bình dân|giá rẻ|cheap|budget|outlet|mini|quán|居酒屋|格安/i;

export function segmentScore(tags: Tags, km: number): { score: number; why: string[] } {
  let s = 0.5;
  const why: string[] = [];
  const name = `${tags.name ?? ""} ${tags["name:en"] ?? ""} ${tags.brand ?? ""}`;
  const stars = Number(tags.stars);
  if (Number.isFinite(stars) && stars > 0) { s += (stars - 3) * 0.17; why.push(`${stars}★`); }
  if (PREMIUM.test(name)) { s += 0.3; why.push("tên/thương hiệu cao cấp"); }
  if (BUDGET.test(name)) { s -= 0.3; why.push("bình dân"); }
  if (tags.brand || tags["brand:wikidata"]) { s += 0.12; why.push("chuỗi có thương hiệu"); }
  if (tags.website || tags["contact:website"]) { s += 0.05; }
  if (km < 2) { s += 0.08; why.push("trung tâm"); } else if (km > 6) { s -= 0.08; why.push("xa trung tâm"); }
  return { score: Math.max(0, Math.min(1, s)), why };
}

export const segmentOf = (score: number): Segment => (score >= 0.66 ? "high" : score <= 0.38 ? "low" : "mid");
export const SEGMENT_LABEL: Record<Segment, string> = { high: "Cao cấp", mid: "Tầm trung", low: "Tiết kiệm" };

/** Piecewise between the need's [tight, mid, comfort] prices; rounded to a readable step. */
export function priceFor(n: Need, qty: number, score: number): number {
  const [lo, mid, hi] = n.price;
  const unit = score < 0.5 ? lo + (mid - lo) * (score / 0.5) : mid + (hi - mid) * ((score - 0.5) / 0.5);
  const total = unit * Math.max(1, qty);
  const step = n.currency === "VND" ? (total >= 50_000_000 ? 1_000_000 : 100_000) : total >= 500_000 ? 10_000 : 1_000;
  return Math.round(total / step) * step;
}
