// Story 045, task 1.2 — the manifest (design.md §A1). Chrome is the only target since 0.3.0.
// Requirements: R1.1, R1.2, R1.3, R1.4, R8.1, R8.3.
// Contract: `scripts/manifest.mjs` exports `buildManifest(browser: "chrome"): object`, pure,
// returning the manifest.json object the build writes into `dist/chrome/`.
//
// Hostile halves first: the manifest must carry ONLY Chrome's background and sidebar keys (Chrome
// refuses `background.scripts`) and nothing of the removed Firefox overlay, and the permission
// set is an exact set — an extra permission fails as much as a missing one.
import { describe, expect, it } from "vitest";
import { buildManifest } from "../scripts/manifest.mjs";

type Manifest = Record<string, any>;
const chrome = () => buildManifest("chrome") as Manifest;
const sorted = (xs: unknown) => [...(xs as string[])].sort();

describe("background and sidebar keys (hostile)", () => {
  it("Chrome: service_worker module, no background.scripts, side_panel, no sidebar_action", () => {
    const m = chrome();
    expect(m.background).toEqual({ service_worker: "background.js", type: "module" });
    expect(m.background.scripts).toBeUndefined();
    expect(m.side_panel).toEqual({ default_path: "sidebar/index.html" });
    expect(m.sidebar_action).toBeUndefined();
  });

  it("nothing of the removed Firefox overlay is left, and asking for it throws", () => {
    expect(chrome().browser_specific_settings).toBeUndefined();
    expect(() => buildManifest("firefox" as "chrome")).toThrow(/unknown browser "firefox"/);
  });
});

describe("permissions (R1.3, R1.4)", () => {
  it("Chrome requests exactly the six permissions", () => {
    expect(sorted(chrome().permissions)).toEqual(
      sorted(["nativeMessaging", "sidePanel", "activeTab", "scripting", "storage", "debugger"]),
    );
  });

  it("asks for <all_urls> only as an optional host permission", () => {
    const m = chrome();
    expect(m.optional_host_permissions).toEqual(["<all_urls>"]);
    expect(m.host_permissions ?? []).toEqual([]);
    expect(m.permissions).not.toContain("<all_urls>");
  });
});

describe("identity (R1.2) and minimum versions (Q11)", () => {
  it("Chrome carries the committed public key and minimum_chrome_version 116", () => {
    const m = chrome();
    expect(typeof m.key).toBe("string");
    expect(m.key).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(m.key.length).toBeGreaterThan(300);
    expect(m.minimum_chrome_version).toBe("116");
  });

  it("is MV3", () => {
    expect(chrome().manifest_version).toBe(3);
  });
});

describe("commands (R8.3, R9.1)", () => {
  // Task 13.3 (design.md §A1 v5): start-picker moved from Alt+Shift+E to Alt+Shift+D.
  it("declares open-sidebar Alt+Shift+Y and start-picker Alt+Shift+D", () => {
    const m = chrome();
    expect(m.commands["open-sidebar"].suggested_key.default).toBe("Alt+Shift+Y");
    expect(m.commands["start-picker"].suggested_key.default).toBe("Alt+Shift+D");
  });

  // Amended at Run mode (post-review): _execute_sidebar_action would bind Alt+Shift+Y twice.
  it("does not declare _execute_sidebar_action", () => {
    expect(chrome().commands._execute_sidebar_action).toBeUndefined();
  });
});

it("buildManifest is pure: two calls give equal, independent objects", () => {
  const a = chrome();
  const b = chrome();
  expect(b).toEqual(a);
  a.permissions.push("tabs");
  expect(chrome().permissions).not.toContain("tabs");
});
