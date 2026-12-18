// Pure rules for the personal save (no browser APIs) — unit-tested.
import { emptyData } from "./logic";
import type { PlannerData } from "./types";

export const MAX_SAVE_BYTES = 4_000_000;

export type SaveEnvelope = { app: "wedding-planner"; format: 1; savedAt: string; data: PlannerData };

export function wrap(data: PlannerData, savedAt: string): string {
  const body = JSON.stringify({ app: "wedding-planner", format: 1, savedAt, data } satisfies SaveEnvelope);
  if (body.length > MAX_SAVE_BYTES) throw new Error("Bản lưu quá lớn — hãy xoá bớt ảnh/ghi chú dài");
  return body;
}

/** Accepts the envelope or a bare plan (older exports). Throws on anything else. */
export function unwrap(text: string): PlannerData {
  const raw = JSON.parse(text) as Partial<SaveEnvelope> & Partial<PlannerData>;
  const d = (raw.app === "wedding-planner" ? raw.data : raw) as PlannerData | undefined;
  if (d?.version !== 1 || !Array.isArray(d.tasks)) throw new Error("Bản lưu không đúng định dạng");
  return { ...emptyData(), ...d };
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(6, user.length - 2)))}@${domain}`;
}

export type LoginInput = {
  sub: string;
  remoteModified: string | null; // modifiedTime of the save in the account, null = no save yet
  localHasPlan: boolean;
  localOwner: string | null;     // account that owns this browser's draft (null = guest / older version)
  localDirty: boolean;           // draft has changes that were not saved
  knownRemoteModified: string | null; // save version this draft was last loaded from / saved to
};

export type LoginAction =
  | "load-remote"     // open the account's save
  | "keep-local"      // this browser's draft is newer and based on the same save: keep it (unsaved)
  | "adopt-local"     // no save yet: keep the draft (guest / older version) and offer to save it
  | "ask"             // both changed: let the user choose
  | "start-empty";    // nothing to load; another account's draft is cleared

export function decideOnLogin(i: LoginInput): LoginAction {
  const mine = i.localOwner === i.sub;
  const foreign = i.localOwner !== null && !mine;
  if (i.remoteModified) {
    if (!i.localHasPlan || foreign) return "load-remote";
    if (mine && !i.localDirty) return "load-remote";
    if (mine && i.knownRemoteModified === i.remoteModified) return "keep-local";
    return "ask";
  }
  if (i.localHasPlan && !foreign) return "adopt-local";
  return "start-empty";
}
