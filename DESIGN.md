---
name: crystal-growth-canvas
description: Interactive DLA ice crystal growth canvas paired with OscillatorNode WebAudio chimes on @monos/ui gruvbox theme.
colors:
  primary: "#83a598"
  neutral-bg: "#282828"
typography:
  body:
    fontFamily: "var(--ui-font-mono)"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "var(--ui-font-mono)"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  md: "var(--ui-radius)"
spacing:
  sm: "8px"
  md: "16px"
---

# Design System: crystal-growth-canvas

## Overview

**Creative North Star: "Frost Lattice Workbench"** — `@monos/ui` `gruvbox` dark/light tokens framing a high-contrast square DLA canvas with subtle `OscillatorNode` acoustic feedback.

## Layout & Navigation

- Left rail houses `Frost Controls` (symmetry, growth speed, stickiness, palette, pause/reseed) and `Lattice Stats`.
- Main pane displays the interactive square canvas (`660×660` scaled responsively) above the fold on mobile (`order-last` on `<aside>`).
