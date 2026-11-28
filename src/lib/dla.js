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

export class DlaLattice {
  constructor(size = 220) {
    this.size = size;
    this.center = Math.floor(size / 2);
    this.grid = new Int32Array(size * size);
    this.crystalCount = 0;
    this.generation = 1;
    this.maxRadius = 4;
    this.seeds = [];
  }

  reset() {
    this.grid.fill(0);
    this.crystalCount = 0;
    this.generation = 1;
    this.maxRadius = 4;
    this.seeds = [];
  }

  idx(x, y) {
    return y * this.size + x;
  }

  inBounds(x, y) {
    return x >= 1 && x < this.size - 1 && y >= 1 && y < this.size - 1;
  }

  setCell(x, y, gen) {
    if (!this.inBounds(x, y)) return null;
    const i = this.idx(x, y);
    if (this.grid[i] !== 0) return null;
    this.grid[i] = gen;
    this.crystalCount += 1;
    const dx = x - this.center;
    const dy = y - this.center;
    const dist = Math.hypot(dx, dy);
    if (dist + 4 > this.maxRadius) {
      this.maxRadius = Math.min(this.center - 3, dist + 4);
    }
    return { x, y, gen };
  }

  seedAt(x, y, symmetry = 'hex') {
    const gx = Math.max(2, Math.min(this.size - 3, Math.round(x)));
    const gy = Math.max(2, Math.min(this.size - 3, Math.round(y)));
    this.seeds.push({ x: gx, y: gy });
    const gen = this.generation++;
    const added = [];
    if (symmetry === 'snowflake') {
      for (const pt of this.rotateSixFold(gx, gy)) {
        const cell = this.setCell(pt.x, pt.y, gen);
        if (cell) added.push(cell);
      }
    } else {
      const cell = this.setCell(gx, gy, gen);
      if (cell) added.push(cell);
    }
    return added;
  }

  rotateSixFold(x, y) {
    const dx = x - this.center;
    const dy = y - this.center;
    const pts = [];
    for (let k = 0; k < 6; k += 1) {
      const angle = (k * Math.PI) / 3;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const rx = Math.round(this.center + dx * cos - dy * sin);
      const ry = Math.round(this.center + dx * sin + dy * cos);
      pts.push({ x: rx, y: ry });
    }
    return pts;
  }

  countHexNeighbors(x, y) {
    const dirs = (y & 1) === 0 ? EVEN_HEX_DIRS : ODD_HEX_DIRS;
    let count = 0;
    for (let d = 0; d < 6; d += 1) {
      const nx = x + dirs[d][0];
      const ny = y + dirs[d][1];
      if (this.inBounds(nx, ny) && this.grid[this.idx(nx, ny)] !== 0) {
        count += 1;
      }
    }
    return count;
  }

  hasNeighbor(x, y) {
    const g = this.grid;
    const s = this.size;
    const i = y * s + x;
    return (
      g[i - 1] !== 0 ||
      g[i + 1] !== 0 ||
      g[i - s] !== 0 ||
      g[i + s] !== 0 ||
      g[i - s - 1] !== 0 ||
      g[i - s + 1] !== 0 ||
      g[i + s - 1] !== 0 ||
      g[i + s + 1] !== 0
    );
  }

  spawnWalker(symmetry) {
    if (symmetry !== 'snowflake' && this.seeds.length > 0 && Math.random() < 0.72) {
      const seed = this.seeds[Math.floor(Math.random() * this.seeds.length)];
      const angle = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * Math.min(this.center - 6, this.maxRadius + 10);
      return {
        x: Math.max(2, Math.min(this.size - 3, Math.round(seed.x + Math.cos(angle) * r))),
        y: Math.max(2, Math.min(this.size - 3, Math.round(seed.y + Math.sin(angle) * r)))
      };
    }
    const angle = Math.random() * Math.PI * 2;
    const r = Math.min(this.center - 3, this.maxRadius + 6);
    return {
      x: Math.round(this.center + Math.cos(angle) * r),
      y: Math.round(this.center + Math.sin(angle) * r)
    };
  }

  stepBatch({ walkers = 16, maxSteps = 220, symmetry = 'hex', stickiness = 0.7 } = {}) {
    if (this.crystalCount === 0 || this.crystalCount >= this.size * this.size * 0.35) {
      return [];
    }

    const newlyFrozen = [];
    const killRadius = Math.min(this.center - 1, this.maxRadius + 28);

    for (let w = 0; w < walkers; w += 1) {
      let { x, y } = this.spawnWalker(symmetry);
      if (!this.inBounds(x, y) || this.grid[this.idx(x, y)] !== 0) continue;

      for (let s = 0; s < maxSteps; s += 1) {
        if (symmetry === 'hex') {
          const dirs = (y & 1) === 0 ? EVEN_HEX_DIRS : ODD_HEX_DIRS;
          const dir = dirs[Math.floor(Math.random() * 6)];
          x += dir[0];
          y += dir[1];
        } else {
          const dir = Math.floor(Math.random() * 8);
          if (dir === 0) x += 1;
          else if (dir === 1) x -= 1;
          else if (dir === 2) y += 1;
          else if (dir === 3) y -= 1;
          else if (dir === 4) { x += 1; y += 1; }
          else if (dir === 5) { x -= 1; y += 1; }
          else if (dir === 6) { x += 1; y -= 1; }
          else { x -= 1; y -= 1; }
        }

        if (!this.inBounds(x, y)) break;
        if (symmetry === 'snowflake') {
          const dist = Math.hypot(x - this.center, y - this.center);
          if (dist > killRadius) break;
        }
        if (this.grid[this.idx(x, y)] !== 0) break;

        if (symmetry === 'hex') {
          const nCount = this.countHexNeighbors(x, y);
          if (nCount > 0) {
            // Tip-growth physics: exposed crystal tips (1 neighbor) freeze much more readily than cavities
            const tipFactor = nCount === 1 ? 1.0 : nCount === 2 ? 0.5 : 0.18;
            if (Math.random() <= stickiness * tipFactor) {
              const cell = this.setCell(x, y, this.generation++);
              if (cell) newlyFrozen.push(cell);
              break;
            }
          }
        } else if (this.hasNeighbor(x, y) && Math.random() <= stickiness) {
          const gen = this.generation++;
          if (symmetry === 'snowflake') {
            for (const pt of this.rotateSixFold(x, y)) {
              const cell = this.setCell(pt.x, pt.y, gen);
              if (cell) newlyFrozen.push(cell);
            }
          } else {
            const cell = this.setCell(x, y, gen);
            if (cell) newlyFrozen.push(cell);
          }
          break;
        }
      }
    }

    return newlyFrozen;
  }
}
