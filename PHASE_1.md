# Phase 1 — Quality Foundation

This phase adds repeatable checks before gameplay and visual changes begin.

## Local checks

Requirements: Node.js 20 or newer.

```bash
node src/build.js
node scripts/verify.js
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node scripts/browser-smoke.cjs
```

The browser smoke test serves the generated page locally and checks that the
title screen, new-game control, 3D canvases, and main-menu control are present.
It also fails on uncaught JavaScript errors during startup.

## CI

`.github/workflows/quality.yml` runs the build, existing verification script,
and Chromium smoke test for pushes to `main` / `phase-1/**`, pull requests
targeting `main`, and manual dispatches.

## Scope and known limits

- The build remains the existing single-file/offline build.
- This does not yet test a complete playthrough, save/load recovery, mobile
  touch flows, WebGL visual output, or performance budgets.
- Browser smoke coverage is intentionally a startup baseline; expand it only
  after stable selectors and deterministic game-state fixtures are available.
- Do not commit generated HTML unless the source change intentionally changes
  the game output.
