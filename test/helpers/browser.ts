import { vi } from "vitest"

/**
 * jsdom has no matchMedia. This installs a controllable one: `set(query, true)`
 * flips a media query and notifies its listeners, like the OS changing a setting.
 */
export function installMatchMedia(initial: Record<string, boolean> = {}) {
  const state = new Map<string, boolean>(Object.entries(initial))
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>()

  const matchMedia = vi.fn((query: string): MediaQueryList => {
    const set = listeners.get(query) ?? new Set()
    listeners.set(query, set)
    return {
      get matches() {
        return state.get(query) ?? false
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => set.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => set.delete(listener),
      addListener: (listener: (event: MediaQueryListEvent) => void) => set.add(listener),
      removeListener: (listener: (event: MediaQueryListEvent) => void) => set.delete(listener),
      dispatchEvent: () => true,
    } as unknown as MediaQueryList
  })

  vi.stubGlobal("matchMedia", matchMedia)
  Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: matchMedia })

  return {
    set(query: string, matches: boolean) {
      state.set(query, matches)
      for (const listener of listeners.get(query) ?? []) {
        listener({ matches, media: query } as MediaQueryListEvent)
      }
    },
    listenerCount: (query: string) => listeners.get(query)?.size ?? 0,
  }
}

type ObserverRecord = {
  callback: IntersectionObserverCallback
  observed: Element[]
  options?: IntersectionObserverInit
  disconnected: boolean
}

/**
 * jsdom has no IntersectionObserver. This records every observer so a test can
 * report elements entering or leaving the viewport.
 */
export function installIntersectionObserver() {
  const observers: ObserverRecord[] = []

  class FakeIntersectionObserver {
    private record: ObserverRecord
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = { callback, observed: [], options, disconnected: false }
      observers.push(this.record)
    }
    observe(element: Element) {
      this.record.observed.push(element)
    }
    unobserve(element: Element) {
      this.record.observed = this.record.observed.filter((item) => item !== element)
    }
    disconnect() {
      this.record.disconnected = true
      this.record.observed = []
    }
    takeRecords() {
      return []
    }
  }

  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)

  return {
    observers,
    /** Reports the given element ids as entering (true) or leaving (false) the observed band. */
    report(changes: Record<string, boolean>) {
      const live = observers.filter((observer) => !observer.disconnected)
      const current = live[live.length - 1]
      if (!current) throw new Error("no live IntersectionObserver")
      const entries = Object.entries(changes).map(([id, isIntersecting]) => ({
        target: document.getElementById(id)!,
        isIntersecting,
        intersectionRatio: isIntersecting ? 0.5 : 0,
      })) as unknown as IntersectionObserverEntry[]
      current.callback(entries, current as unknown as IntersectionObserver)
    },
  }
}
