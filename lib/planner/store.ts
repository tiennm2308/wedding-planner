"use client";
// Local-first store: the plan lives in this browser (localStorage) as a cache; the
// durable copy is the user's private save in their Google account (see cloud.ts / session.ts).
import { useSyncExternalStore } from "react";
import { emptyData } from "./logic";
import type { PlannerData } from "./types";

const KEY = "wedding-planner.v1";
let cache: PlannerData | null = null;
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT = emptyData();

function load(): PlannerData {
  if (cache) return cache;
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    cache = raw ? { ...emptyData(), ...(JSON.parse(raw) as PlannerData) } : emptyData();
  } catch {
    cache = emptyData();
  }
  return cache;
}

const changeListeners = new Set<(origin: "local" | "remote") => void>();

function save(next: PlannerData, origin: "local" | "remote" = "local") {
  cache = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
  changeListeners.forEach((l) => l(origin));
}

/** Called after every change; origin "remote" = data just loaded from the account save. */
export function onChange(fn: (origin: "local" | "remote") => void) {
  changeListeners.add(fn);
  return () => { changeListeners.delete(fn); };
}

export function snapshot(): PlannerData { return load(); }

export function parsePlanner(text: string): PlannerData {
  const d = JSON.parse(text) as PlannerData;
  if (d?.version !== 1 || !Array.isArray(d.tasks)) throw new Error("File không đúng định dạng Wedding Planner");
  return { ...emptyData(), ...d };
}

export function replaceFromRemote(d: PlannerData) { save(d, "remote"); }

export function update(fn: (d: PlannerData) => PlannerData) { save(fn(load())); }

export function usePlanner(): PlannerData {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
      window.addEventListener("storage", onStorage);
      return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
    },
    load,
    () => SERVER_SNAPSHOT,
  );
}

export function useHydrated(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function exportJson(): string { return JSON.stringify(load(), null, 2); }

export function importJson(text: string) { save(parsePlanner(text)); }

export function resetAll() { save(emptyData()); }

// Generic list helpers -------------------------------------------------------
type ListKey = { [K in keyof PlannerData]-?: PlannerData[K] extends { id: string }[] ? K : never }[keyof PlannerData];

export function upsert<K extends ListKey>(key: K, item: PlannerData[K][number]) {
  update((d) => {
    const list = d[key] as { id: string }[];
    const i = list.findIndex((x) => x.id === (item as { id: string }).id);
    const next = i >= 0 ? list.map((x, j) => (j === i ? item : x)) : [...list, item];
    return { ...d, [key]: next };
  });
}

export function patch<K extends ListKey>(key: K, id: string, fields: Partial<PlannerData[K][number]>) {
  // Any edit turns a generated ("gợi ý") item into the user's own, so regeneration keeps it.
  update((d) => ({ ...d, [key]: (d[key] as { id: string; auto?: boolean }[]).map((x) => (x.id === id ? { ...x, ...fields, ...("auto" in x ? { auto: false } : {}) } : x)) }));
}

export function remove<K extends ListKey>(key: K, id: string) {
  update((d) => ({ ...d, [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id) }));
}
