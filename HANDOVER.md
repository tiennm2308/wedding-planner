# Handover

## State (2026-12-18)
- Static site (Next.js `output: "export"`), deployed by `.github/workflows/pages.yml` to GitHub Pages.
- Data: login gate + explicit Save to the user's Drive appDataFolder via `lib/planner/cloud.ts` + `session.ts` (ADR 0004);
  localStorage cache; JSON backup in Settings. Supabase template removed.
- Home is `/plan` (brief → generated plan, ADR 0003). Online suggestions use free OSM/Openverse/Commons services.
- Checks: `npm run lint`, `npm run typecheck`, `npm test` (43), `npm run build` pass.
- UX/a11y audit 2026-12-18: `docs/audit-2026-12-18.md` (all findings fixed). Re-run the headless audit after big UI changes.

## To go live (owner)
1. `gh auth login`, create the GitHub repo, push `main`, enable Pages (source: GitHub Actions).
2. Google Cloud: OAuth consent screen (External, Testing, add test users) + OAuth client ID (Web)
   with authorized JavaScript origin `https://<user>.github.io`; enable Google Drive API; on the consent screen add scope `.../auth/drive.appdata`.
3. Repo variable `GOOGLE_CLIENT_ID` = that client ID; re-run the workflow.

## Next
1. Shared plan between partners (Drive file sharing + file picker).
2. Calendar (.ics) export of deadlines and payments; CSV import/export of guests; printable seating.
3. Extract UI strings to `lib/i18n/` (vi/ja/en).
