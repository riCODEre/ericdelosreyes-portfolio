import type { MetadataRoute } from "next"
import { PRIVATE_PATHS, siteUrl } from "@/lib/site"

/**
 * /robots.txt: the portfolio is fully crawlable; the /fixer admin is not.
 * /fixer also sends `X-Robots-Tag: noindex` (next.config.ts), because a
 * Disallow line alone does not stop a linked URL from being indexed.
 *
 * AI and LLM crawlers are named explicitly, as in viroFE (P0001), so the
 * portfolio can surface in ChatGPT, Claude, Perplexity and Gemini answers.
 * They get the same access as everyone, and the admin stays closed to them.
 */
const AI_USER_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
]

export default function robots(): MetadataRoute.Robots {
  const disallow = PRIVATE_PATHS.flatMap((path) => [path, `${path}/`])
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: AI_USER_AGENTS, allow: "/", disallow },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
