# Phase 2 — UI Design System & UX

## First implementation batch

This batch establishes a reusable visual and interaction foundation before
redesigning individual game screens.

### Design principles

- Keep the existing dark, arcade-inspired Junsei identity, but reduce visual
  noise in navigation and utility UI.
- Use a restrained palette: ink/navy surfaces, warm gold for emphasis, cyan
  for secondary interactive feedback, and distinct success/danger states.
- Reserve strong glow and saturated animation for gameplay rewards, not
  ordinary navigation or every panel.
- Use consistent corner radii, borders, spacing, shadows and type hierarchy.
- Make primary touch actions at least 48px high and utility actions at least
  44px high.
- Keep visible keyboard focus and a reduced-motion path.
- Preserve the portrait-first experience while preventing horizontal overflow
  on narrow phones.

### Shared components covered

- Title screen buttons and feature chips
- Town HUD, stat chips and bottom navigation
- Facility cards and quick-warp drawer
- Subview headers and return controls
- Settings / save drawer panels, tabs, cards and action buttons
- Story and event modal surfaces

### Implementation

- `src/design_system.css` contains the shared design tokens and component
  refinements.
- `src/build.js` injects the stylesheet into the single-file offline build.
- `scripts/verify.js` checks that the design system is included in generated
  output.
- `scripts/browser-smoke.cjs` checks touch target sizes and 360px title-screen
  horizontal overflow in Chromium.

### Deliberately not included yet

This first pass does not redesign the individual pachinko cabinet, slot
machines, race canvases or every dynamically generated activity card. Those
surfaces need their own screen-by-screen UX and gameplay regression work.
Likewise, it does not yet introduce new settings values or pretend controls
for features that are not implemented.

### Next batches

1. Apply consistent spacing, type and card hierarchy to facility subviews.
2. Refine settings into grouped audio, display, controls and accessibility
   sections, wiring each value to actual runtime behavior.
3. Audit mobile layouts for long Japanese labels, short screens and keyboard
   focus/scroll behavior.
4. Add screenshot-based visual baselines after deterministic game fixtures
   exist.

## Settings screen pass

The existing functional settings are now grouped into three clear sections:
- Machine & Economy: machine specification, exchange rate, and pre-notice mode.
- Audio: SE, BGM, and hall ambience switches.
- Controls & Visuals: automatic right-shoot assistance and flash intensity.

The custom-audio library is presented as a separate sound-library panel. The
existing setting keys and event handlers are retained; no nonfunctional
graphics sliders, volume mixers, remapping controls, or other placeholder
options were added.

The grouped controls use a mobile-first stacked layout below 380px so long
Japanese labels and segmented controls do not compete for the same narrow row.
Browser tests open the actual settings panel, verify its three groups, change
and restore machine / auto-right settings, and check that the panel stays
within the 360px viewport.

## Facility workspace UX pass

This batch improves the shared shell used by town facilities and game activities
without rewriting their gameplay systems.

- The activity workspace now has a programmatic dialog name and a semantic
  level-one heading.
- Opening a workspace moves keyboard focus to its heading; Escape closes it
  when no event modal or text-entry control is active; closing restores focus
  to the opening control.
- New workspaces reset their content scroll position.
- Safe-area insets, compact headers, minimum-height return actions, nested
  grid sizing, canvas width constraints, and narrow-screen control wrapping
  are handled centrally.
- Four-column utility rows collapse to two columns on very narrow phones;
  game-center tabs and horse/boat racer rows receive targeted compact sizing.
- Browser smoke tests exercise the actual game-center and pachinko/slot-floor
  screens at 360px, in addition to dialog semantics and focus restoration.

This is a shared UX/accessibility and responsive-layout pass, not a redesign of
the individual game mechanics or a claim of complete visual QA on physical
devices.

## Pachislot cabinet UX pass

The first individual-game screen pass targets the S-series slot cabinet.

- On phones, the bill acceptor now appears before the cabinet so the cash-in
  step is visible before the player reaches the betting controls. On wide
  screens the original side-by-side cabinet / bill-acceptor layout remains.
- Stop, rapid-play, and bill-insertion controls keep at least 44px touch
  targets down to a 320px viewport.
- The compact cabinet status row and hardware controls are tuned for narrow
  widths, including 320px devices.
- Machine-data details expose their expanded state and support both Enter and
  Space. Reel art, the decorative LCD, stop controls, and the changing status
  line have clearer accessible semantics.
- Chromium tests open the real slot screen at 360px and 320px, assert the
  mobile cash-to-play reading order, control sizes, no horizontal overflow,
  and keyboard operation of the data panel.

The probability tables, payouts, reel-stop ordering, audio, and animated
cabinet loop are intentionally unchanged in this UX-only batch.

## Horse and boat race UX pass

This batch improves the pre-race selection and live-control surface for both
race facilities without changing race sampling, odds, payouts, race timing,
boat / horse movement, or finish settlement.

- Runner / lane choices are native buttons with pressed state, clear group
  names, keyboard activation, and focus restoration after the selection list
  rerenders.
- Ticket types and stake amounts expose selected state; the ticket / payout
  preview is announced when the selection changes.
- Voice, camera, and speed controls have explicit names; voice on/off state
  stays synchronized for assistive technology.
- The live race log is a polite status region, while high-frequency telemetry
  is not exposed as a live announcement stream.
- Mobile ticket controls use a three-column layout, improving the five-ticket
  boat-race menu; stakes also reflow to three columns on narrow screens.
- Touch targets for ticket choices, stake buttons, race start, race HUD, and
  spectator reactions are raised to at least 44px where applicable.
- Browser tests open real horse and boat facilities at 360px and 320px, verify
  all runners / lanes and ticket types remain available, check no horizontal
  overflow and minimum hit areas, and select runners with the keyboard.
- Tests do not start a race or spend in-game money.

This is a usability/accessibility pass; visual baselines, full race-result
regressions, and physical-device testing remain later tasks.

## Black Rose casino UX pass

This batch refines the three existing casino screens (3D Picture Poker, Blackjack,
and Baccarat) without changing deck generation, hand evaluation, betting rules,
payout multipliers, or settlement.

- Casino game navigation exposes the active game with `aria-pressed` state; Enter / Space activate tabs and keyboard focus stays on the selected tab after the screen rerenders.
- Blackjack and Baccarat hands are named groups; individual playing cards and
  hidden cards have accessible descriptions, with decorative card artwork
  hidden from assistive technology.
- Casino outcome messages use a polite status region. The 3D poker canvas has
  an accessible description, while its decorative face overlay is hidden from
  the accessibility tree because the interactive card-selection buttons are
  provided separately.
- Baccarat now has explicit PLAYER / BANKER hand panels and clearer bet-choice
  labels. Selected coin and wager rates are exposed programmatically. Blackjack
  and Baccarat both show the 1,000-yen default stake as an explicit preset, and
  mobile rate choices reflow to three columns.
- The casino tab row, hand panels, betting actions, poker controls, and result
  log have dedicated mobile sizing and focus-visible treatment.
- Chromium smoke tests open all three real game screens at 360px and 320px,
  check tab state (including keyboard activation), result-region semantics,
  hand labels, no horizontal overflow, and minimum touch targets.
- Tests do not deal a hand, start a round, or spend in-game money; the original
  save is compared/restored around the casino screen checks.

This remains a screen usability and accessibility pass. It does not add new
casino mechanics or claim visual approval on physical phones.
