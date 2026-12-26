<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Portfolio FE: agent guidelines

`ericdelosreyes-portfolio` is Eric Delos Reyes's personal site
(https://ericdelosreyes.com) plus its content admin at `/fixer`. Next.js 16 App
Router, React 19, TypeScript strict, Tailwind v4, axios. Deployed on Vercel.
The content comes from the portfolio backend (`portBE`, FastAPI) at
`NEXT_PUBLIC_BACKEND_URL` (`https://api.ericdelosreyes.com/api/v1`).

Checks before you report: `npm run lint` · `npm run typecheck` · `npm test` ·
`npm run build` · `npm run test:e2e`, all clean. Never commit, push or deploy
unless asked. Never read or print `.env` / `.env.local`.

## Scope discipline (highest priority)

- Do exactly what is asked. No new pages, routes, components or redesigns
  unless requested. If you see a better way, stop and ask first.
- A change that ripples (a token, a type, an endpoint) is made everywhere in the
  same change: every screen, test and doc that uses it.

## Product and boundaries

- Frontend only. No Route Handlers that write data, no server actions that
  write, no database here. All persistence lives in the backend.
- The admin authenticates **client-side**: the backend sets an httpOnly
  `access_token` cookie on `POST /auth/login`; every admin call sends it
  (`withCredentials`). No local session store.
- `/fixer` is private: `robots.ts` disallows it and `next.config.ts` adds
  `X-Robots-Tag: noindex` (paths in `lib/site.ts` `PRIVATE_PATHS`).

> **The landing page (`/`) is the owner's own design. Do not change its look.**
> It lives in `app/(site)/` (page, styles, daisyUI and Font Awesome from their
> CDNs, its own theme state) and is kept exactly as the owner built it. Only
> the admin (`app/fixer/`) is open to UI work. A bug fix on the landing page
> must not change what a visitor sees.

## Routes

| Route | What it is |
| --- | --- |
| `/` | The portfolio (`app/(site)/page.tsx`, the owner's design). A client page that loads its content from the API in the browser. Sections: hero, about, experience, skills, projects, certifications, recommendations, contact. |
| `/fixer` | Admin login. `?expired=1` shows "Your session expired". |
| `/fixer/dashboard` | Admin CMS: one editor per section. The layout checks `GET /auth/me`; a 401 sends the visitor to `/fixer`, any later 401 to `/fixer?expired=1`. |

Plus the metadata routes (`robots.ts`, `sitemap.ts`, `manifest.ts`) and
`global-error.tsx`. The admin has its own `error.tsx` and `loading.tsx`.

Layouts: `app/layout.tsx` is the shared shell only (fonts, JSON-LD,
analytics). `app/(site)/layout.tsx` carries the landing page's styles,
metadata and share image; `app/fixer/layout.tsx` carries the admin's styles
(`app/fixer/globals.css`) and theme. The two never load each other's CSS, and
links from the admin to `/` are plain `<a>` (full page load) for that reason.

## Where things live

- `lib/env.ts`: the environment contract. `next dev` / `next build` stop with
  one clear message when a variable is missing or malformed.
- Sentry (error monitoring, optional): `instrumentation.ts`,
  `instrumentation-client.ts`, `sentry.server.config.ts`,
  `sentry.edge.config.ts`; shared options and PII scrubbing in `lib/sentry.ts`.
  Completely off unless `NEXT_PUBLIC_SENTRY_DSN` is set: no SDK start, no
  browser request, no build plugin. With a DSN, `next.config.ts` wraps the
  config in `withSentryConfig` and adds the DSN's ingest host to the CSP
  `connect-src`; source maps upload only when `SENTRY_AUTH_TOKEN` (with
  `SENTRY_ORG`, `SENTRY_PROJECT`) is set. Reports never carry cookies, auth
  headers, query strings or IPs (`sendDefaultPii: false` plus `scrubEvent`).
- `lib/api/config.ts`: backend URL, every endpoint path (`ENDPOINTS`), timeouts
  and the retry rules. No component types an endpoint string.
- `lib/api/client.ts`: the browser axios client, used by the admin and the
  landing page (`app/(site)/services.tsx` re-exports it). 10s timeout per
  attempt (30s for writes); GET/HEAD/OPTIONS retried at most twice on a network
  error, timeout or 5xx (not 501); writes are never retried.
- `lib/api/admin.ts`: typed admin calls (`authApi`, `heroApi`, list resources).
- `lib/api/errors.ts`: `describeApiError` turns any failure into a message the
  owner can act on.
- `lib/types/content.ts`: the API's JSON shapes. Field names match the backend
  exactly; never rename them here.
- `app/(site)/`: the landing page. `app/fixer/`: the admin.

## Backend contract (`/api/v1`)

| Path | Public | Admin (cookie) |
| --- | --- | --- |
| `/hero/` | `GET` (404 when no row yet) | `POST /hero/`, `PUT /hero/{id}`, `PATCH /hero/{id}/about` |
| `/exp/`, `/skills/`, `/projects/`, `/certifications/`, `/recommendations/` | `GET` list | `POST /`, `PUT /{id}`, `DELETE /{id}` |
| `/auth/login` | | `POST {email, password}` → sets cookie; wrong credentials = 400 |
| `/auth/me` | | `GET` → 200 when signed in, 401 when not |
| `/auth/logout` | | `POST` → clears the cookie |

Collection paths keep their trailing slash. Errors carry a JSON `detail`
(a string, or a list of `{loc, msg}` for 422). The backend's CORS allows
`http://localhost:3000`, the live domain and this project's Vercel previews
(`https://ericdelosreyes-portfolio(-[a-z0-9-]+)?.vercel.app`), not every
`*.vercel.app` site.

## Design rules for the admin (see DESIGN.md)

These apply to `app/fixer/`. The landing page keeps the owner's design as is.

- Tokens only: colours and fonts from `app/fixer/globals.css` (`bg-surface`,
  `text-muted`, `text-accent`…). No hex codes or `gray-*` in components.
- No eyebrow or kicker labels above headings.
- No glows: no text-shadow or coloured box-shadow halos, no gradient washes.
- Confirmations (delete, discard unsaved changes) open in a modal, never inline.
- Field notes go behind an "i" button beside the label, never as text under the
  field.
- Mobile breakpoint: branch at Tailwind `lg:` (1024px), not `md:`. 820x1180
  (iPad portrait) counts as mobile.
- No scroll box inside the page; only the mobile menu may scroll on its own.
- Respect `prefers-reduced-motion`. Keep keyboard focus visible and labels real.
- Tailwind v4 custom properties: `duration-(--x)`, never `duration-[--x]`.

## Tests

- Unit: Vitest + Testing Library (`test/`, mirrors the source path). Add or
  adjust tests in the same change as the code.
- E2E: Playwright (`e2e/`). It never touches the live API: Playwright starts a
  mock API (`e2e/mock-api/server.mjs`, data in `e2e/fixtures/content.json`) and
  `next dev` on :3100 pointed at it. Admin browser calls are scripted per test
  with `routeAdminApi` (`e2e/helpers/mock-api.ts`). Projects: `desktop`
  and `mobile` (820x1180).
- Never `waitUntil: "networkidle"` (the dev server's HMR socket never idles).

## Working rules

- Never kill or restart someone's running dev server; HMR picks up changes.
- A verification build next to a running dev server:
  `NEXT_DIST_DIR=.next-verify npm run build` (gitignored; delete it after).
- `react-hooks/set-state-in-effect` rejects a synchronous `setState` in an
  effect body: set state in a callback or derive it.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
