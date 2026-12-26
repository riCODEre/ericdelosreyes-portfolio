import LoopClip from "./LoopClip"
import { SECTION_SHELL, SectionHeading } from "./ui"

export default function AboutSection({ index, text }: { index: number; text: string }) {
  return (
    <section id="about" aria-labelledby="about-title" className={SECTION_SHELL}>
      <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div className="space-y-8">
          <SectionHeading id="about-title" index={index} title="About_Me" tone="accent-2" />
          <p className="text-lg lg:text-xl text-ink whitespace-pre-line leading-relaxed max-w-prose">{text}</p>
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
