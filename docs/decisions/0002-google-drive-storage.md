# 0002: Store plan data in the owner's Google Drive; host as a static site

Date: 2026-12-18 · Status: storage location superseded by 0004 · Supersedes the Supabase part of 0001

## Decision
- The app is a static Next.js export hosted on GitHub Pages. It has no server and no database.
- Each user's plan is one JSON file (`wedding-planner-data.json`) in their own Google Drive,
  read/written from the browser with Google Identity Services + Drive API v3.
- OAuth scope `drive.file`: the app can access only files it created.
- The access token is kept in memory only; the browser keeps a localStorage cache.
- Conflicts (file changed on another device) stop autosave and ask the user which copy to keep.

## Consequences
- Privacy: the site and GitHub never see wedding data. Anyone can load the page; without the
  owner's Google login it is an empty planner.
- Needs a Google Cloud OAuth client ID (Web) with the Pages origin; the ID is public, not a secret.
- Per-guest online RSVP is not possible without a backend; RSVP is tracked by the couple.
- Sharing with a partner: share the Drive file with them; both sign in with their own Google account.
  (A file shared to another account is only visible to the app after they open it with the app — follow-up.)
