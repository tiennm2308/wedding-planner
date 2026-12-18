# AGENTS.md: Wedding Planner

Instructions for every coding agent (Codex, Claude, Muse). Read first:
`~/AI-Workspace/shared/knowledge-base/README.md` (security rules, conventions, handover, done).

## What this is

A private wedding-planning web app for a Vietnam–Japan wedding. Stack: Next.js (App Router,
static export), TypeScript, Tailwind CSS. Hosted on GitHub Pages; each user's data is a JSON file
in their own Google Drive (`drive.file` scope), see `docs/decisions/0002-google-drive-storage.md`.

## Commands

```bash
npm install          # once per checkout
npm run dev          # http://localhost:3000
npm run lint
npm run build
npm test             # unit tests (vitest)
```

## Rules for this project

- **No real wedding data.** No real names, dates, venues, prices or guests unless the task gives them.
  Use fake samples (`Sample Guest 01`, `Venue A`, `2099-01-01`).
- **Storage:** no server. Never add analytics, trackers or any request that sends plan data anywhere
  except the user's own Google Drive file. Keep scope `drive.file`; never persist OAuth tokens.
- **Static export:** no server actions, route handlers or middleware.
- **Secrets:** never read or create `.env.local`; update `.env.example` with placeholders only.
- **Money:** integer minor units + currency (`VND` | `JPY`), see engineering conventions.
- **UI language:** Vietnamese, mobile-first. Strings are inline today; moving them to `lib/i18n/` is planned.
- **Modules** live under `app/(app)/<module>/` with domain logic in `lib/<module>/` and tests next to it.
- Keep `HANDOVER.md` and `CHANGELOG.md` current when you finish a task.

## Not allowed

Deploying, pushing or merging to `main` (deploys go through the owner), adding paid services or analytics,
sending emails/SMS to real people, or editing files outside this repository.
