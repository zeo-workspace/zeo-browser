// The one place that reaches the browser (story 045, design.md §A1). Every module reaches the
// WebExtension API through `api`, so tests mock this module instead of a global. Chrome/Chromium
// is the only target since 0.3.0 (the Firefox build was removed).
//
// `__HAS_DEBUGGER__` is injected by scripts/build.mjs (esbuild `define`). Under vitest nothing
// injects it, so it is read behind a `typeof` guard and falls back to runtime detection.

const globals = globalThis as { chrome?: typeof chrome };

/**
 * The WebExtension API. Outside an extension page (Node, tests) it is `undefined` at runtime;
 * tests that reach it mock this module.
 */
export const api: typeof chrome = globals.chrome as typeof chrome;

/** Whether `chrome.debugger` exists here (R11.9: without it, no recorder). */
export const HAS_DEBUGGER: boolean =
  typeof __HAS_DEBUGGER__ !== "undefined"
    ? __HAS_DEBUGGER__
    : typeof api?.debugger?.attach === "function";
