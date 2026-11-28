# Crystal Growth Canvas

Interactive HTML5 Canvas **Diffusion-Limited Aggregation (DLA)** ice crystal simulator paired with subtle **WebAudio `OscillatorNode`** clicks and chimes — zero MP3 files, zero backend.

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![CI](https://github.com/aa-blinov/crystal-growth-canvas/actions/workflows/ci.yml/badge.svg)](https://github.com/aa-blinov/crystal-growth-canvas/actions/workflows/ci.yml)

Live app: [aa-blinov.github.io/crystal-growth-canvas](https://aa-blinov.github.io/crystal-growth-canvas/)

## Quick start

```bash
git clone https://github.com/aa-blinov/crystal-growth-canvas.git
cd crystal-growth-canvas
npm install
npm run dev
```

## Features

- **DLA frost growth:** click or tap anywhere on the canvas to plant new ice seeds and watch branching dendrites grow in `6-Fold` snowflake symmetry or `Freeform` mode.
- **Pure `OscillatorNode` synthesis:** every seed click and crystal freeze chime is synthesized live via `AudioContext` + `OscillatorNode` + `GainNode` (pentatonic scale, rate-limited).
- **Live controls & PNG export:** tune growth speed (`Calm / Brisk / Blizzard`), stickiness (`Dense / Branch / Delicate`), palette (`Ice / Amber / Mono`), or export a PNG snapshot.

## Development

```bash
npm run dev              # start Vite dev server
npm run check            # run svelte-check
npm run build            # build static bundle to dist/
node tests/dla.test.mjs  # run DLA lattice tests
```

See [docs/architecture.md](docs/architecture.md) for module details.

## License

[MIT](LICENSE)
