import { NextResponse } from "next/server"

/**
 * Next's image optimizer (`/_next/image`) serves its own responses and does not
 * inherit the headers set in `next.config.ts` → `headers()`, so a security scan
 * flags optimized images as missing `X-Content-Type-Options`. Stamp that one
 * header here so optimizer output is never MIME-sniffed.
 *
 * Scoped strictly to the optimizer route via `config.matcher`: nothing else on
 * the site runs through this proxy (Proxy is the Next 16 name for Middleware).
 * Same pattern as viroFE (P0001).
 */
export function proxy() {
  const response = NextResponse.next()
  response.headers.set("X-Content-Type-Options", "nosniff")
  return response
}

export const config = {
  matcher: "/_next/image",
}
