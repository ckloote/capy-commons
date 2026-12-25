// mist.js — the misty path (phase 4): a bank of mist hides Mistsong Isle off
// the north-west shore. Without a songbird on your head to see over it you
// lose your way and wander back out; with one, the mist draws aside.
import * as THREE from 'three';
import { MIST_ISLE, mulberry } from './world.js';

export const MIST_R = 22;
const LOST_AT = MIST_R - 5;        // this close to the middle and you've lost your way
const WALL = MIST_R - 9;           // …and nobody gets nearer than this unguided, however fast they go
const PUFFS = 90;
const PART_R = 8, PART_SOFT = 6;   // the clearing around a guided capybara
const LIFT_T = 5;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export class MistBank {
  constructor(world, scene) {
    this.state = 'thick';          // thick → lifting → gone
    this.guided = false;           // set by the game: a songbird is riding
    this.fade = 1;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c), R = mulberry(4242);
    this.group = new THREE.Group();
    this.puffs = [];
    for (let i = 0; i < PUFFS; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, color: 0xf3ece4 }));
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / PUFFS) * (MIST_R - 2);   // evenly spread
      const size = 9 + R() * 5;
      s.scale.set(size * 1.3, size * 0.8, 1);
      s.position.set(MIST_ISLE.x + Math.cos(a) * r, 1.5 + R() * 4.5, MIST_ISLE.z + Math.sin(a) * r);
      s.userData = { x: s.position.x, z: s.position.z, ph: R() * 6, o: 0.5 + R() * 0.25, clear: 1 };
      s.renderOrder = 5;        // after the water, which would otherwise be painted over the mist
      this.group.add(s);
      this.puffs.push(s);
    }
    scene.add(this.group);
    // the dolphin would rather swim round it
    world.seaBlocks.push({ x: MIST_ISLE.x, z: MIST_ISLE.z, r: MIST_R + 2, slow: true });
  }

  dist(p) { return Math.hypot(p.x - MIST_ISLE.x, p.z - MIST_ISLE.z); }
  get open() { return this.guided || this.state !== 'thick'; }
  losesWay(p) { return !this.open && this.dist(p) < LOST_AT; }

  // how white the world looks to someone at p, 0..1
  whiteout(p) { return this.open ? 0 : clamp01((MIST_R - this.dist(p)) / 6) * 0.85; }

  constrain(x, z) {
    if (this.open) return { x, z };
    const dx = x - MIST_ISLE.x, dz = z - MIST_ISLE.z, d = Math.hypot(dx, dz) || 0.001;
    return d >= WALL ? { x, z } : { x: MIST_ISLE.x + dx * WALL / d, z: MIST_ISLE.z + dz * WALL / d };
  }

  lift() { if (this.state === 'thick') this.state = 'lifting'; }

  update(dt, t, player, camera) {
    if (this.state === 'gone') return;
    if (this.state === 'lifting') {
      this.fade = Math.max(0, this.fade - dt / LIFT_T);
      if (this.fade === 0) { this.state = 'gone'; this.group.visible = false; return; }
    }
    // the clearing reaches a little ahead of you
    const px = player.position.x + Math.sin(player.rotation.y) * 4, pz = player.position.z + Math.cos(player.rotation.y) * 4;
    for (const s of this.puffs) {
      const u = s.userData;
      s.position.x = u.x + Math.sin(t * 0.13 + u.ph) * 1.5;
      s.position.z = u.z + Math.cos(t * 0.11 + u.ph) * 1.5;
      const want = this.guided ? clamp01((Math.hypot(s.position.x - px, s.position.z - pz) - PART_R) / PART_SOFT) : 1;
      u.clear += (want - u.clear) * Math.min(1, dt * 2.5);
      // a puff right against the lens would flood the screen, so thin it out
      const near = camera ? clamp01((s.position.distanceTo(camera.position) - 2) / 6) : 1;
      s.material.opacity = u.o * u.clear * near * this.fade;
      s.visible = s.material.opacity > 0.01;
    }
  }
}
