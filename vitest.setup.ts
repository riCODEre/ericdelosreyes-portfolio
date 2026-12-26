// Adds jest-dom matchers (toBeInTheDocument, toBeDisabled, ...) to Vitest's expect.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

const isBrowserLike = typeof window !== "undefined";

// Node 25+ ships its own `localStorage` global, which is undefined unless Node
// is started with --localstorage-file, and it hides jsdom's. Give jsdom tests a
// working in-memory Storage so theme code can be tested on any Node version.
if (isBrowserLike && typeof window.localStorage?.clear !== "function") {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: memoryStorage });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: memoryStorage });
}

// Unmount rendered trees and reset browser state between tests.
afterEach(() => {
  if (!isBrowserLike) return;
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
});
