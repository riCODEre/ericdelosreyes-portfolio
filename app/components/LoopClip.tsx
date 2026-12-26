'use client'
import { useEffect, useRef } from "react"
import { usePrefersReducedMotion } from "./hooks"

/**
 * Short looping clip (was a multi-MB GIF). Plays muted while on screen when
 * motion is allowed; with reduced motion it stays on its still poster frame.
 * Files: /images/<name>.mp4 and /images/<name>-still.jpg.
 */
export default function LoopClip({ name, className }: { name: string; className: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (reducedMotion) {
      video.pause()
      return
    }
    // Only play while on screen, to spare battery and bandwidth.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {})
      else video.pause()
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [reducedMotion])

  return (
    <video
      ref={ref}
      className={className}
      poster={`/images/${name}-still.jpg`}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src={`/images/${name}.mp4`} type="video/mp4" />
    </video>
  )
}
