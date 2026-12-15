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
