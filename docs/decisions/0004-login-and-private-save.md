# 0004: Login, explicit Save, private app-data storage

Date: 2026-12-18 · Status: accepted (owner request) · Supersedes the storage location of 0002

## Context
The owner wants a more professional flow: sign in first, the personal save opens automatically,
a Save button stores the session, the data stays private, and saving should not expose a
user-visible Drive file that others could find or act on.

## Decision
- **Login gate.** Every app page needs Google sign-in (GIS token model, scopes `openid email profile`
  + `drive.appdata`). A "try without an account" mode keeps data in the browser only.
- **Storage.** One save (`planner-save.json`, envelope `{app, format, savedAt, data}`) in the Drive
  **appDataFolder**: hidden from the user's Drive, cannot be shared, readable only by this OAuth
  client for this signed-in user. No `drive.file` scope any more; the app cannot see any user file.
- **Explicit Save.** The browser keeps the working draft (localStorage) for the session; only the
  Save button or Ctrl/⌘+S writes to the account. Handlers ignore events with `isTrusted === false`
  (scripted clicks/key presses). One save runs at a time; size is capped (4 MB).
- **Conflicts.** Before writing, the save's `modifiedTime` is compared with the version the draft
  came from; a different value stops and asks which copy to keep.
- **On sign-in** (pure rules in `lib/planner/session-logic.ts`): open the save; keep a dirty draft
  only if it was based on the latest save; never show another account's draft; ask otherwise.
- **Sign-out** revokes the token and clears the draft from the browser. The token is never stored.
- UI copy talks about "your account" / "private save"; it does not link to a Drive file.

## Consequences
- What this protects against: other people (no access without the user's Google login), other
  apps and other OAuth clients, accidental sharing, and scripted clicks on the page.
- What it cannot do: hide network requests from the signed-in user's own browser dev tools, or
  stop code already running inside the page (a malicious extension). Static sites have no secret.
- Old `wedding-planner-data.json` files made with `drive.file` stay in the user's Drive; the
  browser's existing draft is adopted on first sign-in and saved with the new method.
- Google Cloud: add `.../auth/drive.appdata` to the OAuth consent screen's data access list.
