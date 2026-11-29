// One source, one target: manifest.base.json plus the Chrome overlay (design.md §A1). Overlay keys
// replace base keys whole; nothing is deep-merged. The Firefox overlay was removed in 0.3.0; the
// base/overlay split stays so browser-specific keys keep living apart from the shared ones.
import BASE from "../manifest.base.json" with { type: "json" };
import chrome from "../manifests/chrome.json" with { type: "json" };

/** @type {Record<string, Record<string, unknown>>} */
const OVERLAYS = { chrome };

/**
 * @param {"chrome"} browser
 * @returns {Record<string, unknown>} a fresh manifest object; callers may mutate it
 */
export function buildManifest(browser) {
  const overlay = Object.hasOwn(OVERLAYS, browser) ? OVERLAYS[browser] : undefined;
  if (!overlay) {
    throw new Error(`unknown browser ${JSON.stringify(browser)}: expected chrome`);
  }
  return structuredClone({ ...BASE, ...overlay });
}
