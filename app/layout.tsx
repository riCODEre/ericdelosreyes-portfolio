import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { JsonLd, siteJsonLd } from "@/lib/json-ld"

// Shared shell only. Styles, theme and page metadata live in the two layouts
// below it, so the landing page and the admin never load each other's CSS:
//   app/(site)/layout.tsx  public landing page
//   app/fixer/layout.tsx   admin
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <JsonLd graph={siteJsonLd} />
        {children}
        <SpeedInsights />
        <Analytics/>
      </body>
    </html>
  );
}
