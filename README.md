# Release Readiness Command Center

A SaaS-style workspace that helps a software team answer one question before they ship: are we ready to release, what is risky, and what still needs attention?

![Live demo](https://img.shields.io/badge/live%20demo-pending%20deployment-9aa3b8?style=flat-square)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-7c83ff?style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-34d399?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-15-eef1f7?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5-38bdf8?style=flat-square)

> Live demo link is pending deployment. The app runs locally from a fresh clone in two commands, and can be deployed to Vercel in one click. See [Deploy on Vercel](#deploy-on-vercel).

![Dashboard](docs/assets/dashboard.png)

## What it does

Release Readiness Command Center brings the messy parts of shipping software into one calm view. A QA lead, engineering manager, or release owner can see a live readiness score, understand exactly why it is what it is, and get a clear ship or no-ship recommendation backed by the underlying data.

It is a working product with a real data model, a deterministic risk engine, and an explainable recommendation, not a static mockup.

## The problem it solves

Most teams decide whether to ship from memory, a chat thread, and a spreadsheet that is already out of date. The signals that matter (open blockers, failing critical tests, untested high-risk areas, defect aging, schedule pressure) live in different tools and never add up to a single answer.

This product pulls those signals into one workspace and turns them into:

- A readiness score from 0 to 100 that you can defend line by line.
- A recommendation of Ready, Ready with risks, or Not ready, with the reason stated plainly.
- A prioritized list of what needs attention now and the concrete next QA actions.
- An executive-friendly summary you can print or save as a PDF for sign off.

## Key capabilities

- **Release dashboard** with the current candidate, readiness score, recommendation, and a "what needs attention now" panel.
- **Release candidates** you can create with scope, version, target date, features, and risk notes, all validated on input.
- **Risk assessment** built on a transparent, deterministic model that explains every point it subtracts.
- **Test management** with functional areas, priorities, regression flags, and pass / fail / blocked / not-run execution tracking.
- **Defect tracking** with severity, status, blocker flags, impacted area, and defect aging.
- **Risk Review Assistant** that produces prioritized findings and recommended next actions from the release data. It is rule-based and clearly labelled as such.
- **Release summary** that is printable and decision ready, including a recorded ship or no-ship decision.
- **Trends** comparing the current release to the previous one.
- **Seeded demo workspace** so anyone can explore a populated, coherent example immediately.

## Screenshots

| Release workspace | Risk Review Assistant |
| --- | --- |
| ![Release workspace](docs/assets/release-workspace.png) | ![Risk review](docs/assets/risk-review.png) |

| Test execution | Readiness summary |
| --- | --- |
| ![Test execution](docs/assets/test-execution.png) | ![Release summary](docs/assets/release-summary.png) |

All screenshots are generated from the running application against the seeded demo data.

## Product walkthrough

1. **Open the dashboard.** It focuses on the soonest active release. You see the readiness score, the recommendation, the top findings, key metrics, and how this release trends against the last one.
2. **Open a release workspace.** Tabs cover Overview, Risk, Tests, Defects, and Summary.
3. **Review risk.** The Risk Review Assistant lists prioritized findings with evidence and recommendations. A breakdown shows exactly how the score was calculated, and you can apply a documented manual adjustment.
4. **Manage tests.** Record execution results inline and watch coverage by functional area update, including which high-risk areas are under-covered.
5. **Track defects.** Log defects with severity and blocker status, and see open risk and defect aging.
6. **Generate the summary.** A clean, printable document captures scope, metrics, top risks, open blockers, required next actions, and the recorded decision.

## How readiness is calculated

The readiness model is deterministic and explainable. There is no machine learning and no hidden state. The same release always produces the same score and recommendation.

The score starts at 100 and documented penalties are subtracted:

| Signal | Effect |
| --- | --- |
| Open blocker defect | -26 each |
| Open critical defect | -13 each |
| Open major / minor / trivial defect | -6 / -2 / -0.5 each |
| Failing test (P0 / P1 / other) | -9 / -5 / -3 each |
| Regression failure | additional -3 each |
| Blocked test | -2.5 each |
| Critical-path tests not executed (P0 / P1) | -6 / -3 each |
| General execution gap | up to -14, scaled by unrun tests |
| Under-covered high-risk area | -7 each |
| Unmitigated risk factor (high / medium / low) | -5 / -2.5 / -1 each |
| Schedule pressure with open work | up to -6 |
| Manual adjustment | -25 to +25, with a documented rationale |

On top of the score, hard gates cap the recommendation regardless of the number:

- Any open blocker caps the recommendation at **Not ready**.
- Any open critical defect, any failing or unexecuted P0 test, or execution below 80 percent caps it at **Ready with risks**.

The final recommendation is the stricter of the score band and the gate ceiling, so a high score can never override a real blocker. The weights live in `src/lib/risk/engine.ts` and are covered by unit tests.

## Tech stack

- **Next.js 15** with the App Router and React 19, TypeScript throughout.
- **Tailwind CSS** for a dark, accessible design system with custom semantic tokens.
- **Drizzle ORM** over **SQLite** (`better-sqlite3`) for a zero-config local database.
- **Zod** for input validation shared across forms, server actions, and tests.
- **Server actions** for mutations with progressive enhancement.
- **Recharts-ready** chart primitives and **Lucide** icons.
- **Vitest** for unit and integration tests, **Playwright** for end to end tests.
- **GitHub Actions** for continuous integration.

## Architecture

```mermaid
flowchart TB
  subgraph client["Browser"]
    UI["Next.js App Router UI<br/>(server and client components)"]
  end

  subgraph server["Next.js server runtime"]
    ACT["Server actions"]
    VAL["Zod validation"]
    MUT["Mutations"]
    QRY["Query layer"]
    ENG["Readiness engine<br/>(pure, deterministic)"]
    AST["Risk Review Assistant<br/>(rule-based)"]
  end

  DB[("SQLite via Drizzle ORM<br/>file (local) or in-memory (demo)")]

  UI -- "form submissions" --> ACT
  ACT --> VAL --> MUT --> DB
  UI -- "server-rendered data" --> QRY --> DB
  QRY --> ENG
  ENG --> AST
  QRY --> AST
  ENG -- "score and recommendation" --> UI
  AST -- "findings and next actions" --> UI
```

The readiness engine and the assistant are pure functions that operate on a plain snapshot, with no database dependency. That keeps the core logic deterministic and fully unit testable, and it is why the same release always scores the same.

## Local setup

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/AjayAstro/release-readiness-command-center.git
cd release-readiness-command-center
npm install
npm run setup   # creates the local SQLite database and loads the demo data
npm run dev     # start the app at http://localhost:3000
```

That is it. Open http://localhost:3000 and you land on a populated dashboard.

If you skip `npm run setup`, the app still runs and falls back to an in-memory demo database that is seeded automatically. The setup step is only needed if you want changes to persist locally.

### Seed and demo data

- `npm run db:seed` loads the seeded demo workspace.
- `npm run db:reset` rebuilds the schema and reseeds from scratch.
- You can also reset the demo from the in-app Settings page.

The demo tells a coherent story across three releases:

- **Spring Reliability 2.3.0** shipped cleanly and acts as the trend baseline.
- **Checkout Revamp 2.4.0** is the current candidate and lands on Ready with risks.
- **Payments Platform 2.5.0** is upcoming and is clearly Not ready, with an open double-charge blocker and unverified critical paths.

## Test commands

```bash
npm run test        # unit and integration tests (Vitest)
npm run test:smoke  # fast smoke test for the readiness engine
npm run test:e2e    # end to end tests (Playwright)
npm run lint        # ESLint
npm run typecheck   # TypeScript, no emit
npm run build       # production build
```

The suite covers the readiness and risk logic, input validation, database mutations, and the core user flows end to end:

- Unit tests for the readiness engine, gates, metrics, and the Risk Review Assistant.
- Unit tests for Zod validation and formatting utilities.
- Integration tests for release creation and defect and test status updates against a real in-memory database, including readiness changing when a blocker is resolved.
- End to end tests for viewing the demo dashboard, creating a release, adding a defect, updating test execution, seeing the recommendation change, and generating the summary.

Before running Playwright locally, install the browser once with `npm run test:e2e:install`.

## CI/CD

GitHub Actions runs on every push and pull request to `main` in two jobs:

- **Quality**: install, lint, typecheck, unit and integration tests, and a production build.
- **End to end**: install, install Chromium, build, prepare the demo database, and run Playwright. Reports and traces are uploaded as artifacts when a run fails.

The workflow lives in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Dependency caching is enabled and superseded runs are cancelled to keep things fast.

## Deploy on Vercel

The app is ready to deploy to Vercel by importing this repository and clicking Deploy. No environment variables and no external services are required.

1. Push this repository to your GitHub account.
2. In Vercel, choose **Add New Project** and import the repository.
3. Keep the defaults and click **Deploy**.

When `DATABASE_URL` is not set (the default on Vercel), the app uses an in-memory SQLite database that is migrated and seeded on startup. The deployed demo is fully browsable. Because the database is in memory, changes are not persisted across restarts, which is exactly what a public, no-key portfolio demo wants. To run with a persistent local database instead, set `DATABASE_URL="file:./dev.db"` and run `npm run setup`.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/AjayAstro/release-readiness-command-center)

## Project structure

```
src/
  app/                     App Router pages (dashboard, releases, settings)
    releases/[id]/         Release workspace: overview, risk, tests, defects, summary
  components/
    ui/                    Design system primitives (card, badge, gauge, fields)
    layout/                App shell and navigation
    release/ test/ defect/ risk/   Feature components
  db/
    schema.ts              Drizzle schema
    client.ts              Database connection (file or in-memory)
    queries.ts             Data loading and snapshot building
    seed-core.ts           Seeded demo workspace
  lib/
    risk/                  Readiness engine and Risk Review Assistant (pure logic)
    validations.ts         Zod schemas
    mutations.ts           Database mutations
    actions.ts             Server actions
drizzle/                   Generated SQL migrations
e2e/                       Playwright tests
docs/assets/               Screenshots and social preview
```

## Responsible use and limitations

This is a portfolio project built to demonstrate product thinking, engineering, and QA practice. It uses seeded demo data and a local database.

- It does not have real customers, production deployments, or real client data.
- The Risk Review Assistant is rule-based. It does not use a language model and does not claim to.
- The readiness model is a sensible default that you would tune to a real team's standards. It is meant to be transparent and adjustable, not authoritative out of the box.
- It is not a compliance or certification tool.

## Roadmap

Realistic next steps if this grew into a real product:

- Multi-tenant workspaces and team roles.
- Integrations to import tests and defects from CI, Jira, and GitHub.
- Configurable readiness weights and gate thresholds per team.
- Historical readiness charts and release retrospectives.
- Notifications when a release crosses a readiness threshold or a blocker is filed.
- Optional language-model assistant as a clearly separated, opt-in layer over the deterministic engine.

## License

Released under the MIT License. See [LICENSE](LICENSE).
