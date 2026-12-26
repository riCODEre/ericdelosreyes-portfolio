import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { PERSON, siteUrl } from "@/lib/site"

/**
 * The share card for links to the site (Open Graph; twitter-image.tsx reuses
 * it). Rendered once at build time in the site's look: the dark surface, the
 * hero's "hi, Eric here" line with its cyan cursor, and the profile photo.
 *
 * Fonts and photo live in lib/og/ (JetBrains Mono is OFL-licensed, see
 * lib/og/JetBrainsMono-OFL.txt).
 */
export const alt = `${PERSON.name}, ${PERSON.jobTitle}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const SURFACE = "#080a0c"
const INK = "rgba(255, 255, 255, 0.88)"
const MUTED = "#9ca3af"
const ACCENT = "#22d3ee"
const LINE = "rgba(255, 255, 255, 0.12)"

export default async function OpengraphImage() {
  const dir = join(process.cwd(), "lib", "og")
  const [bold, regular, photo] = await Promise.all([
    readFile(join(dir, "JetBrainsMono-Bold.ttf")),
    readFile(join(dir, "JetBrainsMono-Regular.ttf")),
    readFile(join(dir, "profile.jpg")),
  ])
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`
  const host = new URL(siteUrl).host

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: SURFACE, fontFamily: "JetBrains Mono" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "72px 64px 64px 72px",
            borderRight: `1px solid ${LINE}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", fontSize: 64, fontWeight: 700, color: INK, letterSpacing: -1.5 }}>
            <span style={{ whiteSpace: "nowrap" }}>hi, Eric here</span>
            <div style={{ width: 16, height: 68, marginLeft: 12, background: ACCENT }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 700, color: INK }}>{PERSON.name}</div>
            <div style={{ marginTop: 12, fontSize: 32, fontWeight: 400, color: ACCENT }}>{PERSON.jobTitle}</div>
            <div style={{ marginTop: 48, fontSize: 24, fontWeight: 400, color: MUTED }}>{host}</div>
          </div>
        </div>
        <img src={photoSrc} width={520} height={630} alt="" style={{ objectFit: "cover" }} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "JetBrains Mono", data: bold, weight: 700, style: "normal" },
        { name: "JetBrains Mono", data: regular, weight: 400, style: "normal" },
      ],
    },
  )
}
