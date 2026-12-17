# Wedding Planner

Private planning app for a Vietnam–Japan wedding: timeline, budget (VND/JPY), guests and seating,
vendors, venues, concept, wedding-day run-of-show, travel, risks, e-invitation, post-wedding.

Status: **scaffold** (official Next.js `with-supabase` template). Modules are being built as small
tasks by the AI Software Factory. See [ROADMAP.md](ROADMAP.md) and [BACKLOG.md](BACKLOG.md).

## Run locally

1. Create a free Supabase project (development only).
2. `cp .env.example .env.local` and fill in the project URL and publishable (anon) key.
3. `npm install && npm run dev`, then open http://localhost:3000.

Docs: [requirements](docs/requirements/README.md) · [architecture](docs/architecture/README.md) ·
[decisions](docs/decisions/) · [handover](HANDOVER.md) · template notes: [docs/template-README.md](docs/template-README.md)
