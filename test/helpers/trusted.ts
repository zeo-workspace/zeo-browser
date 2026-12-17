// Marks a test event as one the browser itself dispatched, i.e. the operator's input. In a real
// browser `isTrusted` is unforgeable: a page's own `dispatchEvent` always carries `false`.
// happy-dom leaves the property out entirely, so every event a suite dispatches without this
// helper stands for the page's own synthetic event (Zeo security audit §6.61, finding 10).
// Test support only.
export function trusted<E extends Event>(event: E): E {
  Object.defineProperty(event, "isTrusted", { value: true });
  return event;
}
