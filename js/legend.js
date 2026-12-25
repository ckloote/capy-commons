// legend.js — the opening (phase 5): five short scenes over the real world that
// tell the legend of the Gathering, and end on its great guide, fast asleep.
import * as THREE from 'three';
import { SPRING, heightAt } from './world.js';

const FADE = 0.7;          // each scene fades in and out through warm light
const GRACE = 0.4;         // a double tap on Begin mustn't eat the first scene
const SEEN_KEY = 'capy-legend-seen';

// pos/look run from the first point to the second over `time` seconds;
// y is above the ground (or the water)
export const SCENES = [
  { time: 5.5, pos: [[14, 15, 6], [8, 13, 16]], look: [[-26, 1, 70], [-34, 1, 70]],
    text: 'Once a year, when the light turns gold, the whole wetland sets out for the Gathering.' },
  { time: 5.5, pos: [[9, 5.5, -27], [3, 4.5, -29]], look: [[0, 2.2, -44], [0, 2.2, -44]],
    text: 'Eight old stones wait at the grove. Each one wakes for a friend who comes home.' },
  { time: 5, pos: [[-33, 3.6, 43], [-31.5, 3.2, 45.6]], look: [[-19, 0.4, 35], [-18.5, 0.4, 36]],
    text: 'But this year the friends are scattered, and nobody remembers the way.' },
  { time: 6, pos: [[-20, 4.5, 5], [-22, 3.5, 3]], look: [[SPRING.x, 0.6, SPRING.z], [SPRING.x, 0.6, SPRING.z]],
    text: 'The old ones say a guide will come. Not the fastest, or the bravest. Just the calmest.' },
  { time: 3.8, pos: 'sleeper', text: '…Zzz.' },
];

// storage can be missing or blocked; then the legend simply plays again
export function legendSeen() {
  try { return !!localStorage.getItem(SEEN_KEY); } catch { return false; }
}
export function markLegendSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* never mind */ }
}

const smooth = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

export class Legend {
  // still: hold the camera in place (reduced motion)
  constructor(sleeper, { still = false } = {}) {
    this.sleeper = sleeper;      // the capybara's group
    this.still = still;
    this.i = 0;
    this.t = 0;
    this.age = 0;
    this.done = false;
    this._look = new THREE.Vector3();
  }
  get scene() { return SCENES[this.i]; }

  next() {
    if (this.done || this.age < GRACE) return;
    this.i++; this.t = 0;
    if (this.i >= SCENES.length) { this.i = SCENES.length - 1; this.done = true; }
  }
  skip() { this.done = true; }

  // how hidden the picture is, 0..1
  get veil() {
    if (this.done) return 0;
    const out = this.i === SCENES.length - 1 ? 0 : 1 - (this.scene.time - this.t) / FADE;   // you wake where you lie
    return Math.min(1, Math.max(0, 1 - this.t / FADE, out));
  }

  update(dt, camera) {
    if (this.done) return;
    this.age += dt;
    this.t += dt;
    if (this.t >= this.scene.time) { this.t = this.scene.time; this.next(); }
    if (!this.done) this._shoot(camera);
  }

  _shoot(camera) {
    const S = this.scene, k = this.still ? 0.5 : smooth(Math.min(1, this.t / S.time));
    const back = camera.aspect < 1 ? 1.3 : 1;       // a tall screen needs a step back
    const L = this._look, p = camera.position;
    if (S.pos === 'sleeper') {
      const g = this.sleeper.position, a = this.sleeper.rotation.y + lerp(0.75, 0.55, k), r = lerp(4.6, 3.6, k);
      L.set(g.x, heightAt(g.x, g.z) + 0.65, g.z);
      p.set(g.x + Math.sin(a) * r, L.y + 0.75, g.z + Math.cos(a) * r);
    } else {
      const at = (out, [a, b]) => {
        out.set(lerp(a[0], b[0], k), 0, lerp(a[2], b[2], k));
        out.y = Math.max(0, heightAt(out.x, out.z)) + lerp(a[1], b[1], k);
      };
      at(L, S.look); at(p, S.pos);
    }
    p.sub(L).multiplyScalar(back).add(L);
    p.y = Math.max(p.y, heightAt(p.x, p.z) + 0.6, 0.6);
    camera.lookAt(L);
  }
}
