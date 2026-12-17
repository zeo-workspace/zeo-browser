// @vitest-environment happy-dom
// Zeo security audit §6.61, area 4, finding 10 (2026-12-17) — the picker obeys the operator's
// input only. While the picker is armed, the page can dispatch pointer and keyboard events of its
// own; a browser marks those `isTrusted: false`, and the picker must ignore them.
//
// Hostile halves first:
//   - a synthetic press picks nothing and leaves the picker armed (wrongly: the page chooses
//     what lands in the sidebar composer);
//   - a synthetic Escape neither ends the picker nor delivers what the operator has pending;
//   - a synthetic hover does not move the overlay's target;
//   - converses: the same events, trusted, pick, end and hover as before.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startPicker } from "../../src/picker/content.js";
import { trusted } from "../helpers/trusted.js";

let roots: ShadowRoot[] = [];
const original = Element.prototype.attachShadow;
beforeEach(() => {
  roots = [];
  // Recorded open so the test can read the overlay; the picker still asks for "closed".
  Element.prototype.attachShadow = function (init: ShadowRootInit) {
    const root = original.call(this, { ...init, mode: "open" });
    roots.push(root);
    return root;
  };
  const parsed = new DOMParser().parseFromString(
    '<body><button id="save">Save</button><p id="para">x</p></body>',
    "text/html",
  );
  document.body.replaceChildren(...[...parsed.body.childNodes].map((n) => document.adoptNode(n)));
});
afterEach(() => {
  Element.prototype.attachShadow = original;
  // Ends any press tail left by a trusted pick.
  document.body.dispatchEvent(trusted(new MouseEvent("click", { bubbles: true, composed: true })));
});

const byId = (id: string) => document.getElementById(id)!;
const mouse = (type: string, init: MouseEventInit = {}) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...init });
const escape = () => new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
const picked = (send: ReturnType<typeof vi.fn>) =>
  send.mock.calls.map((c) => c[0]).filter((m: any) => m?.type === "picked" && m.items?.length);

describe("the picker ignores events the page dispatches", () => {
  it("hostile: a synthetic press picks nothing and the picker stays armed", () => {
    const send = vi.fn();
    const p = startPicker({ send });
    byId("save").dispatchEvent(mouse("pointerdown"));
    expect(picked(send)).toHaveLength(0);
    expect(p.active).toBe(true);
    // Converse: the operator's press picks it.
    byId("save").dispatchEvent(trusted(mouse("pointerdown")));
    expect(picked(send)).toHaveLength(1);
    expect(p.active).toBe(false);
  });

  it("hostile: a synthetic Escape neither ends the picker nor delivers the pending pick", () => {
    const send = vi.fn();
    const p = startPicker({ send });
    byId("save").dispatchEvent(trusted(mouse("pointerdown", { shiftKey: true })));
    document.dispatchEvent(escape());
    expect(picked(send)).toHaveLength(0);
    expect(p.active).toBe(true);
    // Converse: the operator's Escape delivers it.
    document.dispatchEvent(trusted(escape()));
    expect(picked(send)).toHaveLength(1);
    expect(p.active).toBe(false);
  });

  it("hostile: a synthetic hover does not move the overlay's target", () => {
    const p = startPicker({ send: vi.fn() });
    byId("save").dispatchEvent(trusted(mouse("pointermove")));
    expect(roots[0]!.textContent).toContain("button · #save");
    byId("para").dispatchEvent(mouse("pointermove"));
    byId("para").dispatchEvent(mouse("pointerover"));
    byId("para").dispatchEvent(mouse("mouseover"));
    expect(roots[0]!.textContent).toContain("button · #save");
    expect(roots[0]!.textContent).not.toContain("p · #para");
    p.stop();
  });
});
