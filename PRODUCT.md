# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Creative coders, holiday visitors, and interactive-art enthusiasts exploring diffusion-limited aggregation (DLA) frost patterns and procedural WebAudio.

## Product Purpose

Let users seed ice crystals on an HTML5 Canvas and watch branching DLA frost patterns grow in real time, accompanied by subtle `OscillatorNode` clicks and chimes without any external audio files.

## Positioning

Combines a fast `220×220` DLA lattice (supporting 6-fold rotational symmetry and freeform dendrites) with pure WebAudio pentatonic synthesis and a crisp `@monos/ui` (`gruvbox`) control panel.

## Operating Context

Static web application deployed on GitHub Pages (`https://aa-blinov.github.io/crystal-growth-canvas/`) and runnable locally with Vite (`npm run dev`).

## Capabilities and Constraints

- 100% client-side HTML5 Canvas + WebAudio `OscillatorNode` synthesis; zero MP3/WAV files and zero backend calls.
- Supports click/tap seeding, 6-fold symmetry vs freeform growth, adjustable speed/stickiness/palette, and PNG export.
- Persists theme preference (`dark`/`light`) in `localStorage`.

## Brand Commitments

- Generate all audio purely through `OscillatorNode` and `GainNode` with rate-limited chimes so feedback stays gentle.
- Keep the canvas interactive above the fold on both desktop and mobile screens.

## Evidence on Hand

- `svelte-check` passed with `0 errors and 0 warnings` and `vite build` succeeded cleanly.
- `tests/dla.test.mjs` verifies 6-fold crystal seeding, neighbor sticking, DLA growth, and lattice reset.

## Product Principles

- **Zero audio assets:** every click and chime is synthesized live in the browser.
- **Immediate play:** starts growing from a center seed on load and responds instantly to canvas clicks.

## Accessibility & Inclusion

- Works with mouse, touch (`pointerdown`), and keyboard controls (`Tab`, `Enter`, `Space`), with an instant `Audio / Muted` toggle.
- Uses `@monos/ui` `gruvbox` dark and light themes with `use:tooltip` explanations on DLA parameters.
