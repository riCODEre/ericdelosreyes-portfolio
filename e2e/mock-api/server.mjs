// Stand-in for the portfolio API during end-to-end tests, so a run never
// touches production. Playwright starts it (see playwright.config.ts) and the
// Next dev server is pointed at it with NEXT_PUBLIC_BACKEND_URL.
//
// Why a real server and not only page.route(): the home page fetches its
// content on the SERVER (lib/api/content.ts), where Playwright cannot see the
// requests. Browser-side admin calls also land here unless a test overrides
// them with page.route(), which is how the /fixer specs script auth.
//
// Control endpoints (used by e2e/helpers/mock-api.ts):
//   GET  /__mock/health                 readiness probe
//   POST /__mock/scenario {fail:{path:status}}  make content paths fail
//   POST /__mock/reset                  all content healthy again, log cleared
//   GET  /__mock/log                    every API request seen since reset
//
// Plain Node, no dependencies, so it runs on any Node the app supports.

import { createServer } from "node:http"
import { readFileSync } from "node:fs"

const PORT = Number(process.env.E2E_API_PORT ?? 3199)
const HOST = "127.0.0.1"
const PREFIX = "/api/v1"

const fixtures = JSON.parse(readFileSync(new URL("../fixtures/content.json", import.meta.url), "utf8"))

const CONTENT = {
  "/hero/": fixtures.hero,
  "/exp/": fixtures.exp,
  "/skills/": fixtures.skills,
  "/projects/": fixtures.projects,
  "/certifications/": fixtures.certifications,
  "/recommendations/": fixtures.recommendations,
}

let failures = {}
let log = []

function corsHeaders(req) {
  const origin = req.headers.origin
  return origin
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] ?? "Content-Type",
        Vary: "Origin",
      }
    : {}
}

function send(req, res, status, body) {
  const headers = { ...corsHeaders(req), "Cache-Control": "no-store" }
  if (body === undefined) {
    res.writeHead(status, headers)
    res.end()
    return
  }
  res.writeHead(status, { ...headers, "Content-Type": "application/json" })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ""
  for await (const chunk of req) raw += chunk
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${HOST}:${PORT}`)
  const method = (req.method ?? "GET").toUpperCase()

  if (method === "OPTIONS") return send(req, res, 204)

  // ---- control ----
  if (url.pathname === "/__mock/health") return send(req, res, 200, { ok: true })
  if (url.pathname === "/__mock/log") return send(req, res, 200, log)
  if (url.pathname === "/__mock/reset" && method === "POST") {
    failures = {}
    log = []
    return send(req, res, 200, { ok: true })
  }
  if (url.pathname === "/__mock/scenario" && method === "POST") {
    const body = await readJson(req)
    failures = body.fail ?? {}
    log = []
    return send(req, res, 200, { ok: true, failures })
  }

  // ---- API ----
  if (!url.pathname.startsWith(PREFIX)) return send(req, res, 404, { detail: "Not Found" })
  const path = url.pathname.slice(PREFIX.length) || "/"
  log.push({ method, path })

  if (path === "/auth/me") return send(req, res, 401, { detail: "Not authenticated" })
  if (path === "/auth/login") return send(req, res, 400, { detail: "Invalid credentials" })
  if (path === "/auth/logout") return send(req, res, 200, { message: "Logged out successfully" })

  const collection = Object.keys(CONTENT).find((key) => path === key || path.startsWith(key))
  if (!collection) return send(req, res, 404, { detail: "Not Found" })

  const failStatus = failures[collection]
  if (failStatus) return send(req, res, failStatus, { detail: `Mock failure for ${collection}` })

  if (method === "GET") {
    if (path === collection) return send(req, res, 200, CONTENT[collection])
    const id = Number(path.slice(collection.length))
    const row = Array.isArray(CONTENT[collection]) ? CONTENT[collection].find((item) => item.id === id) : null
    return row ? send(req, res, 200, row) : send(req, res, 404, { detail: "Not Found" })
  }
  if (method === "DELETE") return send(req, res, 204)
  // Writes echo the body back with an id, like the real API. Nothing is stored.
  const body = await readJson(req)
  return send(req, res, 200, { id: Date.now() % 100000, ...body })
})

server.listen(PORT, HOST, () => {
  console.log(`[mock-api] listening on http://${HOST}:${PORT}${PREFIX}`)
})

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
