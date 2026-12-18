# Changelog

All notable changes to zeo-browser are written here, in the format of
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/). Earlier history lives in the git log.

## [0.3.2] — 2026-12-18

### Security

- **The picker obeys the operator only** (Zeo security audit §6.61, area 4, finding 10). While
  the picker was armed, the page could dispatch pointer and keyboard events of its own and
  choose which elements became chips in the sidebar composer, or end the picker with a fake
  Escape. The picker now ignores every press, hover and Escape the browser marks
  `isTrusted: false`; the operator's own input works as before.
- **minimatch 11.0.12** ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w),
  low), a development dependency only: 11.0.6–11.0.9 let a `__proto__` pattern key bypass the
  cache-key weighting of the shared matcher cache. It arrives through `eslint` and
  `typescript-eslint`; nothing in the extension carries it.

## [0.3.1] — 2026-12-05

### Security

- **A permission card shows what it approves.** Allow and Always allow were offered under the
  tool call's title alone, so an MCP call's parameters, or a command behind a short title, were
  approved unseen (Zeo security audit, 2026-12-05). The card now shows the call's kind and its
  raw input as plain text, in a scrollable block, before the buttons; an expanded tool entry
  shows the same block. The two fields (`tool_kind`, `raw_input`) are optional on the wire, and
  Zeo sends them only to an extension newer than 0.3.0, because 0.3.0 refuses a message carrying
  a field it does not know: **this needs a release above 0.3.0 to take effect**.

## [0.3.0] — 2026-11-29

Chrome and Chromium only: the Firefox build is gone. On Chrome the extension behaves exactly as
0.2.1.

### Removed

- **The Firefox build.** Firefox support was discontinued on 2026-10-25, and this release removes
  the target itself: `npm run build` writes `dist/chrome` only (no `dist/firefox`, no
  `dist/zeo-browser-firefox.zip`), `manifests/firefox.json` is deleted, and a release carries the
  Chrome zip and its `SHA256SUMS` but no `zeo-browser-firefox-<version>.xpi`. The code paths that
  existed only for Firefox went with it: browser detection, the `sidebarAction` toggle, and the
  port-less site pattern the Pick tool asked Firefox for. The wire protocol still accepts
  `"firefox"` as a client browser, because that list is Zeo's.
  Downstream: Gentoo's `www-plugins/zeo-browser`, which packaged the `.xpi`, has no 0.3.0 to
  package and is masked for removal; Zeo stopped installing the Firefox host manifest and
  pulling that package in on 2026-11-27.
- The `overrides` that forced minimatch 11.0.1 and `@isaacs/nonrecursive-glob-match` 1.0.1:
  eslint and typescript-eslint now ask for minimatch 11 themselves, so the resolver picks
  minimatch 11.0.9 and nonrecursive-glob-match 1.1.0 without them.

### Changed

- Development dependencies at their newest versions: @playwright/test 1.65.1, eslint 10.16.0,
  typescript-eslint 8.74.0, vitest 5.1.2, prettier 3.10.1, globals 17.14.0, @axe-core/playwright
  4.14.1, @types/chrome 0.3.9, @types/node 26.6.11 and @tsconfig/node24 24.0.6. TypeScript stays
  on 6.0.3: typescript-eslint does not support TypeScript 7 yet. `npm audit` and `osv-scanner`
  report nothing.

## [0.2.1] — 2026-11-03

Maintenance release: the extension behaves exactly as 0.2.0.

### Security

- Development dependencies: vite 8.3.5, happy-dom 21.0.4 and minimatch 11.0.1 (forced through
  `overrides` under eslint and typescript-eslint) remove GHSA-698v-4r3x-3vcv and five other vite
  advisories, GHSA-834v-8h66-3h79, GHSA-c8p4-j97h-3vg8 and GHSA-g3hv-75wg-m249. None of them is
  in the extension. `npm audit` and `osv-scanner` now report nothing.
- Regression tests pin markdown-it 15.0.3, shipped in 0.2.0: render time grows linearly on
  GHSA-gfr2-rv44-r23c's input, ordinary Markdown renders as before, and an e2e spec checks that
  the built sidebar is not held back by a 200 000-line unclosed definition.

### Added

- `scripts/ci-vm.sh` runs every check from a fresh clone in a disposable KVM guest, and builds
  the release zip there.
- Every pull request is checked by a minimal GitHub workflow: typecheck, unit tests and a
  lockfile audit.

## [0.2.0] — 2026-11-03

Pairs with Zeo 0.8.0.

### Added

- The thread snapshot's optional `subagents` list — each child's `title` and `status`
  (`running`, `waiting`, `done`, `failed`, `canceled`, `unknown`) — is accepted. Zeo sends it
  for a thread with ACP subagents and omits it otherwise.
- The `unconfirmed` thread state, which Zeo sends for a resumed session whose activity the
  agent has not reported yet, is accepted and shown as "Not confirmed yet".

### Fixed

- 0.1.x refused a whole snapshot carrying either of the above, so such a thread did not show
  in the sidebar at all.

### Security

- zod 4.6.7 and markdown-it 15.0.3, both bundled into the extension: zod 4.6.5 could exhaust
  memory validating an oversized constrained collection (GHSA-mrhx-c7xc-m3w5), and markdown-it
  15.0.2 had two quadratic-time slowdowns (GHSA-gfr2-rv44-r23c; GHSA-vfgh-jcmw-g37q, not
  reachable here since inline HTML is off). Both inputs come from the local Zeo.
