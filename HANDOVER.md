# Handover

## State (2026-12-18)
- Planner UI v0.1 built directly (not via orchestrator tasks). `npm run lint`, `npm run typecheck`, `npm test` (12), `npm run build` all pass.
- Local-first: all data in browser localStorage; backup via Settings → JSON.
- Template auth pages (`app/auth`, `app/protected`) still present; `proxy.ts` skips auth without env vars.

## Next
1. Supabase schema + RLS, auth, sync of the localStorage model (keep JSON import as migration path).
2. Public e-invite page with per-guest RSVP link (needs server).
3. Extract UI strings for i18n (vi/ja/en).
4. Remove/adapt template auth pages.
