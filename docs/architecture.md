# Architecture

`crystal-growth-canvas` is a zero-backend Svelte 4 + Tailwind CSS + `@monos/ui` application:

- **`src/lib/dla.js`**: `DlaLattice` manages a `220×220` `Int32Array` grid, bounding-radius walker spawning, 6-fold rotational symmetry, and batch diffusion steps.
- **`src/lib/audio.js`**: `CrystalSynth` synthesizes seed clicks and rate-limited pentatonic freeze chimes strictly using `AudioContext`, `OscillatorNode`, and `GainNode`.
- **`src/App.svelte`**: Renders the `660×660` canvas loop (`requestAnimationFrame`), pointer seeding, frost controls, and PNG snapshot download.
