import type { MetadataRoute } from "next"
import { absoluteUrl } from "@/lib/site"

/**
 * /sitemap.xml: every public URL. The site is one page; /fixer (the admin) is
 * left out and blocked in robots.ts.
 *
 * No `lastModified`: the content lives in the CMS and has no reliable date
 * here, and stamping the build time would tell crawlers the page changed on
 * every deploy. A missing lastmod is valid.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: absoluteUrl("/"),
      changeFrequency: "monthly",
      priority: 1,
    },
  ]
}
