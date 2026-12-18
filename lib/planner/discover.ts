// Online suggestions, run in the browser only when the couple allows it.
// What leaves the device: a city name + country code (Nominatim), coordinates + business categories
// (Overpass / OpenStreetMap) and style keywords (Openverse). Never names, dates, budgets or guests.
import { VIEWS, isVenueNeed, mapsSearchUrl, needsFor, photoTopics, quantity, viewPremium, viewsOf, type Need } from "./market";
import { priceFor, segmentOf, segmentScore } from "./pricing";
import { uid } from "./logic";
import type { Brief, PhotoOption, Vendor } from "./types";

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Public Overpass instances (free, CORS-enabled). Busy servers answer 429/502/504: try the next, then retry.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const OPENVERSE = "https://api.openverse.org/v1/images/";

type Tags = Record<string, string>;
interface OsmEl { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags }

// ------------------------------------------------------------- selectors
/** Parses the small selector syntax used in market.ts: nwr["k"="v"]["k"~"(?i)re"] */
export function selectorMatcher(sel: string): (t: Tags) => boolean {
  const parts = [...sel.matchAll(/\["([^"]+)"(=|~)"([^"]+)"\]/g)].map(([, k, op, v]) => {
    if (op === "=") return (t: Tags) => t[k] === v;
    const ci = v.startsWith("(?i)");
    const re = new RegExp(ci ? v.slice(4) : v, ci ? "iu" : "u");
    return (t: Tags) => t[k] !== undefined && re.test(t[k]);
  });
  return (t) => parts.every((p) => p(t));
}

/** Overpass QL spells case-insensitive regex as ["k"~"re",i], not (?i). */
export function toOverpass(sel: string): string {
  return sel.replace(/\["([^"]+)"~"\(\?i\)([^"]+)"\]/g, '["$1"~"$2",i]');
}

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Turns raw OSM elements into up to `per` candidates for each need (nearest, contactable first),
 * each with a segment-based price estimate when the brief is given. */
export function pickCandidates(els: OsmEl[], needs: Need[], center: { lat: number; lon: number }, per = 10, brief?: Brief): Vendor[] {
  const matchers = needs.map((n) => ({ n, m: (n.osm ?? []).map(selectorMatcher) }));
  const buckets = new Map<string, { v: Vendor; score: number }[]>();
  const seen = new Set<string>();
  for (const el of els) {
    const t = el.tags ?? {};
    const name = t.name || t["name:vi"] || t["name:ja"] || t["name:en"];
    const pos = el.center ?? (el.lat !== undefined && el.lon !== undefined ? { lat: el.lat, lon: el.lon } : null);
    if (!name || !pos) continue;
    const hit = matchers.find(({ m }) => m.some((f) => f(t)));
    if (!hit) continue;
    const key = `${hit.n.key}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const phone = t.phone || t["contact:phone"] || t.mobile || t["contact:mobile"] || "";
    const website = t.website || t["contact:website"] || t["contact:facebook"] || t.url || "";
    const address = t["addr:full"] || [t["addr:housenumber"], t["addr:street"], t["addr:district"] || t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ");
    const km = Math.round(distanceKm(center, pos) * 10) / 10;
    const seg = segmentScore(t, km);
    const views = isVenueNeed(hit.n.key) ? viewsOf(`${name} ${t["name:en"] ?? ""} ${t.description ?? ""} ${t["addr:full"] ?? ""} ${t.viewHint ?? ""}`) : undefined;
    const stars = Number(t.stars) > 0 ? Number(t.stars) : undefined;
    const estimate = brief ? Math.round(priceFor(hit.n, quantity(hit.n, brief), seg.score) * (1 + viewPremium(views))) : undefined;
    const v: Vendor = {
      id: uid(), type: hit.n.label, name, contact: phone, phone, website, address, need: hit.n.key, source: "osm", auto: true,
      distanceKm: km, estimate, stars, views, segment: segmentOf(seg.score), why: seg.why.join(", "), status: "research", quote: 0, currency: hit.n.currency, rating: 0, contractUrl: "",
      mapUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`, notes: "Tìm thấy trên OpenStreetMap, hãy gọi xác nhận còn hoạt động.",
    };
    const score = km - (phone ? 3 : 0) - (website ? 2 : 0);
    buckets.set(hit.n.key, [...(buckets.get(hit.n.key) ?? []), { v, score }]);
  }
  return [...buckets.values()].flatMap((list) => list.sort((a, b) => a.score - b.score).slice(0, per).map((x) => x.v));
}

