'use client'
import { useCallback, useEffect, useRef, useState } from "react"
import { heroApi } from "@/lib/api/admin"
import { describeApiError, isNotFound } from "@/lib/api/errors"
import type { Hero } from "@/lib/types/content"

/**
 * Loads the single hero row for the Hero and About editors.
 * `hero` stays undefined when the API answers 404 (no row yet). Any other
 * failure sets `loadError`, which blocks saving: a create would hit the API's
 * 409, and an update would overwrite fields that were never loaded.
 * `onLoad` receives the row (or undefined) so the editor can fill its form.
 */
export function useHeroRecord(fallbackError: string, onLoad: (hero: Hero | undefined) => void) {
  const [hero, setHero] = useState<Hero>()
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string>("")
  const onLoadRef = useRef(onLoad)
  useEffect(() => {
    onLoadRef.current = onLoad
  })

  // State is only set when the request settles (never synchronously in the effect).
  const fetchHero = useCallback(
    () =>
      heroApi.get().then(
        (data) => {
          setHero(data)
          onLoadRef.current(data)
          setLoading(false)
        },
        (error: unknown) => {
          if (isNotFound(error)) {
            setHero(undefined)
            onLoadRef.current(undefined)
          } else {
            setLoadError(describeApiError(error, fallbackError))
          }
          setLoading(false)
        },
      ),
    [fallbackError],
  )

  // First load: the initial state is already "loading".
  useEffect(() => {
    void fetchHero()
  }, [fetchHero])

  const reload = useCallback(() => {
    setLoading(true)
    setLoadError("")
    void fetchHero()
  }, [fetchHero])

  return { hero, setHero, loading, loadError, reload }
}
