// Builds dist/chrome, the unpacked Chrome/Chromium extension. Exits non-zero, naming the path, on
// any failure. Chrome is the only target: the Firefox build was removed in 0.3.0 (CHANGELOG).
import { mkdir, rm, writeFile, copyFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { buildManifest } from "./manifest.mjs";
import { extensionIdFromKey } from "./extension-id.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");

// Output name → source entry. picker.js is injected by scripting.executeScript({files}), so it
// must be one self-contained classic script.
const ENTRIES = {
  background: "src/background.ts",
  "sidebar/main": "src/sidebar/main.ts",
  picker: "src/picker/content.ts",
};
const STATIC = ["src/sidebar/index.html", "src/sidebar/style.css"];

// picker.js must not carry zod (~800 KB injected on every pick). Its only route to zod is
// src/picker/summary.ts, a byte-for-byte copy of zeo-devtools' file that imports "../contract.js";
// for the picker entry that one import is resolved to the zod-free constants module instead.
const SUMMARY = join(ROOT, "src/picker/summary.ts");
const CONTRACT_CONSTANTS = join(ROOT, "src/contract-constants.ts");
// The completion value of an injected file is the `result` executeScript hands back. picker.js
// ends with this expression, so its result is the boot status ("mounted" | "protected" | "failed")
// that src/picker/content.ts leaves under this key; src/picker/inject.ts reads it.
const PICKER_STATUS_FOOTER = 'globalThis[Symbol.for("zeo-browser.picker")]?.status;';
const pickerWithoutZod = {
  name: "picker-without-zod",
  setup(b) {
    b.onResolve({ filter: /^\.\.\/contract\.js$/ }, (args) =>
      args.importer === SUMMARY ? { path: CONTRACT_CONSTANTS } : undefined,
    );
  },
};

async function fsStep(what, path, fn) {
  try {
    return await fn();
  } catch (err) {
    throw new Error(`${what} ${relative(ROOT, path) || path} failed`, { cause: err });
  }
}

async function buildChrome() {
  const out = join(DIST, "chrome");
  await fsStep("creating", out, () => mkdir(join(out, "sidebar"), { recursive: true }));
  for (const [name, src] of Object.entries(ENTRIES)) {
    await build({
      entryPoints: [join(ROOT, src)],
      outfile: join(out, `${name}.js`),
      bundle: true,
      format: name === "picker" ? "iife" : "esm",
      plugins: name === "picker" ? [pickerWithoutZod] : [],
      footer: name === "picker" ? { js: PICKER_STATUS_FOOTER } : undefined,
      target: "chrome116",
      platform: "browser",
      legalComments: "none",
      logLevel: "silent",
      define: { __HAS_DEBUGGER__: "true" },
    }).catch((err) => {
      const detail = (err.errors ?? []).map((e) => e.text).join("; ");
      throw new Error(`esbuild failed for ${src}: ${detail || err.message}`, {
        cause: err,
      });
    });
  }
  for (const src of STATIC) {
    const dest = join(out, relative(join(ROOT, "src"), join(ROOT, src)));
    await fsStep("copying", join(ROOT, src), () => copyFile(join(ROOT, src), dest));
  }
  const manifestPath = join(out, "manifest.json");
  await fsStep("writing", manifestPath, () =>
    writeFile(manifestPath, JSON.stringify(buildManifest("chrome"), null, 2) + "\n"),
  );
}

async function main() {
  await fsStep("removing", DIST, () => rm(DIST, { recursive: true, force: true }));
  await buildChrome();
  const id = extensionIdFromKey(String(buildManifest("chrome").key));
  console.log(`zeo-browser build ok: dist/chrome`);
  console.log(`chrome extension id: ${id}`);
}

main().catch((err) => {
  console.error(`zeo-browser build failed: ${err.message}`);
  if (err.cause) {
    console.error(`  cause: ${err.cause.message ?? err.cause}`);
  }
  process.exitCode = 1;
});
