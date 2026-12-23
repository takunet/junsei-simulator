# Development handover

Maintained by Muse from 2026-12-15, taking over from the Gemini Neon build.

## Build

```bash
node src/build.js
node scripts/verify.js
```

`src/build.js` continues to produce identical, complete, offline HTML twins
`index.html` / `junsei-simulator.html` for testing and standalone distribution.
The checked-in Pages files are the static Web distribution assembled from that
exact offline build. The regular Web URL and save keys do not change.

Generate the Web output into a separate, empty directory:
```sh
node src/build.js
node scripts/verify.js
node src/build_web.js --out /tmp/junsei-web-release
```
Copy the generated Web twins, service-worker.js, web-manifest.json and
assets/jun-web/ to the repository root for the integration PR. Do not commit
the large offline twins into the Web paths; the Quality Gate uploads the
verified standalone junsei-simulator.html artifact separately. Remove obsolete
generated assets only according to the regenerated manifest. No change to
existing GitHub Pages branch/source settings is needed.

The 100-story artwork and dedicated speech are canonical source asset catalogs
under the existing art/audio directories (one per media category). The build
verifies the byte length, SHA-256, exact Base64 and media signatures of each
entry before use. Original media remain exportable without data loss.

The generated Web data modules are named by content SHA and loaded as ordinary
same-origin scripts with SRI. The build reassembles the offline bytes from the
written Web resources and verifies equality. The Quality Gate also compares
every generated Web file and the offline SHA-256/Git blob against the committed
manifest, then tests the actual Web entry including save migration and offline
revisit. The first visit requires connectivity; the standalone artifact works
without the network from the first open. No tracking or service outside this
site is introduced. If a versioned asset cannot load, the Web entry displays
an accessible retry prompt without starting the game or overwriting its save.

Rollback: restore the approved older Git tree (large unchanged blobs can be
referenced by their existing Git SHA), and keep a short retirement worker at
the same service-worker.js URL until clients update. It deletes only cache
names beginning with `junsei-web:<scope path>:` and unregisters itself; other
apps and localStorage are not touched. Verify online legacy startup and the
scope's cache retirement before removing that worker in a separate change.

## Source map

- `src/pachinko_base.html` — pachinko/slot cabinet, debt/finance drawer, endings
- `src/rpg_hub.js` — title, town hub, life events, finance hub, diary/endings
- `src/game_gambling.js` — horse/boat racing, casino, slot floor
- `src/game_life.js` — part-time jobs and Dopa Royale
- `src/engine_3d.js` — 3D town/title rendering
- `src/rpg_styles.css` — RPG/title/subview layout

## Rules that must stay consistent

- One time slot is about 4 hours: 09:00 / 13:00 / 17:00 / 21:00 / 01:00.
- Rent (¥28,000) is charged on the morning of DAY 8, 15, 22, ...;
  days-to-rent is `7 - ((day - 1) % 7)` everywhere.
- Salary (half month) lands on the morning of DAY 16, 31, 46.
- Collector visits happen on DAY 10, 20, 30, 40, 50 mornings.
- There are 12 endings total (5 base + 7 extra). Do not reuse END numbers.
- Bankruptcy clears every debt field, including `junDebt`.
- Money-moving buttons that are hard to undo (repayment, dropout) use a
  two-tap in-game confirmation showing the resulting balance.

## Roadmap

1. Layout: keep primary CTAs reachable on short/wide screens; verify on a
   real phone viewport, not only desktop.
2. Show time/HP/money cost on every action button (life actions done;
   gambling/job screens still to audit).
3. Balance pass: part-time pay vs score, casino time cost, training decay,
   pachinko rotation rate display vs measured rate.
4. Race UX: camera follow, skip/4x, persistent result panel.
5. Accessibility: contrast, low-HP/addiction warnings, reduced flashing.

## Direction (owner, 2026-12-15)

Keep improving graphics, UI, and game content toward a more comfortable
play experience. Prefer small verified batches over one giant rewrite:
layout/reachability first, then pacing/balance, then visual polish and
new content.

## Balance notes (2026-12-15)

- Weekly rent ¥38,000 -> ¥28,000 and main-debt weekly interest
  1.2% -> 0.6%: the old pair ate a student salary before any repayment.
- Part-time pay is score-driven (C-rank night shift no longer pays ~¥9.8k).
- Repayment milestones at ¥750k/¥500k/¥250k/¥100k remaining grant
  sanity/commu once each; the hamburger menu shows a recommended next
  action based on HP, rent/collector deadlines, credits and stats.

## Takeover batches (2026-12-15)

1. Layout/costs/confirmations/rent-clock-bankruptcy-ED fixes.
2. Race speed 2x default + 8x, sticky CTAs, score-driven part-time pay,
   mirror-training decay, casino time-cost notice.
3. Rent/interest easing, repayment milestones, next-action hint, events.
4. 3D shadows, sun/moon/stars, colour grade, label clamping, smooth camera.
5. Toast queue, 44px touch targets, disabled-state clarity, iOS zoom guard.
6. Petals/fireflies, neon pulse, vignette, logo shine, card depth.
7. Browser-back closes subviews, empty-yaji feedback, save sanitising,
   reduced-motion flash default, pinch-zoom allowed, diary escaping,
   `scripts/verify.js` post-build checks.

## AAA direction & multi-file plan (owner, 2026-12-15)

GitHub Pages can serve many files, so quality can rise via split JS/CSS,
image/audio assets, and lazy loading. Keep the single-file build as the
offline fallback while migrating: source is already modular under `src/`;
next steps are (1) external asset folder for BGM/SE/art, (2) per-scene
lazy modules, (3) a design system pass to shed the "AI game" look
(typography, spacing, iconography, motion), (4) richer 3D town/race
scenes, (5) dedicated SE/BGM per scene. Target: AAA feel within a
browser game budget — polish, feedback, and consistency over raw size.

Pachinko board (2026-12-15): slimmer right lane, motorised tulip pockets
(+3), oscillating guide flap, third pinwheel, cabinet framing, and the
handle lock now survives an empty tray and resumes after a ball loan.
Halows (2026-12-15): 35s shifts, FEVER at 8 combo (score x2), wider
scan window, canvas tap for every mode, hi-dpi canvas, pay breakdown
(base ¥5,200 + score/combo/rank, night x1.35, floor ¥4,500), dedicated
scan/seal/register SE over the existing supermarket BGM.
