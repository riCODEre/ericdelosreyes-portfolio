@AGENTS.md

# Claude FE rules (portfolio)

`AGENTS.md` is the primary guide. The notes below are a ground-truth snapshot
of this repo for Claude sessions; keep them in sync when the code drifts.

## Scope discipline (overrides everything below)

- Do exactly what is asked, nothing more. Fix the reported behaviour only.
- Don't change routes, copy, file structure or design beyond the request. If
  you think there is a better way, stop and ask.
- The owner is not an engineer: apply the recommended technical option and
  explain it with one concrete example, no jargon.

## Stack (check `package.json` before assuming APIs)

- Next.js **16.5** App Router (Proxy replaces Middleware: `proxy.ts`).
- React **19.2**. The landing page (`app/(site)/page.tsx`) is a client page and
  is the owner's own design: do not change its look. UI work happens in the
  admin (`app/fixer/`) only.
- TypeScript strict, alias `@/*` → `./*`.
- Tailwind **v4** via `@tailwindcss/postcss`; admin tokens in `app/fixer/globals.css`
  under `@theme inline`; the landing page has its own `app/(site)/globals.css`. There is no `tailwind.config.js`.
- ESLint 9 flat config (`eslint-config-next` core-web-vitals + typescript).
- axios (admin client), `lucide-react` icons, Vercel Analytics + Speed Insights,
  `@sentry/nextjs` (off unless a DSN is set; see `lib/sentry.ts`).
- Fonts: Space Grotesk (body) and JetBrains Mono (headings) via `next/font`.
- Tests: Vitest 4 + Testing Library (jsdom), Playwright for e2e.

## Env (`.env.example` is the template; rules in `lib/env.ts`)

- `NEXT_PUBLIC_BACKEND_URL` (required): API base incl. `/api/v1`, https in
  production builds. Inlined at build time, so a change needs a rebuild. It
  also feeds the CSP `connect-src` in `next.config.ts`.
- `NEXT_PUBLIC_SITE_URL` (optional): canonical origin; defaults to the live
  domain.
- `NEXT_DIST_DIR` (optional): build directory override for verification builds.
- `NEXT_PUBLIC_SENTRY_DSN` (optional): turns Sentry on (unset = completely
  off). Validated as a DSN URL when set; its ingest host joins the CSP
  `connect-src`.
- `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` (optional, build only,
  secret): source-map upload. Without the token nothing is uploaded.

## Commands

```bash
npm install
npm run dev            # http://localhost:3000 (the backend CORS allows this origin)
npm run lint
npm run typecheck
npm test               # Vitest, once
npm run test:watch
npm run test:cov       # coverage report in coverage/
npm run build
npm run test:e2e       # Playwright: mock API on :3199 + next dev on :3100
npm run verify         # all of the above, in order
```

First e2e run on a machine: `npx playwright install chromium`.

## What to keep stable

- Section ids and heading ids (`#about`, `#projects-title`…): the nav, the
  anchors and the e2e specs depend on them.
- The "a failed section hides itself" behaviour: a section with no data is
  left out entirely and the numbering closes the gap.
- The 401 flow: `/auth/me` 401 → `/fixer`; any later 401 → `/fixer?expired=1`.
- Writes are never retried (nothing is saved twice).
- The theme: `<html class="dark">`, set before paint from `localStorage.theme`,
  else the system preference.

## Quick checks before reporting

- Lint, typecheck, unit tests, build and e2e all pass.
- For UI work, look at the page at 1280px and at 820x1180, in both themes, and
  with reduced motion. Type checks passing is not the same as the feature
  working.
- Don't `open` a local page after a change; the owner refreshes their own tab.
