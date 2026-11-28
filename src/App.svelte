<script>
  import { onDestroy, onMount } from 'svelte';
  import { Button, SegmentedControl, Slider, Toaster, toast, tooltip } from '@monos/ui';
  import { Download, Moon, Pause, Play, RotateCcw, Snowflake, Sun, Volume2, VolumeX } from 'lucide-svelte';
  import { CrystalSynth } from './lib/audio.js';
  import { DlaLattice } from './lib/dla.js';
  import { ReiterSnowflake } from './lib/reiter.js';

  const MODE_KEY = 'crystal-growth-canvas:mode';
  const CANVAS_PX = 660;
  const DLA_SIZE = 220;
  const REITER_SIZE = 180;

  function loadInitialMode() {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'dark';
  }

  let mode = loadInitialMode();
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-mode', mode);
  }

  const lattice = new DlaLattice(DLA_SIZE);
  const reiter = new ReiterSnowflake(REITER_SIZE);
  const synth = new CrystalSynth();

  let canvasEl;
  let ctx;
  let rafId = null;

  let running = true;
  let muted = false;
  let symmetry = 'reiter'; // 'reiter' | 'hex' | 'freeform'
  let speed = 'brisk'; // 'calm' | 'brisk' | 'blizzard'
  let walkerRate = 24;
  let pdeStepsPerFrame = 3;
  let beta = 0.54; // Ambient vapor supersaturation for Reiter PDE
  let stickiness = '0.7'; // '1' | '0.7' | '0.35'
  let palette = 'ice'; // 'ice' | 'amber' | 'mono'

  let crystalCount = 0;
  let seedCount = 0;
  let generation = 0;

  function getActiveSize() {
    return symmetry === 'reiter' ? REITER_SIZE : DLA_SIZE;
  }

  function getCellPx() {
    return CANVAS_PX / getActiveSize();
  }

  const symmetryOptions = [
    { value: 'reiter', label: 'Physics PDE' },
    { value: 'hex', label: 'Hex DLA' },
    { value: 'freeform', label: 'Freeform' }
  ];

  const MODEL_NOTES = {
    reiter: {
      ref: 'Reiter (2005) Hexagonal PDE',
      body: 'Solves discrete 6-neighbor vapor diffusion (∇²u). Exposed tips collect more vapor than flat faces (Berg effect), forming real plates or dendrites based on β.'
    },
    hex: {
      ref: 'Hexagonal Ice Ih + DLA',
      body: 'Independent Brownian walkers diffuse along 60° hexagonal axes and freeze with tip-growth bias, creating asymmetric natural frost crystals.'
    },
    freeform: {
      ref: 'Witten–Sander (1981) DLA',
      body: 'Isotropic Diffusion-Limited Aggregation: random walkers stick on contact, producing fractal dendrites via screening without lattice anisotropy.'
    }
  };

  const speedOptions = [
    { value: 'calm', label: 'Calm' },
    { value: 'brisk', label: 'Brisk' },
    { value: 'blizzard', label: 'Blizzard' }
  ];

  const stickinessOptions = [
    { value: '1', label: 'Dense' },
    { value: '0.7', label: 'Branch' },
    { value: '0.35', label: 'Delicate' }
  ];

  const paletteOptions = [
    { value: 'ice', label: 'Ice' },
    { value: 'amber', label: 'Amber' },
    { value: 'mono', label: 'Mono' }
  ];

  const SPEED_WALKERS = { calm: 6, brisk: 16, blizzard: 40 };
  const SPEED_PDE = { calm: 1, brisk: 3, blizzard: 6 };

  function handleSpeedPreset() {
    walkerRate = SPEED_WALKERS[speed] || 16;
    pdeStepsPerFrame = SPEED_PDE[speed] || 3;
  }

  function getCellColor(gen) {
    const t = Math.min(1, gen / 650);
    if (palette === 'amber') {
      const l = mode === 'dark' ? 80 - t * 28 : 35 + t * 22;
      return `hsl(${38 - t * 14}, 90%, ${l}%)`;
    }
    if (palette === 'mono') {
      const l = mode === 'dark' ? 92 - t * 38 : 18 + t * 35;
      return `hsl(0, 0%, ${l}%)`;
    }
    const l = mode === 'dark' ? 88 - t * 30 : 32 + t * 22;
    return `hsl(${192 + t * 24}, 78%, ${l}%)`;
  }

  function clearCanvasBackground() {
    if (!ctx) return;
    ctx.fillStyle = mode === 'dark' ? '#1d2021' : '#f2e5bc';
    ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);
  }

  function cellDrawPos(x, y) {
    const size = getActiveSize();
    const pxSize = getCellPx();
    if (symmetry === 'hex' || symmetry === 'reiter') {
      const hexH = pxSize * 0.866;
      const yOffset = (size * (pxSize - hexH)) / 2;
      return {
        px: (x + ((y & 1) === 1 ? 0.5 : 0)) * pxSize,
        py: yOffset + y * hexH
      };
    }
    return { px: x * pxSize, py: y * pxSize };
  }

  function redrawAll() {
    if (!ctx) return;
    clearCanvasBackground();
    const size = getActiveSize();
    const drawSize = Math.ceil(getCellPx());
    const grid = symmetry === 'reiter' ? reiter.frozenGen : lattice.grid;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const gen = grid[y * size + x];
        if (gen !== 0) {
          const { px, py } = cellDrawPos(x, y);
          ctx.fillStyle = getCellColor(gen);
          ctx.fillRect(px, py, drawSize, drawSize);
        }
      }
    }
  }

  function drawCells(cells) {
    if (!ctx || cells.length === 0) return;
    const drawSize = Math.ceil(getCellPx());
    for (const c of cells) {
      const { px, py } = cellDrawPos(c.x, c.y);
      ctx.fillStyle = getCellColor(c.gen);
      ctx.fillRect(px, py, drawSize, drawSize);
    }
  }

  function syncStats() {
    const active = symmetry === 'reiter' ? reiter : lattice;
    crystalCount = active.crystalCount;
    seedCount = active.seeds.length;
    generation = active.generation;
  }

  function resetWithCenterSeed() {
    clearCanvasBackground();
    if (symmetry === 'reiter') {
      reiter.reset(beta);
      const seeded = reiter.seedAt(reiter.center, reiter.center);
      drawCells(seeded);
    } else {
      lattice.reset();
      const seeded = lattice.seedAt(lattice.center, lattice.center, symmetry);
      drawCells(seeded);
    }
    syncStats();
  }

  function handleCanvasPointer(e) {
    if (!canvasEl) return;
    const size = getActiveSize();
    const pxSize = getCellPx();
    const rect = canvasEl.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    let gx = Math.floor(nx * size);
    let gy = Math.floor(ny * size);
    if (symmetry === 'hex' || symmetry === 'reiter') {
      const hexH = pxSize * 0.866;
      const yOffset = (size * (pxSize - hexH)) / 2;
      gy = Math.floor((ny * CANVAS_PX - yOffset) / hexH);
      gx = Math.floor(nx * size - ((gy & 1) === 1 ? 0.5 : 0));
    }

    const added =
      symmetry === 'reiter'
        ? reiter.seedAt(gx, gy)
        : lattice.seedAt(gx, gy, symmetry);
    drawCells(added);
    syncStats();
    synth.playSeedClick();
  }

  function toggleAudio() {
    muted = !muted;
    synth.setMuted(muted);
    if (!muted) synth.playSeedClick();
  }

  function toggleMode() {
    mode = mode === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-mode', mode);
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    redrawAll();
  }

  function downloadPng() {
    if (!canvasEl) return;
    const a = document.createElement('a');
    a.href = canvasEl.toDataURL('image/png');
    a.download = `crystal-frost-${Date.now()}.png`;
    a.click();
    toast({ title: 'Frost snapshot downloaded', duration: 1600 });
  }

  function tick() {
    if (running) {
      let frozen = [];
      if (symmetry === 'reiter') {
        reiter.beta = beta;
        frozen = reiter.step(pdeStepsPerFrame);
      } else {
        frozen = lattice.stepBatch({
          walkers: walkerRate * 2,
          symmetry,
          stickiness: Number(stickiness) || 0.7
        });
      }
      if (frozen.length > 0) {
        drawCells(frozen);
        syncStats();
        synth.playFreezeChime(frozen[0].gen);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  onMount(() => {
    const unlock = () => synth.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    if (canvasEl) {
      ctx = canvasEl.getContext('2d');
      resetWithCenterSeed();
    }
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  });

  onDestroy(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });
</script>

<div class="flex min-h-screen flex-col bg-canvas font-mono text-ink">
  <header class="border-b border-line bg-canvas px-3 py-2.5 sm:px-5">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2">
        <Snowflake class="h-4 w-4 shrink-0 text-ink-soft" />
        <span class="text-sm font-semibold text-ink sm:text-base">crystal-growth-canvas</span>
        <span class="hidden text-xs text-ink-faint md:inline">│ DLA Frost + OscillatorNode Audio</span>
      </div>

      <div class="flex items-center gap-1.5">
        <Button variant={muted ? 'ghost' : 'secondary'} size="sm" on:click={toggleAudio} title="Toggle WebAudio chimes">
          {#if muted}
            <VolumeX class="h-3.5 w-3.5" />
          {:else}
            <Volume2 class="h-3.5 w-3.5" />
          {/if}
          <span class="hidden sm:inline">{muted ? 'Muted' : 'Audio'}</span>
        </Button>
        <Button variant="ghost" size="sm" on:click={downloadPng} title="Save PNG snapshot">
          <Download class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">PNG</span>
        </Button>
        <Button variant="secondary" size="sm" on:click={toggleMode} aria-label="Toggle color mode">
          {#if mode === 'light'}
            <Moon class="h-3.5 w-3.5" />
          {:else}
            <Sun class="h-3.5 w-3.5" />
          {/if}
        </Button>
      </div>
    </div>
  </header>

  <main class="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 px-3 py-4 sm:px-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
    <aside class="order-last space-y-4 lg:order-first">
      <section class="rounded-ui border border-line bg-surface p-3.5">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-ink">Frost Controls</h2>
          <span class="text-[11px] text-ink-faint">{running ? 'Growing' : 'Paused'}</span>
        </div>

        <div class="space-y-3">
          <div>
            <span
              use:tooltip={{ text: 'Physics PDE solves Reiter (2005) hexagonal vapor diffusion (∇²u); Hex DLA & Freeform simulate stochastic random walkers' }}
              class="mb-1 inline-block cursor-help text-[11px] uppercase tracking-wider text-ink-soft underline decoration-dotted decoration-ink-faint underline-offset-2"
            >Physics model</span>
            <SegmentedControl
              options={symmetryOptions}
              bind:value={symmetry}
              label="Physics model"
              size="sm"
              full
              on:change={resetWithCenterSeed}
            />
            {#if MODEL_NOTES[symmetry]}
              <div class="mt-2 border-l-2 border-ink-soft pl-2.5 text-[11px] leading-snug">
                <div class="font-semibold text-ink">{MODEL_NOTES[symmetry].ref}</div>
                <p class="mt-0.5 text-ink-soft">{MODEL_NOTES[symmetry].body}</p>
              </div>
            {/if}
          </div>

          <div class="space-y-2">
            <span
              use:tooltip={{ text: symmetry === 'reiter' ? 'PDE vapor diffusion steps per frame' : 'Diffusing random walkers simulated per frame' }}
              class="inline-block cursor-help text-[11px] uppercase tracking-wider text-ink-soft underline decoration-dotted decoration-ink-faint underline-offset-2"
            >Growth speed</span>
            <SegmentedControl
              options={speedOptions}
              bind:value={speed}
              label="Growth speed"
              size="sm"
              full
              on:change={handleSpeedPreset}
            />
            {#if symmetry === 'reiter'}
              <Slider
                aria-label="PDE steps per frame"
                min={1}
                max={8}
                step={1}
                bind:value={pdeStepsPerFrame}
                format={(v) => `${v} steps/f`}
              />
            {:else}
              <Slider
                aria-label="Walkers per frame"
                min={2}
                max={80}
                step={2}
                bind:value={walkerRate}
                format={(v) => `${v}/frame`}
              />
            {/if}
          </div>

          {#if symmetry === 'reiter'}
            <div>
              <span
                use:tooltip={{ text: 'Background water vapor supersaturation (β): ~0.42 forms plates, ~0.54 forms stellar dendrites, ~0.68 forms fern-like crystals' }}
                class="mb-1 inline-block cursor-help text-[11px] uppercase tracking-wider text-ink-soft underline decoration-dotted decoration-ink-faint underline-offset-2"
              >Supersaturation (β)</span>
              <Slider
                aria-label="Ambient vapor supersaturation"
                min={0.38}
                max={0.78}
                step={0.02}
                bind:value={beta}
                format={(v) => v.toFixed(2)}
                on:change={resetWithCenterSeed}
              />
            </div>
          {:else}
            <div>
              <span
                use:tooltip={{ text: 'Probability a walker freezes on contact; lower values create thinner, more delicate branches' }}
                class="mb-1 inline-block cursor-help text-[11px] uppercase tracking-wider text-ink-soft underline decoration-dotted decoration-ink-faint underline-offset-2"
              >Stickiness</span>
              <SegmentedControl
                options={stickinessOptions}
                bind:value={stickiness}
                label="Stickiness"
                size="sm"
                full
              />
            </div>
          {/if}

          <div>
            <span class="mb-1 block text-[11px] uppercase tracking-wider text-ink-soft">Palette</span>
            <SegmentedControl
              options={paletteOptions}
              bind:value={palette}
              label="Palette"
              size="sm"
              full
              on:change={redrawAll}
            />
          </div>

          <div class="flex justify-end gap-2 border-t border-line pt-3">
            <Button variant="primary" size="sm" on:click={() => (running = !running)}>
              {#if running}
                <Pause class="h-3.5 w-3.5" />
                <span>Pause</span>
              {:else}
                <Play class="h-3.5 w-3.5" />
                <span>Grow</span>
              {/if}
            </Button>
            <Button variant="secondary" size="sm" on:click={resetWithCenterSeed}>
              <RotateCcw class="h-3.5 w-3.5" />
              <span>Reseed</span>
            </Button>
          </div>
        </div>
      </section>

      <section class="rounded-ui border border-line bg-surface p-3.5 text-xs">
        <div class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Lattice Stats</div>
        <div class="space-y-1.5 tabular-nums">
          <div class="flex justify-between">
            <span
              use:tooltip={{ text: 'Total frozen ice cells on the 220x220 DLA lattice' }}
              class="cursor-help text-ink-soft underline decoration-dotted decoration-ink-faint underline-offset-2"
            >Frozen cells</span>
            <span class="font-semibold text-ink">{crystalCount}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-ink-soft">Seeds planted</span>
            <span class="font-semibold text-ink">{seedCount}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-ink-soft">Branch gen</span>
            <span class="font-semibold text-ink">{generation}</span>
          </div>
        </div>
      </section>
    </aside>

    <section class="min-w-0 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <span>Click or tap anywhere on the canvas to seed a new ice crystal.</span>
        <span class="text-[11px] text-ink-faint">Pure OscillatorNode synthesis (0 audio files)</span>
      </div>

      <div class="overflow-hidden rounded-ui border border-line bg-surface p-2">
        <canvas
          bind:this={canvasEl}
          width={CANVAS_PX}
          height={CANVAS_PX}
          on:pointerdown={handleCanvasPointer}
          class="mx-auto block aspect-square w-full max-w-[660px] cursor-crosshair rounded-ui"
        ></canvas>
      </div>
    </section>
  </main>

  <Toaster />
</div>
