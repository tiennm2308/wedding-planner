"use client";
// Google Drive storage for the plan, entirely in the browser.
// - OAuth via Google Identity Services (token model). The access token lives in memory only.
// - Scope drive.file: the app can see ONLY files it created; nothing else in the owner's Drive.
// - One JSON file per plan. The site itself (GitHub Pages) never receives the data.

const SCOPE = "https://www.googleapis.com/auth/drive.file";
export const FILE_NAME = "wedding-planner-data.json";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";

export const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void; callback: (r: TokenResponse) => void };
type GoogleGis = {
  accounts: { oauth2: {
    initTokenClient: (c: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: { type: string }) => void }) => TokenClient;
    revoke: (token: string, done?: () => void) => void;
  } };
};
declare global { interface Window { google?: GoogleGis } }

let token: { value: string; exp: number } | null = null;
let client: TokenClient | null = null;
let gisLoading: Promise<void> | null = null;

export class DriveError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gisLoading = null; reject(new DriveError("Không tải được Google Sign-In")); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

export function hasToken() { return !!token && token.exp > Date.now() + 60_000; }

/** Must be called from a user gesture (click) the first time: opens Google's consent popup. */
export async function signIn(interactive = true): Promise<void> {
  if (!CLIENT_ID) throw new DriveError("Chưa cấu hình Google Client ID");
  await loadGis();
  await new Promise<void>((resolve, reject) => {
    const cb = (r: TokenResponse) => {
      if (r.error || !r.access_token) return reject(new DriveError(r.error === "access_denied" ? "Bạn chưa cấp quyền Drive" : "Đăng nhập Google thất bại"));
      token = { value: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 };
      resolve();
    };
    client ??= window.google!.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPE, callback: cb,
      error_callback: (e) => reject(new DriveError(e.type === "popup_closed" ? "Đã đóng cửa sổ đăng nhập" : "Trình duyệt chặn popup đăng nhập")) });
    client.callback = cb;
    client.requestAccessToken({ prompt: interactive ? "" : "none" });
  });
}

export function signOut() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token.value);
  token = null;
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  if (!hasToken()) throw new DriveError("Phiên Google đã hết hạn — bấm Kết nối lại", 401);
  const r = await fetch(url, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token!.value}` } });
  if (r.status === 401) { token = null; throw new DriveError("Phiên Google đã hết hạn — bấm Kết nối lại", 401); }
  if (!r.ok) throw new DriveError(`Google Drive lỗi ${r.status}`, r.status);
  return r;
}

export type RemoteFile = { id: string; modifiedTime: string; webViewLink?: string };

export async function findFile(): Promise<RemoteFile | null> {
  const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  const r = await call(`${API}/files?q=${q}&spaces=drive&orderBy=modifiedTime desc&fields=files(id,modifiedTime,webViewLink)`);
  const { files } = (await r.json()) as { files: RemoteFile[] };
  return files[0] ?? null;
}

export async function meta(id: string): Promise<RemoteFile> {
  return (await call(`${API}/files/${id}?fields=id,modifiedTime,webViewLink`)).json();
}

export async function download(id: string): Promise<string> {
  return (await call(`${API}/files/${id}?alt=media`)).text();
}

export async function create(body: string): Promise<RemoteFile> {
  const boundary = "wp" + Math.random().toString(36).slice(2);
  const metadata = { name: FILE_NAME, mimeType: "application/json", description: "Wedding Planner data (private)" };
  const payload = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await call(`${UPLOAD}/files?uploadType=multipart&fields=id,modifiedTime,webViewLink`,
    { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: payload });
  return r.json();
}

export async function overwrite(id: string, body: string): Promise<RemoteFile> {
  const r = await call(`${UPLOAD}/files/${id}?uploadType=media&fields=id,modifiedTime,webViewLink`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
  return r.json();
}
