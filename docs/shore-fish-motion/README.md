# Shore fishing: tension, surface breach and landing

This optional presentation upgrade does not alter fishing simulation, RNG, inventory, currency or the save schema. The mouth stays attached to the hook. The trunk and tail move as a wave rather than the entire fish pivoting like a rigid cutout. A hard pull can bring the fish to the surface, and foam from airborne droplets returns to the water. When the catch is lifted, the fish hangs and flexes under the line. Reduced motion holds the scene still.

[Surface breach at a deterministic scene time](surface-540.jpg) · [Lifted catch](landed-540.jpg)

Use `node scripts/shore-fish-motion.cjs` for a fixed-time Chromium motion check and `node scripts/shore-fishing-smoke.cjs` for landing through the real game UI, fallback canvas, misses and existing-save behavior. Captures are from a desktop browser test, not physical phone hardware.
