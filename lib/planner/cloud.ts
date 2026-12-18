"use client";
// Personal save in the signed-in user's Google account, entirely from the browser.
// - Google Identity Services (token model); the access token lives in this module's memory only
//   (never in localStorage, cookies, the URL or a global).
// - Scope drive.appdata: the save sits in the app's hidden data folder. It does not appear in the
//   user's Drive, cannot be shared, and no other app (nor this app with another client ID) can read it.
// - The site (GitHub Pages) never receives plan data.

const SCOPES = "openid email profile https://www.googleapis.com/auth/drive.appdata";
const APPDATA = "https://www.googleapis.com/auth/drive.appdata";
const SAVE_NAME = "planner-save.json";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";

export const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

type TokenResponse = { access_token?: string; expires_in?: number; scope?: string; error?: string };
type TokenClient = { requestAccessToken: (o?: { prompt?: string; login_hint?: string }) => void; callback: (r: TokenResponse) => void };
type GoogleGis = {
  accounts: { oauth2: {
    initTokenClient: (c: { client_id: string; scope: string; include_granted_scopes?: boolean;
      callback: (r: TokenResponse) => void; error_callback?: (e: { type: string }) => void }) => TokenClient;
    revoke: (token: string, done?: () => void) => void;
  } };
};
declare global { interface Window { google?: GoogleGis } }

let token: { value: string; exp: number } | null = null;
let client: TokenClient | null = null;
let gisLoading: Promise<void> | null = null;

export class CloudError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export type Account = { sub: string; email: string; name: string; picture?: string };
export type SaveFile = { id: string; modifiedTime: string };

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gisLoading = null; reject(new CloudError("Không tải được trang đăng nhập Google")); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

export function hasToken() { return !!token && token.exp > Date.now() + 60_000; }

/** Opens Google's sign-in popup; call it from a click. `hint` pre-selects a known account. */
export async function signIn(hint?: string): Promise<void> {
  if (!CLIENT_ID) throw new CloudError("Bản này chưa cấu hình đăng nhập Google");
  await loadGis();
  await new Promise<void>((resolve, reject) => {
    const cb = (r: TokenResponse) => {
      if (r.error || !r.access_token) return reject(new CloudError(r.error === "access_denied" ? "Bạn đã huỷ đăng nhập" : "Đăng nhập thất bại"));
      if (r.scope && !r.scope.split(" ").includes(APPDATA))
        return reject(new CloudError("Cần cho phép ứng dụng lưu dữ liệu riêng của nó (ô “Xem và quản lý dữ liệu cấu hình của ứng dụng”)."));
      token = { value: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 };
      resolve();
    };
    client ??= window.google!.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPES, include_granted_scopes: false, callback: cb,
      error_callback: (e) => reject(new CloudError(e.type === "popup_closed" ? "Đã đóng cửa sổ đăng nhập" : "Trình duyệt chặn cửa sổ đăng nhập — hãy cho phép popup")) });
    client.callback = cb;
    client.requestAccessToken(hint ? { prompt: "", login_hint: hint } : { prompt: "select_account" });
  });
}

export function signOut() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token.value);
  token = null;
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  if (!hasToken()) throw new CloudError("Phiên đăng nhập đã hết hạn", 401);
  const r = await fetch(url, { ...init, cache: "no-store", headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token!.value}` } });
  if (r.status === 401) { token = null; throw new CloudError("Phiên đăng nhập đã hết hạn", 401); }
  if (!r.ok) throw new CloudError(r.status === 403 ? "Tài khoản chưa cho phép lưu dữ liệu" : `Lưu trữ lỗi ${r.status}`, r.status);
  return r;
}

export async function account(): Promise<Account> {
  const u = await (await call("https://openidconnect.googleapis.com/v1/userinfo")).json() as Partial<Account>;
  if (!u.sub) throw new CloudError("Không đọc được thông tin tài khoản");
  return { sub: u.sub, email: u.email ?? "", name: u.name || u.email || "Bạn", picture: u.picture };
}

export async function findSave(): Promise<SaveFile | null> {
  const q = encodeURIComponent(`name='${SAVE_NAME}' and trashed=false`);
  const r = await call(`${API}/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)`);
  const { files } = (await r.json()) as { files: SaveFile[] };
  return files[0] ?? null;
}

export async function meta(id: string): Promise<SaveFile> {
  return (await call(`${API}/files/${id}?fields=id,modifiedTime`)).json();
}

export async function read(id: string): Promise<string> {
  return (await call(`${API}/files/${id}?alt=media`)).text();
}

export async function create(body: string): Promise<SaveFile> {
  const boundary = "wp" + crypto.getRandomValues(new Uint32Array(2)).join("");
  const metadata = { name: SAVE_NAME, parents: ["appDataFolder"], mimeType: "application/json" };
  const payload = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await call(`${UPLOAD}/files?uploadType=multipart&fields=id,modifiedTime`,
    { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: payload });
  return r.json();
}

export async function overwrite(id: string, body: string): Promise<SaveFile> {
  const r = await call(`${UPLOAD}/files/${id}?uploadType=media&fields=id,modifiedTime`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
  return r.json();
}
