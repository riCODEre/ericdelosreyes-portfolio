import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { ThemeProvider } from "./context"
import { JsonLd, siteJsonLd } from "@/lib/json-ld"
import { PERSON, SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/site"

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

// The share image comes from app/opengraph-image.tsx and app/twitter-image.tsx;
// Next.js adds og:image / twitter:image for them, so none are listed here.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: PERSON.name, url: siteUrl }],
  creator: PERSON.name,
  publisher: PERSON.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    firstName: PERSON.givenName,
    lastName: PERSON.familyName,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: { telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#080a0c" },
  ],
  colorScheme: "dark light",
};

// Runs before first paint: saved theme, else the system preference (dark if unknown).
const themeInitScript = `(function(){var r=document.documentElement;try{var s=localStorage.getItem("theme");var m=s==="light"||s==="dark"?s:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");r.classList.toggle("dark",m==="dark");r.style.colorScheme=m;}catch(e){r.classList.add("dark");}})();`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <JsonLd graph={siteJsonLd} />
        <ThemeProvider>
          {children}
        </ThemeProvider>
        <SpeedInsights />
        <Analytics/>
      </body>
    </html>
  );
}
