# AGENTS.md: Wedding Planner

Instructions for every coding agent (Codex, Claude, Muse). Read first:
`~/AI-Workspace/shared/knowledge-base/README.md` (security rules, conventions, handover, done).

## What this is

A private wedding-planning web app for a Vietnam–Japan wedding. Stack: Next.js (App Router,
static export), TypeScript, Tailwind CSS. Hosted on GitHub Pages; each user's data is a JSON file
in the private app-data folder of their own Google account (`drive.appdata` scope), saved only
when they press Save; see `docs/decisions/0004-login-and-private-save.md`.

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
  except the user's own private save. Keep scopes `openid email profile drive.appdata`; never persist
  OAuth tokens; writes only from trusted user events (Save button / Ctrl+S).
- **Static export:** no server actions, route handlers or middleware.
- **Secrets:** never read or create `.env.local`; update `.env.example` with placeholders only.
- **Money:** integer minor units + currency (`VND` | `JPY`), see engineering conventions.
- **UI language:** Vietnamese, mobile-first. Strings are inline today; moving them to `lib/i18n/` is planned.
- **Modules** live under `app/(app)/<module>/` with domain logic in `lib/<module>/` and tests next to it.
- Keep `HANDOVER.md` and `CHANGELOG.md` current when you finish a task.

## Not allowed

Deploying, pushing or merging to `main` (deploys go through the owner), adding paid services or analytics,
sending emails/SMS to real people, or editing files outside this repository.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
