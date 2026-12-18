# Wedding Planner

Private wedding planner for a Vietnam–Japan wedding: timeline with critical path, VND/JPY budget,
guests & seating, vendors, venue scoring, concept, run-of-show, travel, risks, e-invite preview,
post-wedding gift ledger.

- **Hosting:** static site on GitHub Pages (`.github/workflows/pages.yml`).
- **Data:** sign in with Google; each user's plan is a private save in their account's hidden app-data folder (scope `drive.appdata`), written only when they press Save;
  the site and GitHub never store wedding data. See `docs/decisions/0002-google-drive-storage.md`.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000 (data in this browser only unless a client ID is set)
npm run lint && npm run typecheck && npm test && npm run build
```

Optional for local Drive testing: `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<web client id> npm run dev`
(add `http://localhost:3000` as an authorized JavaScript origin). Synthetic sample data for
trying the UI: `docs/sample-data.synthetic.json` (Settings → Khôi phục từ file).
