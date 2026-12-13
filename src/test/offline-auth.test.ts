import { describe, expect, it } from "vitest";
import { offlineAccess, parseRememberedOwner, storedSessionUserId } from "@/lib/offline-auth";
import { isPreviewHost, offlineCacheAllowed } from "@/lib/pwa-register";

const owner = { userId: "u1", email: "owner@example.com", isOwner: true };

describe("offline access to the page frame", () => {
  it("lets the remembered owner through when offline with a matching stored sign-in", () => {
    expect(offlineAccess(false, "u1", owner)).toEqual({ ok: true, email: "owner@example.com" });
  });
  it("refuses a different stored sign-in", () => {
    expect(offlineAccess(false, "u2", owner)).toEqual({ ok: false });
  });
  it("refuses when no sign-in is stored or nobody was remembered", () => {
    expect(offlineAccess(false, null, owner)).toEqual({ ok: false });
    expect(offlineAccess(false, "u1", null)).toEqual({ ok: false });
  });
  it("refuses a remembered non-owner", () => {
    expect(offlineAccess(false, "u1", { ...owner, isOwner: false })).toEqual({ ok: false });
  });
  it("never uses the remembered note while online", () => {
    expect(offlineAccess(true, "u1", owner)).toEqual({ ok: false });
  });
  it("ignores malformed or non-owner notes", () => {
    expect(parseRememberedOwner(null)).toBeNull();
    expect(parseRememberedOwner("nope")).toBeNull();
    expect(parseRememberedOwner(JSON.stringify({ userId: "u1", email: "a@b.c", isOwner: false }))).toBeNull();
    expect(parseRememberedOwner(JSON.stringify(owner))).toEqual(owner);
  });
  it("reads the stored sign-in's user id without the network", () => {
    const items: Record<string, string> = { other: "x", "sb-abc-auth-token": JSON.stringify({ user: { id: "u1" } }) };
    const keys = Object.keys(items);
    const storage = { length: keys.length, key: (i: number) => keys[i] ?? null, getItem: (k: string) => items[k] ?? null };
    expect(storedSessionUserId(storage)).toBe("u1");
    expect(storedSessionUserId({ length: 0, key: () => null, getItem: () => null })).toBeNull();
  });
});

describe("offline page cache registration", () => {
  const base = { prod: true, inIframe: false, hostname: "tah.3bi.io", search: "" };
  it("is allowed on the live Hub", () => {
    expect(offlineCacheAllowed(base)).toBe(true);
    expect(offlineCacheAllowed({ ...base, hostname: "trusted-agent-resource-hub.lovable.app" })).toBe(true);
  });
  it("is refused in dev, iframes, previews and with the off switch", () => {
    expect(offlineCacheAllowed({ ...base, prod: false })).toBe(false);
    expect(offlineCacheAllowed({ ...base, inIframe: true })).toBe(false);
    expect(offlineCacheAllowed({ ...base, search: "?sw=off" })).toBe(false);
    expect(isPreviewHost("id-preview--f6ffd8ed-47bf-40c1-90a4-e962e72c12f6.lovable.app")).toBe(true);
    expect(isPreviewHost("preview-12--shop.lovable.app")).toBe(true);
    expect(isPreviewHost("project--abc-dev.lovable.app")).toBe(true);
    expect(isPreviewHost("x.lovableproject.com")).toBe(true);
    expect(isPreviewHost("preview-v2--shop.example.com")).toBe(false);
  });
});
