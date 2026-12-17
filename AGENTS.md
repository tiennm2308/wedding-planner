# AGENTS.md: Wedding Planner

Instructions for every coding agent (Codex, Claude, Muse). Read first:
`~/AI-Workspace/shared/knowledge-base/README.md` (security rules, conventions, handover, done).

## What this is

A private wedding-planning web app for a Vietnam–Japan wedding. Stack: Next.js (App Router),
TypeScript, Tailwind CSS, shadcn/ui, Supabase (Postgres + Auth). Created from the official
`with-supabase` template on 2026-12-18.

## Commands

```bash
npm install          # once per checkout
npm run dev          # http://localhost:3000
npm run lint
npm run build
npm test             # unit tests (added in task WP-FOUNDATION)
```

## Rules for this project

- **No real wedding data.** No real names, dates, venues, prices or guests unless the task gives them.
  Use fake samples (`Sample Guest 01`, `Venue A`, `2099-01-01`).
- **Supabase:** development project only. Schema changes are SQL migrations in `supabase/migrations/`.
  Every table has Row Level Security; a user sees only rows of weddings they are a member of.
  Never run `supabase db push`, `db reset` against a remote, or use a service-role key in the app.
- **Secrets:** never read or create `.env.local`; update `.env.example` with placeholders only.
- **Money:** integer minor units + currency (`VND` | `JPY`), see engineering conventions.
- **UI language:** Vietnamese strings through an i18n dictionary (`lib/i18n/`), so Japanese/English
  can be added later. Mobile-first.
- **Modules** live under `app/(app)/<module>/` with domain logic in `lib/<module>/` and tests next to it.
- Keep `HANDOVER.md` and `CHANGELOG.md` current when you finish a task.

## Not allowed

Deploying (Vercel/Netlify/etc.), pushing, merging to `main`, adding paid services or analytics,
sending emails/SMS to real people, or editing files outside this repository.
