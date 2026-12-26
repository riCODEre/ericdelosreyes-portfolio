'use client'
import { useCallback, useSyncExternalStore } from "react"

/**
 * One query-string value (?section=projects, ?q=…) as React state. Writing it
 * replaces the URL without a navigation or a history entry, so a refresh or a
 * shared link reopens the same view. The server has no URL, so it reads "".
 */

const URL_CHANGE_EVENT = "fixer:urlchange"

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener)
  window.addEventListener(URL_CHANGE_EVENT, listener)
  return () => {
    window.removeEventListener("popstate", listener)
    window.removeEventListener(URL_CHANGE_EVENT, listener)
  }
}

/** Sets several params at once; an empty value removes the param. */
export function setUrlParams(values: Record<string, string>) {
  const url = new URL(window.location.href)
  for (const [name, value] of Object.entries(values)) {
    if (value) url.searchParams.set(name, value)
    else url.searchParams.delete(name)
  }
  window.history.replaceState(window.history.state, "", url)
  window.dispatchEvent(new Event(URL_CHANGE_EVENT))
}

export function useUrlParam(name: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name) ?? "",
    () => "",
  )
  const setValue = useCallback((next: string) => setUrlParams({ [name]: next }), [name])
  return [value, setValue]
}
