"use client";
// Login + explicit Save. The browser keeps a working draft (localStorage) of the current session;
// pressing Save writes it to the user's private save in their Google account (see cloud.ts).
// Rules: nothing is written to the account without a real user action (click or Ctrl/⌘+S),
// a save that changed on another device is never overwritten silently, the token is never stored.
import { useSyncExternalStore } from "react";
import * as cloud from "./cloud";
import { decideOnLogin, unwrap, wrap } from "./session-logic";
import { onChange, replaceFromRemote, resetAll, snapshot } from "./store";

const META_KEY = "wedding-planner.session";
const GUEST_KEY = "wedding-planner.guest";
const OLD_META_KEY = "wedding-planner.drive";

type Meta = { sub: string; email: string; name: string; picture?: string; fileId?: string; remoteModified?: string; savedAt?: string; dirty?: boolean };

export type Session = {
  auth: "boot" | "unconfigured" | "signed-out" | "signing-in" | "guest" | "signed-in";
  save: "idle" | "dirty" | "saving" | "saved" | "conflict" | "error";
  account?: { name: string; email: string; picture?: string };
  hint?: { name: string; email: string };   // last account on this device, for "Continue as…"
  savedAt?: string;
  message?: string;
  conflictAt?: string;
};

let state: Session = { auth: "boot", save: "idle" };
const subs = new Set<() => void>();
let started = false;
let busy: Promise<unknown> | null = null;
let pending: cloud.SaveFile | null = null;

function set(s: Partial<Session>) { state = { ...state, ...s }; subs.forEach((f) => f()); }
function readMeta(): Meta | null { try { return JSON.parse(localStorage.getItem(META_KEY) || "null"); } catch { return null; } }
function writeMeta(m: Meta | null) { if (m) localStorage.setItem(META_KEY, JSON.stringify(m)); else localStorage.removeItem(META_KEY); }
function patchMeta(p: Partial<Meta>) { const m = readMeta(); if (m) writeMeta({ ...m, ...p }); }

export function useSession(): Session {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}

export function startSession() {
  if (started || typeof window === "undefined") return;
  started = true;
  localStorage.removeItem(OLD_META_KEY); // pre-login version's Drive link
  const m = readMeta();
  const hint = m ? { name: m.name, email: m.email } : undefined;
  if (!cloud.CLIENT_ID) set({ auth: "unconfigured", save: "idle" });
  else if (localStorage.getItem(GUEST_KEY) === "1") set({ auth: "guest", hint });
  else set({ auth: "signed-out", hint, save: m?.dirty ? "dirty" : "idle", savedAt: m?.savedAt });

  onChange((origin) => {
    if (origin === "remote") return;
    if (state.auth === "signed-in") { patchMeta({ dirty: true }); if (state.save !== "conflict") set({ save: "dirty" }); }
  });
  window.addEventListener("beforeunload", (e) => { if (state.auth === "signed-in" && (state.save === "dirty" || state.save === "conflict")) e.preventDefault(); });
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && e.isTrusted) { e.preventDefault(); void save(e); }
  });
}

function one<T>(fn: () => Promise<T>): Promise<T | undefined> {
  if (busy) return Promise.resolve(undefined);
  const p = fn().finally(() => { busy = null; });
  busy = p;
  return p;
}

/** Sign in (from a click) and open the account's save. */
export function signIn(useOtherAccount = false) {
  return one(async () => {
    const prev = readMeta();
    const before = state.auth;
    set({ auth: "signing-in", message: undefined });
    try {
      await cloud.signIn(useOtherAccount ? undefined : prev?.email);
      const acc = await cloud.account();
      const remote = await cloud.findSave();
      const local = snapshot();
      const action = decideOnLogin({
        sub: acc.sub, remoteModified: remote?.modifiedTime ?? null, localHasPlan: !!local.profile,
        localOwner: prev?.sub ?? null, localDirty: !!prev?.dirty, knownRemoteModified: prev?.remoteModified ?? null,
      });
      localStorage.removeItem(GUEST_KEY);
      const same = prev?.sub === acc.sub;
      writeMeta({ sub: acc.sub, email: acc.email, name: acc.name, picture: acc.picture,
        fileId: remote?.id, remoteModified: same ? prev?.remoteModified : undefined, savedAt: same ? prev?.savedAt : undefined, dirty: same ? prev?.dirty : false });
      set({ auth: "signed-in", account: { name: acc.name, email: acc.email, picture: acc.picture }, hint: { name: acc.name, email: acc.email } });
      if (action === "load-remote") await load(remote!);
      else if (action === "keep-local") set({ save: "dirty", savedAt: prev?.savedAt });
      else if (action === "adopt-local") { patchMeta({ dirty: true }); set({ save: "dirty", message: "Bản đang làm chưa được lưu vào tài khoản — bấm Lưu." }); }
      else if (action === "start-empty") { resetAll(); patchMeta({ dirty: false }); set({ save: "idle", savedAt: undefined }); }
      else { pending = remote; set({ save: "conflict", conflictAt: remote!.modifiedTime }); }
    } catch (e) {
      cloud.signOut();
      set({ auth: before === "guest" ? "guest" : "signed-out", message: (e as Error).message });
    }
  });
}

