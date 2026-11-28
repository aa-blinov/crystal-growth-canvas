// Clifford A. Reiter (2005) hexagonal cellular automaton for snow crystal growth:
// Solves discrete 6-neighbor vapor diffusion (Laplacian) with receptive crystal boundaries.

const EVEN_HEX_DIRS = [
  [1, 0],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1]
];

const ODD_HEX_DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 1]
];

export class ReiterSnowflake {
  constructor(size = 180) {
    this.size = size;
    this.center = Math.floor(size / 2);
    const len = size * size;
    this.mass = new Float32Array(len);
    this.nextMass = new Float32Array(len);
    this.vapor = new Float32Array(len);
    this.frozen = new Uint8Array(len);
    this.receptive = new Uint8Array(len);
    this.frozenGen = new Int32Array(len);

    this.alpha = 1.0; // Diffusion coefficient
    this.beta = 0.54; // Ambient vapor supersaturation (0.38..0.78)
    this.gamma = 0.008; // Vapor deposition rate
    this.noiseAmp = 0.12; // Micro-scale stochastic thermal noise

    this.crystalCount = 0;
    this.generation = 1;
    this.seeds = [];
    this.reset(this.beta);
  }

  idx(x, y) {
    return y * this.size + x;
  }

  inBounds(x, y) {
    return x >= 1 && x < this.size - 1 && y >= 1 && y < this.size - 1;
  }

  reset(beta = this.beta) {
    this.beta = beta;
    this.mass.fill(beta);
    this.nextMass.fill(beta);
    this.vapor.fill(0);
    this.frozen.fill(0);
    this.receptive.fill(0);
    this.frozenGen.fill(0);
    this.crystalCount = 0;
    this.generation = 1;
    this.seeds = [];
  }

  seedAt(x, y) {
    const gx = Math.max(2, Math.min(this.size - 3, Math.round(x)));
    const gy = Math.max(2, Math.min(this.size - 3, Math.round(y)));
    const i = this.idx(gx, gy);
    this.seeds.push({ x: gx, y: gy });
    if (this.frozen[i] === 1) return [];
    this.frozen[i] = 1;
    this.mass[i] = 1.0;
    this.frozenGen[i] = this.generation++;
    this.crystalCount += 1;
    return [{ x: gx, y: gy, gen: this.frozenGen[i] }];
  }

  step(iterations = 1) {
    const s = this.size;
    const newlyFrozen = [];

    for (let it = 0; it < iterations; it += 1) {
      const m = this.mass;
      const f = this.frozen;
      const rec = this.receptive;
      const vap = this.vapor;

      // 1. Mark receptive cells (frozen or adjacent to a frozen hex neighbor) & separate vapor field
      rec.fill(0);
      for (let y = 1; y < s - 1; y += 1) {
        const dirs = (y & 1) === 0 ? EVEN_HEX_DIRS : ODD_HEX_DIRS;
        const rowOff = y * s;
        for (let x = 1; x < s - 1; x += 1) {
          const i = rowOff + x;
          if (f[i] === 1) {
            rec[i] = 1;
            vap[i] = 0;
            continue;
          }
          let isAdj = false;
          for (let d = 0; d < 6; d += 1) {
            if (f[i + dirs[d][1] * s + dirs[d][0]] === 1) {
              isAdj = true;
              break;
            }
          }
          if (isAdj) {
            rec[i] = 1;
            vap[i] = 0;
          } else {
            vap[i] = m[i];
          }
        }
      }

      // 2. Hexagonal Laplacian diffusion on non-receptive vapor + deposition on receptive boundary
      const k = this.alpha / 12;
      const next = this.nextMass;
      const genStep = this.generation++;

      for (let y = 1; y < s - 1; y += 1) {
        const dirs = (y & 1) === 0 ? EVEN_HEX_DIRS : ODD_HEX_DIRS;
        const rowOff = y * s;
        for (let x = 1; x < s - 1; x += 1) {
          const i = rowOff + x;
          let sumNeighbors = 0;
          for (let d = 0; d < 6; d += 1) {
            sumNeighbors += vap[i + dirs[d][1] * s + dirs[d][0]];
          }
          const diffused = vap[i] + k * (sumNeighbors - 6 * vap[i]);
          if (rec[i] === 1) {
            const jitter = 1 + (Math.random() - 0.5) * this.noiseAmp;
            const total = diffused + m[i] + this.gamma * jitter;
            next[i] = total;
            if (f[i] === 0 && total >= 1.0) {
              f[i] = 1;
              this.frozenGen[i] = genStep;
              this.crystalCount += 1;
              newlyFrozen.push({ x, y, gen: genStep });
            }
          } else {
            next[i] = diffused;
          }
        }
      }

      // Swap mass buffers
      this.mass = next;
      this.nextMass = m;
    }

    return newlyFrozen;
  }
}