// ----------------------------------------------------------------- network
async function fetchJson(url: string, init?: RequestInit, ms = 30000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

// Nominatim usage policy: at most one request per second for the whole app.
let nomChain: Promise<unknown> = Promise.resolve();
function nominatim<T>(params: URLSearchParams): Promise<T> {
  const run = nomChain.then(() => fetchJson(`${NOMINATIM}?${params}`, undefined, 15000) as Promise<T>);
  nomChain = run.catch(() => undefined).then(() => new Promise((r) => setTimeout(r, 1100)));
  return run;
}

export async function geocode(city: string, country: "VN" | "JP") {
  const q = new URLSearchParams({ q: city, format: "jsonv2", limit: "1", countrycodes: country.toLowerCase(), "accept-language": "vi" });
  const list = await nominatim<{ lat: string; lon: string; display_name: string }[]>(q);
  if (!list.length) throw new Error(`Không tìm thấy "${city}" trên bản đồ`);
  return { lat: Number(list[0].lat), lon: Number(list[0].lon), label: list[0].display_name };
}

/** Square box around a point (a bbox query is far cheaper for Overpass than many `around` filters). */
export function bboxAround(c: { lat: number; lon: number }, km: number) {
  const dLat = km / 111, dLon = km / (111 * Math.cos((c.lat * Math.PI) / 180));
  const f = (n: number) => n.toFixed(4);
  return `${f(c.lat - dLat)},${f(c.lon - dLon)},${f(c.lat + dLat)},${f(c.lon + dLon)}`;
}

export function overpassQuery(sels: string[], bbox: string) {
  return `[out:json][timeout:25][bbox:${bbox}];(${sels.map((s) => `${toOverpass(s)};`).join("")});out center tags 2000;`;
}

interface NomResult { osm_type: string; osm_id: number; lat: string; lon: string; name: string; display_name: string; category: string; type: string; extratags?: Tags | null }
// Places that can actually host a reception (view searches otherwise return roads, parks, beaches…).
const VENUE_TYPES = /^(restaurant|events_venue|conference_centre|wedding_hall|banquet_hall|hotel|resort|guest_house|bar|pub|cafe|biergarten|community_centre|club|marina)$/;
const NOT_A_VENDOR = /^(swimming_pool|studio|attraction|bus_stop|station|school|university|hospital|clinic|pharmacy|parking|park|administrative|residential|road|street|place_of_worship|memorial|monument|artwork|museum|shrine|viewpoint|information|toilets|yes_memorial)$/;

/** Fallback: keyword search bounded to the city box (Nominatim allows ~1 request/second).
 * `extra` adds keyword searches for one need (used for the preferred reception views). */
export async function nominatimVendors(needs: Need[], center: { lat: number; lon: number }, km: number, brief?: Brief, onlyEmpty?: Set<string>,
  extra?: { need: Need; keywords: { kw: string; view: string }[] }) {
  const [s, w, n, e] = bboxAround(center, km).split(",");
  const els: { need: Need; el: OsmEl }[] = [];
  for (const need of needs) {
    if (onlyEmpty && !onlyEmpty.has(need.key)) continue;
    for (const kw of (need.keywords ?? []).slice(0, onlyEmpty ? 1 : 2)) {
      const q = new URLSearchParams({ q: kw, format: "jsonv2", limit: "30", extratags: "1", bounded: "1", viewbox: `${w},${n},${e},${s}` });
      try {
        const list = await nominatim<NomResult[]>(q);
        for (const r of list) {
          if (!r.name || NOT_A_VENDOR.test(r.type) || r.category === "historic" || r.category === "tourism" && need.key !== "travel" && r.type !== "hotel") continue;
          if (isVenueNeed(need.key) && !VENUE_TYPES.test(r.type) && r.type !== "yes") continue;
          els.push({ need, el: { type: r.osm_type, id: r.osm_id, lat: Number(r.lat), lon: Number(r.lon),
            tags: { ...(r.extratags ?? {}), name: r.name, [r.category]: r.type, "addr:full": r.display_name.split(",").map((x) => x.trim()).filter((x) => x && x !== r.name).slice(0, 3).join(", ") } } });
        }
      } catch { /* keep going with the next keyword */ }
    }
  }
  for (const { kw, view } of extra?.keywords ?? []) {
    const q = new URLSearchParams({ q: kw, format: "jsonv2", limit: "20", extratags: "1", bounded: "1", viewbox: `${w},${n},${e},${s}` });
    try {
      for (const r of await nominatim<NomResult[]>(q)) {
        if (!r.name || !VENUE_TYPES.test(r.type)) continue;
        els.push({ need: extra!.need, el: { type: r.osm_type, id: r.osm_id, lat: Number(r.lat), lon: Number(r.lon),
          tags: { ...(r.extratags ?? {}), name: r.name, [r.category]: r.type, viewHint: VIEWS.find((v) => v.key === view)?.label ?? "",
            "addr:full": r.display_name.split(",").map((x) => x.trim()).filter((x) => x && x !== r.name).slice(0, 3).join(", ") } } });
      }
    } catch { /* next */ }
  }
  // Each keyword is need-specific, so classify by the keyword's need, not by tags.
  return needs.flatMap((need) => pickCandidates(els.filter((x) => x.need === need).map((x) => x.el), [{ ...need, osm: ['nwr["name"~"."]'] }], center, 10, brief));
}

export async function findVendors(brief: Brief, country: "VN" | "JP", city: string, km = 10) {
  const center = await geocode(city, country);
  const needs = needsFor(brief).filter((n) => n.country === country || (n.key === "travel" && country === "VN"));
  const sels = [...new Set(needs.flatMap((n) => n.osm ?? []))];
  const query = overpassQuery(sels, bboxAround(center, km));
  let vendors: Vendor[] | null = null;
  for (const ep of OVERPASS) {
    try {
      const json = (await fetchJson(ep, { method: "POST", body: new URLSearchParams({ data: query }) }, 30000)) as { elements?: OsmEl[]; remark?: string };
      if (!json.elements?.length && json.remark) throw new Error("busy");
      vendors = pickCandidates(json.elements ?? [], needs, center, 10, brief);
      break;
    } catch { /* next instance */ }
  }
  // Overpass busy → search by keyword for every need; otherwise fill only the needs it left empty.
  const empty = vendors ? new Set(needs.filter((n) => !vendors!.some((v) => v.need === n.key)).map((n) => n.key)) : undefined;
  if (!vendors || empty!.size) {
    const extra = await nominatimVendors(needs, center, km, brief, empty);
    const seen = new Set((vendors ?? []).map((v) => `${v.need}|${v.name}`));
    vendors = [...(vendors ?? []), ...extra.filter((v) => !seen.has(`${v.need}|${v.name}`))];
  }
  // Preferred views (sea, garden…): extra venue searches; sea and mountain look further out.
  const venue = needs.find((n) => isVenueNeed(n.key));
  const wanted = VIEWS.filter((v) => v.key !== "indoor" && brief.views?.includes(v.key));
  if (venue && wanted.length) {
    const keywords = wanted.flatMap((v) => (country === "VN" ? v.kwVN : v.kwJP).map((kw) => ({ kw, view: v.key })));
    const far = wanted.some((v) => v.far);
    const extra = await nominatimVendors([venue], center, far ? 45 : km, brief, new Set(), { need: venue, keywords });
    const seen = new Set(vendors.map((v) => `${v.need}|${v.name}`));
    vendors = [...vendors, ...extra.filter((v) => !seen.has(`${v.need}|${v.name}`))];
  }
  return { center, vendors, source: empty ? "overpass" : "nominatim" };
}

interface OvResult { id: string; title?: string; creator?: string; license: string; license_version?: string; thumbnail?: string; url: string; foreign_landing_url?: string }
interface CommonsPage { pageid: number; title: string; imageinfo?: { thumburl?: string; url: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] }

const COMMONS = "https://commons.wikimedia.org/w/api.php";
// Old scans and artworks make poor wedding inspiration: skip book scans and pre-1950 dated works.
const OLD_SCAN = /book images|internet archive|catalog|journal|\((1[5-8]\d\d|19[0-4]\d)|rijksmuseum|museum|painting/i;
const stripHtml = (s: string) => s.replace(/<[^>]*>/g, "").trim();

async function openverse(topic: string, label: string, q: string, page: number): Promise<PhotoOption[]> {
  const qs = new URLSearchParams({ q, page_size: "8", page: String(page), mature: "false" });
  const json = (await fetchJson(`${OPENVERSE}?${qs}`, { headers: { Accept: "application/json" } }, 15000)) as { results?: OvResult[] };
  return (json.results ?? []).filter((r) => r.thumbnail).map((r) => ({
    id: `ov-${r.id}`, topic, thumb: r.thumbnail!, url: r.url, title: r.title || label, creator: r.creator || "",
    license: `CC ${r.license.toUpperCase()} ${r.license_version ?? ""}`.trim(), landing: r.foreign_landing_url || r.url,
  }));
}

async function commons(topic: string, label: string, q: string, page: number): Promise<PhotoOption[]> {
  const qs = new URLSearchParams({
    action: "query", generator: "search", gsrsearch: `filetype:bitmap ${q} -painting -drawing -engraving -illustration -book -catalog -journal`, gsrnamespace: "6", gsrlimit: "8",
    gsroffset: String((page - 1) * 8), prop: "imageinfo", iiprop: "url|extmetadata", iiextmetadatafilter: "LicenseShortName|Artist",
    iiurlwidth: "480", format: "json", origin: "*",
  });
  const json = (await fetchJson(`${COMMONS}?${qs}`, undefined, 15000)) as { query?: { pages?: Record<string, CommonsPage> } };
  return Object.values(json.query?.pages ?? {}).flatMap((p) => {
    const ii = p.imageinfo?.[0];
    if (!ii?.thumburl || OLD_SCAN.test(p.title) || OLD_SCAN.test(ii.extmetadata?.Artist?.value ?? "")) return [];
    return [{ id: `wc-${p.pageid}`, topic, thumb: ii.thumburl, url: ii.url, title: p.title.replace(/^File:|\.\w+$/g, "") || label,
      creator: stripHtml(ii.extmetadata?.Artist?.value ?? ""), license: ii.extmetadata?.LicenseShortName?.value ?? "Wikimedia Commons", landing: ii.descriptionurl }];
  });
}

/** 3–4 options per topic: Openverse first, Wikimedia Commons to fill the gaps (both free, no key). */
export async function findPhotos(brief: Brief, page = 1): Promise<Record<string, PhotoOption[]>> {
  const out: Record<string, PhotoOption[]> = {};
  for (const t of photoTopics(brief)) { // one at a time: both services throttle anonymous bursts
    let list: PhotoOption[] = [];
    // Commons is searched inside its wedding categories only, so results stay on topic.
    const inCat = (extra: string) => (t.cat ? `incategory:"${t.cat}" ${extra}`.trim() : `${t.base} ${extra}`.trim());
    const plan = [[openverse, t.q], [commons, inCat(t.q.replace(t.base, "").trim())], [commons, inCat("")], [openverse, t.base]] as const;
    for (const [src, q] of plan) {
      if (list.length >= 4) break;
      try { list = [...list, ...(await src(t.key, t.label, q, page)).filter((o) => !list.some((x) => x.id === o.id))]; } catch { /* try the next source */ }
    }
    out[t.key] = list.slice(0, 4);
  }
  return out;
}

export { mapsSearchUrl };
