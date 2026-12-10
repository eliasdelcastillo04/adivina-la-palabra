# Adivina la Palabra — deploy repo

This repository contains the **production build** of the game (hashed
bundles under `assets/`, dictionaries under `dict/`, fonts/icons, PWA
manifest and service worker), served by GitHub Pages from `main`.
Do not hand-edit hashed bundles; rebuild from the source project and
commit the fresh build output instead. CI/config changes (`.github/`,
`scripts/`, `tests/e2e/`, `playwright.config.ts`) are edited here directly.

## Commands

```bash
npm ci                 # install dev tooling (Playwright; browsers only in CI)
npm run check          # static integrity: JSON parse, JS syntax, asset refs
npm run test:e2e       # local smoke only (--workers=1, targeted specs)
```

Asset URLs in `index.html` are absolute under `/adivina-la-palabra/`
(the GitHub Pages project base) — the Playwright config serves the parent
directory so those paths resolve exactly as in production.

## Local execution limits (mandatory for every agent — protects the dev machine)

Local machines can be as small as a 16 GB M1. Heavy suites run in GitHub
Actions (`.github/workflows/ci.yml`), not locally:

- **Never run locally** unless the user explicitly asks: the full
  Playwright E2E suite. CI runs it on every push/PR to `main`.
- **Playwright locally:** always `--workers=1` (`npm run test:e2e`) and
  only the specs for the area you modified, e.g.
  `npx playwright test tests/e2e/smoke.spec.ts --workers=1`. Do not
  install Playwright browsers locally (`playwright install`) unless an
  E2E run was explicitly requested — CI installs Chromium on the runner.
- `npm run check` is lightweight (Node stdlib only) and is always fine
  to run locally; it is the same check CI runs.
- If this project grows a Vitest suite, cap it locally with
  `--maxWorkers=2`; if it grows mutation testing, add it as a CI-only
  job (PR / `workflow_dispatch`), never as a local default.
- This rule applies to **every project** using this template: copy it
  into each repo's `AGENTS.md` and mirror the same CI workflow there.
