# Architecture

- **Next.js App Router** (server components by default), `app/(app)/<module>/` per module.
- **Supabase**: Postgres with RLS; Auth (email) from the template; `@supabase/ssr` clients in
  `lib/supabase/`. All tables carry `wedding_id`; access through a `wedding_members` table.
- **Domain logic** in `lib/<module>/` as pure, tested functions (money, critical path, RSVP totals).
- **Money**: `amount_minor bigint` + `currency text check (currency in ('VND','JPY'))`;
  conversions use `exchange_rates(date, from, to, rate, source)`.
- **i18n**: `lib/i18n/vi.ts` dictionary; components never hard-code UI strings.


> **Superseded 2026-12-18 by ADR 0002:** no Supabase. Static export + Google Drive file per user (`lib/planner/drive.ts`, `lib/planner/sync.ts`); local cache in `lib/planner/store.ts`.
