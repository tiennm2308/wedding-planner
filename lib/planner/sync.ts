"use client";
// Keeps the browser copy and the Google Drive file in step.
// Rules: never silently overwrite a Drive file that changed elsewhere (another device);
// autosave only while signed in; the token is never persisted.
import { useSyncExternalStore } from "react";
import * as drive from "./drive";
import { onChange, parsePlanner, replaceFromRemote, snapshot } from "./store";

const META_KEY = "wedding-planner.drive";
type Meta = { fileId: string; remoteModified: string; lastSync: string; link?: string };
export type SyncState = {
  status: "off" | "unconfigured" | "signed-out" | "syncing" | "saved" | "dirty" | "conflict" | "error";
  message?: string; lastSync?: string; link?: string;
};

let state: SyncState = { status: "off" };
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

function set(s: Partial<SyncState>) { state = { ...state, ...s }; subs.forEach((f) => f()); }
function readMeta(): Meta | null { try { return JSON.parse(localStorage.getItem(META_KEY) || "null"); } catch { return null; } }
function writeMeta(m: Meta | null) { if (m) localStorage.setItem(META_KEY, JSON.stringify(m)); else localStorage.removeItem(META_KEY); }

export function useSync(): SyncState {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}

export function startSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  const m = readMeta();
  set(!drive.CLIENT_ID ? { status: "unconfigured" } : { status: "signed-out", lastSync: m?.lastSync, link: m?.link });
  onChange((origin) => {
    if (origin === "remote" || !drive.hasToken() || state.status === "conflict") return;
    set({ status: "dirty" });
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { void push(); }, 2500);
  });
  window.addEventListener("beforeunload", (e) => { if (state.status === "dirty") e.preventDefault(); });
}

/** Sign in and decide what to do with the Drive file. Returns a question when both sides have data. */
export async function connect(): Promise<"loaded" | "created" | "in-sync" | "ask"> {
  set({ status: "syncing", message: undefined });
  try {
    await drive.signIn(true);
    const remote = await drive.findFile();
    const local = snapshot();
    const meta = readMeta();
    if (!remote) {
      const f = await drive.create(JSON.stringify(local));
      done(f); return "created";
    }
    if (meta?.fileId === remote.id && meta.remoteModified === remote.modifiedTime) { done(remote); return "in-sync"; }
    if (!local.profile) { await pull(remote); return "loaded"; }
    set({ status: "conflict", message: "Drive và máy này đều có dữ liệu khác nhau." });
    pendingRemote = remote;
    return "ask";
  } catch (e) { fail(e); throw e; }
}

let pendingRemote: drive.RemoteFile | null = null;

/** Resolve a conflict: keep the Drive copy, or overwrite Drive with this device's copy. */
export async function resolve(keep: "drive" | "device") {
  const remote = pendingRemote ?? (await drive.findFile());
  pendingRemote = null;
  if (!remote) return;
  set({ status: "syncing" });
  try {
    if (keep === "drive") await pull(remote);
    else done(await drive.overwrite(remote.id, JSON.stringify(snapshot())));
  } catch (e) { fail(e); }
}

async function pull(remote: drive.RemoteFile) {
  replaceFromRemote(parsePlanner(await drive.download(remote.id)));
  done(remote);
}

export async function push() {
  const meta = readMeta();
  if (!meta || !drive.hasToken()) return;
  set({ status: "syncing" });
  try {
    const now = await drive.meta(meta.fileId);
    if (now.modifiedTime !== meta.remoteModified) {
      pendingRemote = now;
      set({ status: "conflict", message: "File trên Drive vừa được sửa từ thiết bị khác." });
      return;
    }
    done(await drive.overwrite(meta.fileId, JSON.stringify(snapshot())));
  } catch (e) { fail(e); }
}

export async function refresh() {
  const meta = readMeta();
  if (!meta) return;
  set({ status: "syncing" });
  try { await pull(await drive.meta(meta.fileId)); } catch (e) { fail(e); }
}

export function disconnect(wipeDevice: boolean, reset: () => void) {
  drive.signOut();
  writeMeta(null);
  if (wipeDevice) reset();
  set({ status: drive.CLIENT_ID ? "signed-out" : "unconfigured", lastSync: undefined, link: undefined, message: undefined });
}

function done(f: drive.RemoteFile) {
  const prev = readMeta();
  const m = { fileId: f.id, remoteModified: f.modifiedTime, lastSync: new Date().toISOString(), link: f.webViewLink ?? prev?.link };
  writeMeta(m);
  set({ status: "saved", lastSync: m.lastSync, link: m.link, message: undefined });
}

function fail(e: unknown) {
  const err = e as drive.DriveError;
  set({ status: err.status === 401 ? "signed-out" : "error", message: err.message || "Lỗi đồng bộ" });
}
