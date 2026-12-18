import { describe, expect, it } from "vitest";
import { emptyData } from "./logic";
import { decideOnLogin, maskEmail, MAX_SAVE_BYTES, unwrap, wrap, type LoginInput } from "./session-logic";

const base: LoginInput = { sub: "u1", remoteModified: "2099-01-02T00:00:00Z", localHasPlan: true, localOwner: "u1", localDirty: false, knownRemoteModified: "2099-01-01T00:00:00Z" };

describe("decideOnLogin", () => {
  it("opens the account save when this browser has nothing or only a clean copy", () => {
    expect(decideOnLogin({ ...base, localHasPlan: false })).toBe("load-remote");
    expect(decideOnLogin(base)).toBe("load-remote");
  });
  it("never shows another account's draft", () => {
    expect(decideOnLogin({ ...base, localOwner: "someone-else", localDirty: true })).toBe("load-remote");
    expect(decideOnLogin({ ...base, remoteModified: null, localOwner: "someone-else" })).toBe("start-empty");
  });
  it("keeps unsaved work made on top of the latest save", () => {
    expect(decideOnLogin({ ...base, localDirty: true, knownRemoteModified: base.remoteModified })).toBe("keep-local");
  });
  it("asks when both the draft and the save changed", () => {
    expect(decideOnLogin({ ...base, localDirty: true })).toBe("ask");
    expect(decideOnLogin({ ...base, localOwner: null })).toBe("ask"); // trial draft vs existing save
  });
  it("adopts a trial draft when the account has no save yet", () => {
    expect(decideOnLogin({ ...base, remoteModified: null, localOwner: null })).toBe("adopt-local");
    expect(decideOnLogin({ ...base, remoteModified: null, localHasPlan: false })).toBe("start-empty");
  });
});

describe("save envelope", () => {
  it("round-trips and accepts bare older exports", () => {
    const d = { ...emptyData(), notes: "Sample note" } as ReturnType<typeof emptyData>;
    expect(unwrap(wrap(d, "2099-01-01T00:00:00Z"))).toMatchObject({ version: 1 });
    expect(unwrap(JSON.stringify(d))).toMatchObject({ version: 1 });
  });
  it("rejects foreign or oversized content", () => {
    expect(() => unwrap('{"hello":1}')).toThrow();
    const big = { ...emptyData(), tasks: [{ id: "x", title: "a".repeat(MAX_SAVE_BYTES) }] } as unknown as ReturnType<typeof emptyData>;
    expect(() => wrap(big, "t")).toThrow();
  });
  it("masks e-mail addresses", () => {
    expect(maskEmail("sample.user@example.com")).toBe("sa••••••@example.com");
  });
});
