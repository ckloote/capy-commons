// ferry.js — sea routes for the dolphin: a coarse grid over the open sea, a
// distance field per destination island, and smoothed paths along it
import { heightAt, islandAt, ISLANDS, SEA_R } from './world.js';

const CELL = 2;
const HALF = Math.floor((SEA_R - 4) / CELL);
const N = HALF * 2 + 1;
const SWIM_H = -0.9;       // the dolphin needs at least this much water
const DEEP_H = -3;         // …and prefers this: shallower cells cost more, so routes keep off the beaches
const SHALLOW_COST = 4;
const NO_STOP = ['islet', 'lookout', 'mistsong', 'path', 'hollow'];
const DOCK_RAYS = 24;      // landing spots tried around each island

const idx = (x, z) => {
  const i = Math.round(x / CELL) + HALF, j = Math.round(z / CELL) + HALF;
  return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
};
const cx = (c) => ((c % N) - HALF) * CELL;
const cz = (c) => (Math.floor(c / N) - HALF) * CELL;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class SeaRoutes {
  // world: for its colliders (river boulders, shore rocks and trees)
  constructor(world) {
    this.world = world;
    const cost = this.cost = new Uint8Array(N * N);    // 0 = can't swim here
    for (let c = 0; c < cost.length; c++) {
      const x = cx(c), z = cz(c);
      if (Math.hypot(x, z) > SEA_R - 4) continue;
      const h = heightAt(x, z);
      cost[c] = h > SWIM_H ? 0 : h > DEEP_H ? SHALLOW_COST : 1;
    }
    for (const o of [...world.colliders, ...world.seaBlocks]) {
      const R = o.r + 1.4, k = Math.ceil(R / CELL);
      for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) {
        const c = idx(o.x + a * CELL, o.z + b * CELL);
        if (c < 0 || Math.hypot(cx(c) - o.x, cz(c) - o.z) >= R) continue;
        // `slow` places are better avoided, but can be crossed
        cost[c] = o.slow ? Math.max(cost[c], cost[c] && SHALLOW_COST) : 0;
      }
    }
    // only water connected to the open sea counts (the ponds don't)
    const sea = this._field([idx(0, SEA_R - 6)]);
    for (let c = 0; c < cost.length; c++) if (sea.dist[c] === Infinity) cost[c] = 0;

    this.stops = ISLANDS.filter((I) => !NO_STOP.includes(I.biome)).map((island) => {
      const docks = this._docks(island);
      return { island, docks, field: this._field([...docks.keys()]) };
    });
  }

  // landing spots: just past the shore, with a clear walk up the beach
  _docks(I) {
    const docks = new Map();
    const rm = (I.rx + I.rz) / 2;
    for (let k = 0; k < DOCK_RAYS; k++) {
      const a = (k / DOCK_RAYS) * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a);
      let land = -1, dock = -1;
      for (let r = rm * 0.5; r < rm * 1.8 + 6; r += 0.25) {
        const x = I.x + ux * r, z = I.z + uz * r, h = heightAt(x, z);
        if (h > 0.15) {
          if (islandAt(x, z) !== I) break;   // a farther island can't replace this shore
          land = r; dock = -1;
        } else if (h < SWIM_H - 0.1 && dock < 0) dock = r;
      }
      if (land < 0 || dock < 0 || dock - land > 7) continue;
      let clear = true;
      for (let r = land - 1.5; r <= dock && clear; r += 0.5) {
        const x = I.x + ux * r, z = I.z + uz * r, s = this.world.collide(x, z, 0.8);
        if (s.x !== x || s.z !== z) clear = false;
      }
      const x = I.x + ux * dock, z = I.z + uz * dock;
      const c = this._nearest(x, z, 4);
      if (clear && c >= 0) docks.set(c, { x, z, landX: -ux, landZ: -uz });
    }
    return docks;
  }

  // Dijkstra outward from the source cells; next[c] is one step closer to a source
  _field(sources) {
    const dist = new Float64Array(N * N).fill(Infinity), next = new Int32Array(N * N).fill(-1);
    const heap = [];
    const push = (d, c) => {
      let i = heap.length; heap.push([d, c]);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let m = i; const l = i * 2 + 1, r = l + 1;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    for (const c of sources) { dist[c] = 0; push(0, c); }
    while (heap.length) {
      const [d, c] = pop();
      if (d > dist[c]) continue;
      const i = c % N, j = Math.floor(c / N);
      for (const [a, b] of STEPS) {
        if (i + a < 0 || i + a >= N || j + b < 0 || j + b >= N) continue;
        const n = c + b * N + a;
        if (!this.cost[n]) continue;
        if (a && b && (!this.cost[c + a] || !this.cost[c + b * N])) continue;   // no squeezing past corners
        const nd = d + (a && b ? Math.SQRT2 : 1) * CELL * (this.cost[c] + this.cost[n]) / 2;
        if (nd < dist[n]) { dist[n] = nd; next[n] = c; push(nd, n); }
      }
    }
    return { dist, next };
  }

  _nearest(x, z, maxD) {
    let best = -1, bestD = maxD;
    const k = Math.ceil(maxD / CELL);
    for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) {
      const c = idx(x + a * CELL, z + b * CELL);
      if (c < 0 || !this.cost[c]) continue;
      const d = Math.hypot(cx(c) - x, cz(c) - z);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  }

  // a straight swim from a to b that never gets shallower than its ends
  _clear(a, b) {
    const worst = Math.max(this.cost[a], this.cost[b]);
    const ax = cx(a), az = cz(a), dx = cx(b) - ax, dz = cz(b) - az;
    const n = Math.ceil(Math.hypot(dx, dz));
    for (let i = 1; i < n; i++) {
      const x = ax + dx * i / n, z = az + dz * i / n, c = this.cost[idx(x, z)];
      if (!c || c > worst || heightAt(x, z) > SWIM_H) return false;
    }
    return true;
  }

  _path(field, x, z, end) {
    const start = this._nearest(x, z, 6);
    if (start < 0 || field.dist[start] === Infinity) return null;
    const cells = [];
    for (let c = start; c >= 0; c = field.next[c]) cells.push(c);
    // pull the string tight, then lay a point every unit and round the corners off
    const pts = [{ x, z }];
    for (let i = 0; i < cells.length - 1;) {
      let j = cells.length - 1;
      while (j > i + 1 && !this._clear(cells[i], cells[j])) j--;
      pts.push({ x: cx(cells[j]), z: cz(cells[j]) });
      i = j;
    }
    const last = end || pts[pts.length - 1];
    if (end) pts.push({ x: end.x, z: end.z });
    const fine = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)));
      for (let k = 0; k < n; k++) fine.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
    }
    fine.push({ x: last.x, z: last.z });
    const out = fine.map((_, i) => {
      // round less where a wide curve would cut across a river bank
      for (let w = Math.min(4, i, fine.length - 1 - i); w > 0; w--) {
        let sx = 0, sz = 0;
        for (let k = i - w; k <= i + w; k++) { sx += fine[k].x; sz += fine[k].z; }
        sx /= 2 * w + 1; sz /= 2 * w + 1;
        if (heightAt(sx, sz) < SWIM_H) return { x: sx, z: sz, s: 0 };
      }
      return { x: fine[i].x, z: fine[i].z, s: 0 };
    });
    for (let i = 1; i < out.length; i++) {
      out[i].s = out[i - 1].s + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z);
    }
    return out;
  }

  // ride to an island: ends at whichever of its landing spots is the shortest swim
  toIsland(stop, x, z) {
    let c = this._nearest(x, z, 6);
    if (c < 0 || stop.field.dist[c] === Infinity) return null;
    while (stop.field.next[c] >= 0) c = stop.field.next[c];
    const dock = stop.docks.get(c);
    const path = this._path(stop.field, x, z, dock);
    return path && { path, dock };
  }

  // swim to the water nearest a point (the dolphin answering a squeak)
  toPoint(x, z, tx, tz, reach = 10) {
    const goal = this._nearest(tx, tz, reach);
    return goal < 0 ? null : this._path(this._field([goal]), x, z);
  }

  // the island you look at from (x, z), leaving out the one you're already beside
  lookingAt(x, z, lookX, lookZ) {
    let best = null, bestDot = -2;
    for (const s of this.stops) {
      const I = s.island, dx = I.x - x, dz = I.z - z, d = Math.hypot(dx, dz) || 1;
      const cos = I.cos ?? 1, sin = I.sin ?? 0, rm = (I.rx + I.rz) / 2;
      const q = Math.hypot((dx * cos + dz * sin) / I.rx, (-dx * sin + dz * cos) / I.rz);
      if ((q - 1) * rm < 9) continue;
      const dot = (dx * lookX + dz * lookZ) / d;
      if (dot > bestDot) { best = s; bestDot = dot; }
    }
    return best;
  }

  // near (x, z), somewhere with room to play in circles of radius r
  openWater(x, z, r) {
    for (let d = 0; d <= 14; d += 1.5) {
      for (let k = 0; k < (d ? 12 : 1); k++) {
        const px = x + Math.cos(k * Math.PI / 6) * d, pz = z + Math.sin(k * Math.PI / 6) * d;
        let ok = Math.hypot(px, pz) < SEA_R - 6;
        for (let a = 0; a < 8 && ok; a++) {
          ok = heightAt(px + Math.cos(a * Math.PI / 4) * r, pz + Math.sin(a * Math.PI / 4) * r) < SWIM_H;
        }
        if (ok) return { x: px, z: pz };
      }
    }
    return { x, z };
  }
}

// position along a path at arc length s
export function along(path, s, out) {
  let lo = 0, hi = path.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m].s <= s) lo = m; else hi = m; }
  const a = path[lo], b = path[hi], k = Math.max(0, Math.min(1, (s - a.s) / Math.max(1e-6, b.s - a.s)));
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  return out;
}
