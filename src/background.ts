// The background (story 045, design.md §A2): gesture-bound actions and the debugger janitor.
//
// Each concern lives in its own module and is installed here, at import, so the browser finds
// every listener registered on the worker's first turn:
// - the debugger janitor (Task 4.4): `background/janitor.ts`;
// - opening the sidebar and starting the picker (Task 4.5): `background/sidebar.ts`.
//
// The janitor is installed behind `__HAS_DEBUGGER__` and `HAS_DEBUGGER`: the build defines the
// constant true, and under vitest nothing defines it, so `HAS_DEBUGGER` (mocked per test) decides.
import { installDebuggerJanitor } from "./background/janitor.js";
import { type SidebarApi, installSidebarActions } from "./background/sidebar.js";
import { HAS_DEBUGGER, api } from "./platform.js";

// `SidebarApi` is a structural slice of `chrome`; the cast narrows it to what is used.
installSidebarActions(api as unknown as SidebarApi);

if ((typeof __HAS_DEBUGGER__ === "undefined" || __HAS_DEBUGGER__) && HAS_DEBUGGER) {
  installDebuggerJanitor(api);
}
