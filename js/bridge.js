// bridge.js — the log bridge to Lookout Rock (phase 4): an old log stands on
// the north-east shore beside a stone plate. Pile enough animals onto the
// plate and the log comes down, making a way across to the rock.
import * as THREE from 'three';
import { heightAt, LOOKOUT } from './world.js';

const U = { x: 0, z: 0 };     // from home out to the rock; set below, since world.js and this file import each other
const LOG_R = 0.8;
const HALF_W = 0.85;          // walkable half-width, and how far the "rails" let you stray
const RAIL = 0.5;
const FALL_T = 1.5;           // seconds for the log to come down
export const PLATE_R = 3;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export class LogBridge {
  constructor(world, scene, { barkMat, stoneMat }) {
    this.world = world;
    const rock = Math.hypot(LOOKOUT.x, LOOKOUT.z);
    U.x = LOOKOUT.x / rock; U.z = LOOKOUT.z / rock;
    const at = (r) => ({ x: U.x * r, z: U.z * r });
    this.a = at(rock - LOOKOUT.R - 11.5);            // foot of the log, on the shore
    this.b = at(rock - LOOKOUT.R + 0.6);             // its far end, resting on the rock
    this.a.y = heightAt(this.a.x, this.a.z); this.b.y = heightAt(this.b.x, this.b.z);
    this.len = Math.hypot(this.b.x - this.a.x, this.b.z - this.a.z);
    this.plate = at(rock - LOOKOUT.R - 11.5 - 4.6);  // inland of the log, so nobody is under it
    let top = -Infinity;
    for (let i = 0; i < 24; i++) {
      for (const r of [0, PLATE_R * 0.5, PLATE_R]) {
        top = Math.max(top, heightAt(this.plate.x + Math.cos(i * 0.262) * r, this.plate.z + Math.sin(i * 0.262) * r));
      }
    }
    this.plate.y = top + 0.12;
    this.sink = 0;          // how far the plate has been pressed down
    this.press = 0;         // 0..1, set by the game: the share of the weight that's on it
    this.state = 'up';      // up → falling → down
    this.fallT = 0;

    // while it stands, the log is as solid as a tree
    this.post = { x: this.a.x, z: this.a.z, r: LOG_R };
    world.colliders.push(this.post);
    // the dolphin keeps clear of the cliffs, and of the gap under the log
    world.seaBlocks.push({ x: LOOKOUT.x, z: LOOKOUT.z, r: LOOKOUT.R + 1.6 });
    for (let s = 3; s < this.len; s += 1.5) world.seaBlocks.push({ x: this.a.x + U.x * s, z: this.a.z + U.z * s, r: 0.8 });

    // the log hinges at its foot: +y is its length, tipping forward lays it along U
    const pivot = this.pivot = new THREE.Group();
    pivot.position.set(this.a.x, this.a.y - LOG_R + 0.06, this.a.z);
    pivot.rotation.order = 'YXZ';
    pivot.rotation.y = Math.atan2(U.x, U.z);
    const L = this.len + 0.6;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(LOG_R * 0.94, LOG_R, L, 12), barkMat);
    log.position.y = L / 2 - 0.3;
    pivot.add(log);
    const cut = new THREE.MeshLambertMaterial({ color: 0xd8b07a });
    const end = new THREE.Mesh(new THREE.CylinderGeometry(LOG_R * 0.8, LOG_R * 0.8, 0.06, 12), cut);
    end.position.y = L - 0.28;
    pivot.add(end);
    for (const [y, a, s] of [[4.2, 0.2, 0.9], [7.4, 2.9, 0.7], [9.6, -0.1, 0.6]]) {   // broken branches, out to the sides
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, s, 6), barkMat);
      stub.position.set(Math.cos(a) * (LOG_R + s * 0.3), y, Math.sin(a) * (LOG_R + s * 0.3));
      stub.rotation.z = Math.cos(a) > 0 ? -1.1 : 1.1;
      pivot.add(stub);
    }
    const vine = new THREE.MeshLambertMaterial({ color: 0x5d8a3c });
    for (const y of [2.2, 2.5, 6.1, 9]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(LOG_R + 0.02, 0.07, 5, 16), vine);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      pivot.add(ring);
    }
    scene.add(pivot);
    const dx = this.len, dy = this.b.y - this.a.y;
    this.restAngle = Math.PI / 2 - Math.atan2(dy, dx);    // from upright to lying across

    // the plate: a big flat stone with a paw print, in a ring of little stones
    const plate = this.plateMesh = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(PLATE_R, PLATE_R + 0.12, 1, 28), stoneMat);
    slab.position.y = -0.5;
    plate.add(slab);
    const pawMat = this.pawMat = new THREE.MeshLambertMaterial({ color: 0xffe0a0, emissive: 0xffb84a, emissiveIntensity: 0.15 });
    const pad = (x, z, sx, sz) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.03, 18), pawMat);
      m.scale.set(sx, 1, sz);
      m.position.set(x, 0.015, z);
      plate.add(m);
    };
    pad(0, -0.35, 0.8, 0.62);
    for (const [x, z] of [[-0.95, 0.4], [-0.36, 0.85], [0.36, 0.85], [0.95, 0.4]]) pad(x, z, 0.25, 0.33);
    plate.position.set(this.plate.x, this.plate.y, this.plate.z);
    plate.rotation.y = pivot.rotation.y;
    scene.add(plate);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, r = PLATE_R + 0.45;
      const x = this.plate.x + Math.cos(a) * r, z = this.plate.z + Math.sin(a) * r;
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.05, 0), stoneMat);
      s.position.set(x, heightAt(x, z) + 0.05, z);
      s.rotation.set(i, i * 2, 0);
      scene.add(s);
    }
  }

  onPlate(x, z, pad = 0) { return Math.hypot(x - this.plate.x, z - this.plate.z) < PLATE_R + pad; }

  // along / across the log's line, measured from its foot
  _local(x, z) {
    const dx = x - this.a.x, dz = z - this.a.z;
    return { s: dx * U.x + dz * U.z, w: dx * -U.z + dz * U.x };
  }
  _deckY(s) { return this.a.y + (this.b.y - this.a.y) * clamp01(s / this.len) + 0.06; }

  // the deck height for someone at (x, z) whose feet are at y, or null. Anyone
  // well below it is swimming underneath, not walking on top.
  deckAt(x, z, y) {
    if (this.state !== 'down' || y === undefined) return null;
    const { s, w } = this._local(x, z);
    if (s < 0 || s > this.len || Math.abs(w) > HALF_W) return null;
    const d = this._deckY(s);
    return y > d - 0.7 ? d : null;
  }

  groundAt(x, z, y) {
    let h = heightAt(x, z);
    if (this.onPlate(x, z)) h = Math.max(h, this.plate.y - this.sink);
    const d = this.deckAt(x, z, y);
    return d === null ? h : Math.max(h, d);
  }

  // the rock's cliffs and the log's edges, for someone of feet height y
  constrain(x, z, y, from) {
    const deck = this.deckAt(x, z, y);
    // A fast step can cross the rail and miss the deck in one frame.
    // Keep the ends open and let swimmers pass freely underneath.
    if (deck !== null || (from && this.deckAt(from.x, from.z, y) !== null)) {
      const { s, w } = this._local(x, z);
      if (s >= 0 && s <= this.len && this._deckY(s) - heightAt(x, z) > 0.4) {
        const over = w - Math.max(-RAIL, Math.min(RAIL, w));
        return { x: x + U.z * over, z: z - U.x * over };
      }
      if (deck !== null) return { x, z };
    }
    const dx = x - LOOKOUT.x, dz = z - LOOKOUT.z, d = Math.hypot(dx, dz) || 0.001;
    const inner = LOOKOUT.R - 0.5, outer = LOOKOUT.R + 1.9;
    if (d <= inner || d >= outer) return { x, z };
    // on top you stop at the edge; in the water you stop at the foot of the cliff
    const up = y === undefined ? d < LOOKOUT.R + 0.3 : y > 1;
    const k = (up ? inner : outer) / d;
    return { x: LOOKOUT.x + dx * k, z: LOOKOUT.z + dz * k };
  }

  release() {
    if (this.state !== 'up') return;
    this.state = 'falling';
    this.fallT = 0;
  }

  // returns 'landed' on the frame the log hits the rock
  update(dt, t) {
    const want = this.state === 'up' ? this.press * 0.1 : 0.1;
    this.sink += (want - this.sink) * Math.min(1, dt * 5);
    this.plateMesh.position.y = this.plate.y - this.sink;
    this.pawMat.emissiveIntensity = 0.15 + 0.85 * (this.state === 'up' ? this.press : 1) * (0.75 + 0.25 * Math.sin(t * 3));
    if (this.state === 'up') {
      this.pivot.rotation.x = this.press * 0.05 * (1 + 0.3 * Math.sin(t * 9));   // it leans and creaks
      return null;
    }
    if (this.state === 'falling') {
      this.fallT = Math.min(1, this.fallT + dt / FALL_T);
      this.pivot.rotation.x = 0.05 + (this.restAngle - 0.05) * this.fallT ** 3;
      if (this.fallT < 1) return null;
      this.state = 'down';
      this.landT = 0;
      const i = this.world.colliders.indexOf(this.post);
      if (i >= 0) this.world.colliders.splice(i, 1);
      return 'landed';
    }
    // a couple of small bounces, then still
    if (this.landT < 1) {
      this.landT = Math.min(1, this.landT + dt / 0.8);
      this.pivot.rotation.x = this.restAngle - Math.abs(Math.sin(this.landT * Math.PI * 2)) * 0.05 * (1 - this.landT);
    }
    return null;
  }
}
