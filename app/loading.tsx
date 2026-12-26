
/**
 * Root loading state, shown while a route's server work is in flight (for
 * example the home page regenerating its content). The shape follows the
 * hero: header bar, greeting, subtitle, text lines and the two buttons.
 * A skeleton is a shape, never copy: blocks are aria-hidden and the single
 * role="status" line is the only thing assistive tech hears.
 */
function SkeletonBlock({ className }: { className: string }) {
  return <div className={`bg-line rounded-sm motion-safe:animate-pulse ${className}`} />
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <p role="status" className="sr-only">
        Loading
      </p>
      <div aria-hidden="true">
        <div className="h-16 border-b border-line px-5 lg:px-20 flex items-center">
          <SkeletonBlock className="h-5 w-48" />
        </div>
        <div className="px-5 lg:px-20 py-24 lg:py-32 max-w-3xl space-y-6">
          <SkeletonBlock className="h-14 lg:h-16 w-4/5" />
          <SkeletonBlock className="h-5 w-2/5" />
          <div className="space-y-3 pt-2">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-11/12" />
            <SkeletonBlock className="h-4 w-3/5" />
          </div>
          <div className="flex gap-4 pt-2">
            <SkeletonBlock className="h-12 w-44" />
            <SkeletonBlock className="h-12 w-44" />
          </div>
        </div>
      </div>
    </div>
  )
}
