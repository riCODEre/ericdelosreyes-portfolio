# ericdelosreyes.com

The portfolio site of Eric Delos Reyes, plus `/fixer`, the admin where its
content is edited. Live at https://ericdelosreyes.com (Vercel).

- **Frontend (this repo):** Next.js 16 App Router, React 19, TypeScript,
  Tailwind CSS v4.
- **Backend:** the portfolio API (FastAPI, `portBE`) at
  `https://api.ericdelosreyes.com/api/v1`. All content and the admin login live
  there; this repo stores nothing.

## Pages

| Route | What it is |
| --- | --- |
| `/` | The portfolio: hero, about, experience, projects, skills, certifications, recommendations and contact. Rendered on the server and refreshed every 5 minutes. A section whose data fails to load is left out; the rest of the page still shows. |
| `/fixer` | Admin login (private, not indexed). |
| `/fixer/dashboard` | Admin editor for every section. An expired login sends you back to `/fixer?expired=1`. |

## Run it locally

Requires Node.js 22 (20.19 or newer works; CI uses 22).

```bash
npm install
cp .env.example .env.local      # then edit if you use a local backend
npm run dev                     # http://localhost:3000
```

`.env.example` lists every variable with its rule. The one you need is
`NEXT_PUBLIC_BACKEND_URL` (the API base, ending in `/api/v1`). `npm run dev`
and `npm run build` stop with a clear message if it is missing or malformed.
On Vercel, set it under Project Settings > Environment Variables; it is read
at build time, so changing it needs a redeploy.

### Error monitoring (Sentry, optional)

Sentry is off until you set `NEXT_PUBLIC_SENTRY_DSN` (Sentry > Project
Settings > Client Keys). With it unset, nothing about Sentry runs: the browser
never contacts Sentry and the build never calls it. With it set, errors from
the browser and the server are reported, without cookies, login headers or
visitor IP addresses, and the security policy allows the DSN's Sentry host.
To see the original code lines in those reports, also set `SENTRY_AUTH_TOKEN`,
`SENTRY_ORG` and `SENTRY_PROJECT` for the build (keep the token secret); the
build then uploads source maps. All four are read at build time, so a change
needs a redeploy.

## Checks

| Command | What it runs |
| --- | --- |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest + Testing Library), once |
| `npm run test:watch` | Unit tests, re-run on save |
| `npm run test:cov` | Unit tests with a coverage report in `coverage/` |
| `npm run build` | Production build |
| `npm run test:e2e` | End-to-end smoke tests (Playwright) |
| `npm run test:e2e:ui` | The same, in Playwright's UI |
| `npm run verify` | Lint, typecheck, unit tests, build and e2e, in that order |

To check a production build while `npm run dev` is running, build into a
separate folder so the dev server is left alone:
`NEXT_DIST_DIR=.next-verify npm run build` (the folder is gitignored; delete it
afterwards).

The end-to-end tests never call the live API. Playwright starts a small mock
API (`e2e/mock-api/server.mjs`, sample data in `e2e/fixtures/content.json`)
and a dev server on port 3100 pointed at it. Before the first run on a new
machine, install the browser once: `npx playwright install chromium`.

GitHub Actions runs lint, typecheck, unit tests, build and the e2e suite on
every push and pull request (`.github/workflows/ci.yml`).

## Project layout

```
app/                 routes, page sections (app/components) and the admin (app/fixer)
lib/api/             backend URL, endpoints, the API clients and error messages
lib/types/           the API's data shapes
lib/env.ts           environment rules
lib/sentry.ts        shared Sentry settings and privacy scrubbing (off without a DSN)
test/                unit tests (mirror the source paths)
e2e/                 Playwright specs, mock API and fixtures
public/              images, icons and the résumé PDF
```

## More

- `AGENTS.md`: conventions and rules for anyone (or any agent) changing the code.
- `DESIGN.md`: the look: tokens, type, layout and design rules.
