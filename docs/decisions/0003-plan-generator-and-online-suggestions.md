# ADR 0003: One-page plan generator and online suggestions

Date: 2026-12-18 · Status: accepted

## Context
The owner wants to enter only a few points and receive a complete plan: who to contact, who can do
each job, the usual cost, and 3–4 photo ideas per item, then adjust it.

## Decision
- `/plan` is the home page: a short brief on top (names, date or month, VN/JP/both + cities, guests,
  budget, spending tier, style, top priorities, ceremonies) and one button.
- `lib/planner/generate.ts` (pure, offline, tested) builds the plan from the brief and the market
  table in `lib/planner/market.ts` (needs, who to contact, questions to ask, reference price ranges
  per tier for VN big cities and Tokyo/Osaka). Prices are labelled as references, never quotes.
- Generated items carry `auto: true`. Any edit through the store makes an item the couple's own
  (`auto: false`); regeneration replaces only `auto` items.
- Optional online suggestions (checkbox, on by default, explained next to the button), run in the
  browser, free services, no keys:
  - Nominatim: city name + country code → coordinates.
  - Overpass (OpenStreetMap, 3 public instances with fallback): business categories in an 8 km
    box → up to 3 named candidates per need with phone/website/address when OSM has them.
  - Openverse, then Wikimedia Commons: short style keywords → 4 CC-licensed images per topic.
  Nothing else leaves the device: no names, dates, budgets or guests.
- If a service is busy the step is marked and every need still offers a Google Maps search link.

## Consequences
- OSM coverage varies; candidates must be called to confirm. The UI says so.
- Free services throttle; "Gợi ý khác" may need a retry later.
- A reference JPY→VND rate is set only when the plan mixes currencies and the couple has not
  entered one; it is labelled and editable in Settings.

## Update (same day): options, prices, totals, PDF
- Up to 10 vendor options per item, most expensive first. OSM has no prices, so each option gets a
  **segment estimate** (`lib/planner/pricing.ts`: hotel stars, chain brand, premium/budget words in
  the name, distance to centre → a point in the need's market range). Always labelled "ước tính";
  a real quote typed by the couple replaces it.
- When Overpass is busy (often), discovery falls back to bounded keyword search on Nominatim
  (one request per second for the whole app, shared queue), and also fills needs Overpass left empty.
- Every item has a tick box; unticked items are left out of all totals (plan page, budget, PDF).
- `/print`: an A4 document (cover, budget & vendors, options, timeline, run sheets, risks, style,
  notes) printed with the browser's "Save as PDF", so Vietnamese/Japanese fonts render correctly
  without a PDF library.

## Update: ratings, reception view, menus
- Ratings: OSM has no review scores and Google ratings need the paid Places API (not allowed), so
  we show the official hotel class (`stars`) when present, a "Đánh giá Google" link that opens the
  place on Google Maps, and the couple's own 1–5 rating. No score is ever invented.
- Reception view (indoor, garden, sea, mountain, river/lake, rooftop): extra keyword searches for
  venues (sea/mountain look 45 km out), only real hosting places (restaurant, events venue, hotel,
  resort…), tagged by view, filterable; view venues get a price lift (garden +5 % … sea +20 %),
  and outdoor/far choices add their risks.
- Venue menu (`lib/planner/menu.ts`): course sets with dishes (VN per table of 10, JP per guest),
  drinks (beer, soft drinks, water, wine, spirits, champagne toast; JP 飲み放題) and service +
  tax %. Reference market prices, all editable; when enabled the venue line costs the menu total.
