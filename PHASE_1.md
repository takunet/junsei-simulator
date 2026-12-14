# Phase 1 — Quality Foundation

This phase adds repeatable checks before gameplay and visual changes begin.

## Local checks

Requirements: Node.js 20 or newer for local builds; CI is pinned to Node.js 24.

```bash
node src/build.js
node scripts/verify.js
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node scripts/browser-smoke.cjs
```

The browser smoke test serves the generated page locally and checks the title
screen, key controls, and 3D canvases. It also tests v5 autosave, three-slot
save persistence across reloads, slot restore/delete, local diagnostics,
backup recovery after primary corruption, v4 migration, and protection of
future save schemas from being overwritten. Uncaught page errors fail the test.

## CI

`.github/workflows/quality.yml` runs the build, existing verification script,
and Chromium smoke test for pushes to `main` / `phase-1/**`, pull requests
targeting `main`, and manual dispatches.

## Scope and known limits

- The build remains the existing single-file/offline build.
- This does not yet test a complete playthrough, mobile touch flows, WebGL
  visual output, or performance budgets.
- Browser smoke coverage exercises startup and core save-integrity paths; it
  is not a substitute for a full gameplay regression suite.
- Do not commit generated HTML unless the source change intentionally changes
  the game output.

## Save-system hardening

The save layer now uses schema version 5 while accepting the previous v4
save payload and the v7 storage key. It validates core fields and numeric
ranges, caps imported/stored payload size, sanitizes settings and hit-history
display fields, and writes a last-known-good backup before replacing a
valid local/session/IndexedDB record. Corrupt primary records are skipped in
favor of the newest valid backup or legacy copy.

A save from a newer, unsupported schema is protected from automatic
overwrite. A recovered or legacy save is normalized and migrated into the
current primary key on load.

The Chromium smoke test additionally covers:
- creation of a v5 save;
- recovery when the primary localStorage record is corrupted; and
- migration of a v4 record stored under the legacy key.

The first browser regression attempt exposed two test/recovery sequencing
issues. Both were corrected. The Chromium run on 2026-12-15 passed the
startup, v5 persistence, backup recovery, and v4 migration checks; later runs
also passed manual slot/diagnostics coverage and the expanded reload/future
schema protection checks.

## Manual saves and local diagnostics

The save-management panel now has three independent manual snapshot slots.
Saving into an occupied slot, restoring, or deleting requires a second tap to
reduce accidental changes. Restoring a slot normalizes the snapshot through
the same schema validator and then refreshes the runtime machine and HUD.

A local diagnostics panel records uncaught JavaScript errors and unhandled
Promise rejections, keeps the latest 20 entries, and supports copying or
clearing them. Diagnostic entries stay in the browser's local storage; no
telemetry is sent to a server.

The browser smoke test exercises slot save/restore/delete and verifies that
the global error listener records a local diagnostic. It also continues to
test autosave creation, backup recovery, and v4-to-v5 migration.

## CI runtime

GitHub Actions now uses the current Node 24-compatible major releases of
checkout and setup-node. npm's automatic package-manager cache is disabled
because this repository intentionally has no package manifest or lockfile.
