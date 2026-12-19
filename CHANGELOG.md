# Changelog

## 2026-12-19 — Quick planning, durable regeneration & heritage styling
- Simple entry: date/month, location, guest total and spending tier; optional names and expandable details. Explicitly marks estimated guest counts and flexible-date anchors.
- Stable checklist and budget identities, preserved payments/vendor selections/assigned tables, reuse of existing run sheets, and safe updates to date-derived ceremony and invitation fields. Legacy edited items without a template key remain editable.
- Settings link to the plan rather than duplicating primary inputs for generated plans. Failed online discovery keeps prior results.
- Local .ics export for unfinished deadlines and outstanding payments (no calendar access or automatic sync).
- Heritage palette and rosewood/champagne gold browser favicon, logo, and header; retain mobile-first forms and reduced-motion preferences.
- Unit regressions for regeneration and calendar export; PR checks required before owner deployment.

## 2026-12-18 — UX & accessibility audit
- Budget: a blank total is "not set" (no false "over budget"); "Đã cam kết" → "Dự kiến chi" with signed-contract count.
- Full dates in Timeline; per-page tab titles; dashboard legend and task titles no longer truncated.
- Accessible names for all form controls and icon buttons; 12 px minimum text; larger checkboxes and delete buttons.
- Plan form and mobile header/nav polish. Details: `docs/audit-2026-12-18.md`. Tests: 43.

## 2026-12-18 — Login & private save
- Sign-in screen (Google) before the app; "try without an account" keeps data in the browser only.
- After sign-in the personal save opens automatically; unsaved work based on the latest save is kept.
- Save button (and Ctrl/⌘+S) in a new top bar, with "unsaved changes" state and leave-page warning.
- The save lives in the account's hidden app-data folder (not visible in Drive, not shareable); scope `drive.file` removed.
- Scripted clicks/key presses cannot trigger a save; token kept in memory only; sign-out clears the browser copy.
- Conflict dialog when the save changed on another device. Tests: session rules (42 total).

## 2026-12-18 — Ratings, reception view, menus & drinks
- Vendor options show official hotel stars, a Google Maps reviews link and the couple's own star rating.
- Brief: choose reception views (indoor, garden, sea, mountain, river/lake, rooftop); venues tagged and filterable by view.
- Venue menu: course sets with dishes and prices, drinks with unit prices and quantities, service + tax; included in totals and the PDF.

## 2026-12-18 — Vendor options, tick boxes, PDF
- Up to 10 vendor options per item (price high → low) with segment-based estimates; choose one, type a real quote.
- Tick boxes leave items out of the totals; items sorted by amount.
- Nominatim fallback when Overpass is busy; old wizard plans can be upgraded in one click.
- `/print`: professional A4 plan, saved as PDF from the browser.

## 2026-12-18 — One-page plan generator
- `/plan` is the home page: a short brief → one button → full plan (timeline, budget per item with market average and range, who to contact, questions to ask, booking deadlines, run sheets, risks, decor, tables, travel, invitation).
- Real vendor candidates from OpenStreetMap near the chosen cities (phone, website, map), 3–4 photo ideas per topic from Openverse / Wikimedia Commons; pick to add to the mood board.
- Generated items are marked `auto`; edits make them the couple's own and survive regeneration.
- Tests: generator and discovery (24 total).

## [Unreleased]
- 2026-12-18: Project created from the official Next.js `with-supabase` template; added AGENTS.md,
  CLAUDE.md, roadmap, backlog and docs; registered with the AI Software Factory.

## 2026-12-18 — Planner UI v0.1 (local-first)
- 12 modules + settings: dashboard, timeline (critical path, Gantt), budget (VND/JPY, dated manual FX, payments), guests (RSVP, seating), vendors (kanban), venues (weighted scoring), concept, wedding-day run-of-show, travel JP–VN, risks (5×5 matrix), e-invitation preview, post-wedding (gift ledger, thank-yous).
- Setup wizard seeds an expert checklist, budget split, risk register and post-wedding checklist from templates (no real personal data).
- Data stored in browser localStorage (`wedding-planner.v1`); JSON export/import. Supabase sync not wired yet.
- Vitest unit tests for planner logic; ESLint ignores `.next/`.
- UI strings are inline Vietnamese for now (i18n extraction is a follow-up).

## 2026-12-18 — Static site + Google Drive storage
- Google Drive sync (drive.file scope, conflict detection, sign-out & wipe device); setup can open a plan from Drive.
- Static export for GitHub Pages + deploy workflow; removed Supabase template (auth pages, proxy, deps).
- UX fixes from audit: mobile cards no longer clipped, guest rows wrap RSVP buttons, clearer bottom-nav labels,
  budget rows without duplicated category, dashboard legend not truncated.
- Late planning start: seeded deadlines are moved to today instead of appearing overdue on day one.
