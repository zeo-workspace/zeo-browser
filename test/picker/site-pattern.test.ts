// Story 045, task 13.5 — the site a Pick asks for (R9.13, R9.20, F5).
// Chrome honours the port in a host-permission pattern, so the pattern keeps it. (The port-less
// variant existed for Firefox, which matched no tab against a pattern naming a port; it went with
// the Firefox build in 0.3.0.)
import { describe, expect, it, vi } from "vitest";
import { originPattern, startPick } from "../../src/picker/inject.js";
import { TEXT } from "../../src/sidebar/text.js";

const api = (inject: () => Promise<unknown>) => ({
  permissions: { request: vi.fn(async () => true) },
  scripting: { executeScript: vi.fn(inject) },
});

describe("originPattern (R9.13, F5)", () => {
  it("keeps the port", () => {
    expect(originPattern("http://localhost:8451/doc.pdf")).toBe("http://localhost:8451/*");
    expect(originPattern("https://app.example:8443/a?b=1")).toBe("https://app.example:8443/*");
  });

  it("a URL with no port names the bare site", () => {
    expect(originPattern("https://app.example/")).toBe("https://app.example/*");
  });
});

describe("startPick asks for a pattern the browser can match (R9.13, R9.20)", () => {
  it("asks for the site with its port", async () => {
    const a = api(async () => [{ result: "mounted" }]);
    await startPick({ id: 7, url: "http://localhost:8451/" }, a as never);
    expect(a.permissions.request).toHaveBeenCalledWith({ origins: ["http://localhost:8451/*"] });
  });

  it("an injection refused for a missing host permission reads as protected (R9.20)", async () => {
    const a = api(async () => {
      throw new Error("Missing host permission for the tab");
    });
    const r = await startPick({ id: 3, url: "http://localhost:8451/doc.pdf" }, a as never);
    expect(r).toMatchObject({ ok: false, reason: "protected", message: TEXT.protectedPage });
  });
});