async function load(remote: cloud.SaveFile) {
  const text = await cloud.read(remote.id);
  replaceFromRemote(unwrap(text));
  let savedAt = remote.modifiedTime;
  try { savedAt = (JSON.parse(text) as { savedAt?: string }).savedAt ?? savedAt; } catch { /* bare plan */ }
  patchMeta({ fileId: remote.id, remoteModified: remote.modifiedTime, savedAt, dirty: false });
  set({ save: "saved", savedAt, message: undefined, conflictAt: undefined });
}

/** Save the current draft. Only real user events count: scripted clicks/keypresses are ignored. */
export function save(evt?: { isTrusted: boolean }) {
  if (evt && !evt.isTrusted) return Promise.resolve(undefined);
  if (state.auth !== "signed-in" || state.save === "conflict") return Promise.resolve(undefined);
  return one(async () => {
    const m = readMeta();
    if (!m) return;
    set({ save: "saving", message: undefined });
    try {
      if (!cloud.hasToken()) await cloud.signIn(m.email);
      const at = new Date().toISOString();
      const body = wrap(snapshot(), at);
      let file: cloud.SaveFile;
      if (m.fileId) {
        const now = await cloud.meta(m.fileId);
        if (m.remoteModified && now.modifiedTime !== m.remoteModified) { pending = now; set({ save: "conflict", conflictAt: now.modifiedTime }); return; }
        file = await cloud.overwrite(m.fileId, body);
      } else {
        const existing = await cloud.findSave();
        if (existing) { pending = existing; set({ save: "conflict", conflictAt: existing.modifiedTime }); return; }
        file = await cloud.create(body);
      }
      patchMeta({ fileId: file.id, remoteModified: file.modifiedTime, savedAt: at, dirty: false });
      set({ save: "saved", savedAt: at });
    } catch (e) {
      set({ save: "error", message: (e as Error).message });
    }
  });
}

/** Resolve a conflict: open the account's save, or replace it with this draft. */
export function resolve(keep: "account" | "draft", evt?: { isTrusted: boolean }) {
  if (evt && !evt.isTrusted) return Promise.resolve(undefined);
  return one(async () => {
    const remote = pending ?? (await cloud.findSave());
    pending = null;
    if (!remote) { set({ save: "dirty", conflictAt: undefined }); return; }
    set({ save: "saving" });
    try {
      if (!cloud.hasToken()) await cloud.signIn(readMeta()?.email);
      if (keep === "account") await load(remote);
      else {
        const at = new Date().toISOString();
        const f = await cloud.overwrite(remote.id, wrap(snapshot(), at));
        patchMeta({ fileId: f.id, remoteModified: f.modifiedTime, savedAt: at, dirty: false });
        set({ save: "saved", savedAt: at, conflictAt: undefined });
      }
    } catch (e) { set({ save: "error", message: (e as Error).message }); }
  });
}

/** Re-open the last save (drops unsaved changes in this browser). */
export function reload() {
  return one(async () => {
    const m = readMeta();
    if (!m?.fileId) return;
    set({ save: "saving" });
    try {
      if (!cloud.hasToken()) await cloud.signIn(m.email);
      await load(await cloud.meta(m.fileId));
    } catch (e) { set({ save: "error", message: (e as Error).message }); }
  });
}

export function continueAsGuest() {
  localStorage.setItem(GUEST_KEY, "1");
  set({ auth: "guest", message: undefined });
}

/** Sign out. The draft in this browser is removed so the next person sees nothing;
 *  `forget` also removes the remembered account name. */
export function signOut(forget = false) {
  cloud.signOut();
  const m = readMeta();
  resetAll();
  localStorage.removeItem(GUEST_KEY);
  writeMeta(forget || !m ? null : { sub: m.sub, email: m.email, name: m.name, picture: m.picture });
  set({ auth: cloud.CLIENT_ID ? "signed-out" : "unconfigured", save: "idle", account: undefined, savedAt: undefined, message: undefined,
    conflictAt: undefined, hint: forget || !m ? undefined : { name: m.name, email: m.email } });
}
