'use client'
import { useEffect, useRef } from "react"
import { usePrefersReducedMotion } from "./hooks"
import { SECTION_SHELL, SectionHeading, SkeletonBlock } from "./ui"

/**
 * Short looping clip (was a multi-MB GIF). Plays muted when motion is allowed;
 * with reduced motion it stays on its still poster frame.
 */
function LoopClip({ name, className }: { name: string; className: string }) {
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

export default function AboutSection({ index, text, loading }: { index: number; text: string; loading: boolean }) {
  return (
    <section id="about" aria-labelledby="about-title" className={SECTION_SHELL}>
      <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div className="space-y-8">
          <SectionHeading id="about-title" index={index} title="About_Me" tone="accent-2" />
          {loading ? (
            <div className="space-y-4" aria-hidden="true">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-11/12" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-2/3" />
            </div>
          ) : (
            <p className="text-lg lg:text-xl text-ink whitespace-pre-line leading-relaxed max-w-prose">{text}</p>
          )}
        </div>

        {/* Personal clips: games, anime and cooking, as the text says. */}
        <div className="grid grid-cols-2 gap-4">
          <LoopClip name="lucyhack" className="col-span-2 w-full aspect-video object-cover rounded-2xl bg-raised" />
          <LoopClip name="ryze" className="w-full aspect-video object-cover rounded-2xl bg-raised" />
          <LoopClip name="soracooking" className="w-full aspect-video object-cover rounded-2xl bg-raised" />
        </div>
      </div>
    </section>
  )
}
