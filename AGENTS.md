# AGENTS.md — agent context for `crystal-growth-canvas`

## Stack and entry points
- Framework: Svelte 4 + Vite 5 + Tailwind CSS + `@monos/ui` (`gruvbox` theme).
- Entry points: `src/main.js`, `src/App.svelte`, `src/lib/dla.js`, `src/lib/audio.js`.

## Guardrails
- **Keep `base: './'` in `vite.config.js`.** Required for GitHub Pages subpath hosting under `/crystal-growth-canvas/`.
- **Zero audio asset files.** All seed clicks and freeze chimes must be synthesized via `OscillatorNode` and `GainNode` in `src/lib/audio.js`.

## Verification
```bash
npm run check
npm run build
node tests/dla.test.mjs
uv run python /Users/justcomex/Documents/pet/golden-repo/scripts/housecheck.py --strict .
```
