// reeds.js — the reed wall (phase 4): a thick ring of reeds hides Moorhen
// Hollow off the south-west shore. One capybara just bounces off; a herd of
// wild cousins charges a lane through it, and the lane stays open.
import * as THREE from 'three';
import { REED_ISLE, heightAt, mulberry } from './world.js';

export const HERD_NEED = 3;        // wild cousins it takes
export const REED_IN = 8, REED_OUT = 12;   // nobody's middle gets between these, except along the lane
const GIVE = 0.8;                  // how far the reeds bend before they spring back
export const LANE = 1.7;           // half-width of the lane for someone's middle
const LANE_CUT = 2.5;              // …and of the reeds that go down
const LINE_UP = 15, LINE_T = 4;    // where the herd gathers, and the longest anyone waits for it
const CHARGE_SPEED = 8;
const STALKS = 1100;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class ReedWall {
  constructor(world, scene) {
    this.state = 'thick';          // thick → lining → charge → open
    this.angle = 0;                // bearing of the lane from the middle
    this.t = 0;
    this.front = 99;               // how far in the charge has got, from the middle
    const R = mulberry(777);
    const blade = new THREE.CylinderGeometry(0.035, 0.09, 1, 4).translate(0, 0.5, 0);
    const tip = new THREE.CylinderGeometry(0.1, 0.1, 0.42, 6).translate(0, 0.9, 0);
    this.blades = new THREE.InstancedMesh(blade, new THREE.MeshLambertMaterial({ color: 0xffffff }), STALKS);
    this.tips = new THREE.InstancedMesh(tip, new THREE.MeshLambertMaterial({ color: 0x6b4a2f }), Math.ceil(STALKS / 4));
    this.stalks = [];
    const tint = new THREE.Color();
    for (let i = 0; i < STALKS; i++) {
      const a = i * 2.39996, r = REED_IN + 0.7 + R() * (REED_OUT - REED_IN - 1.4);
      const x = REED_ISLE.x + Math.cos(a) * r, z = REED_ISLE.z + Math.sin(a) * r;
      this.stalks.push({ x, z, a, r, y: heightAt(x, z) - 0.1, h: 2.5 + R() * 1.1, ph: R() * 6, fall: 0, down: false,
        lx: (R() - 0.5) * 0.2, lz: (R() - 0.5) * 0.2 });
      this.blades.setColorAt(i, tint.setHSL(0.2 + R() * 0.07, 0.42, 0.3 + R() * 0.14));
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
    this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
    this._pose(0, null);
    for (const m of [this.blades, this.tips]) { m.frustumCulled = false; scene.add(m); }
  }

  dist(p) { return Math.hypot(p.x - REED_ISLE.x, p.z - REED_ISLE.z); }
  // along the lane (s, from the middle) and across it (w)
  _local(x, z) {
    const dx = x - REED_ISLE.x, dz = z - REED_ISLE.z, c = Math.cos(this.angle), n = Math.sin(this.angle);
    return { s: dx * c + dz * n, w: dz * c - dx * n };
  }
  spot(s, w, out = {}) {
    const c = Math.cos(this.angle), n = Math.sin(this.angle);
    out.x = REED_ISLE.x + c * s - n * w; out.z = REED_ISLE.z + n * s + c * w;
    return out;
  }

  // inside or in the lane there's little room, so the parade steps aside for you
  tight(x, z) { return this.state === 'open' && this.dist({ x, z }) < REED_OUT + 2; }

  // A sharp turn can put the trail round the rim before a follower clears the lane.
  guideFollower(from, target) {
    if (this.state !== 'open') return;
    const r = this.dist(from), exit = REED_OUT + 1;
    // Allow for roundoff and interpolation between trail samples on the rim.
    const rim = REED_OUT - 0.01;
    if (r > exit || this.dist(target) < rim) return;
    if (r < rim) {
      // Aim past the mouth so the follower doesn't slow to a stop inside it.
      this.spot(exit, 0, target);
      return;
    }
    // Once outside, steer along the tangent instead of cutting back through the mouth.
    const ux = (from.x - REED_ISLE.x) / r, uz = (from.z - REED_ISLE.z) / r;
    const dx = target.x - REED_ISLE.x, dz = target.z - REED_ISLE.z;
    const along = dx * ux + dz * uz;
    if (along >= REED_OUT) return;
    let across = dz * ux - dx * uz;
    if (along < 0) across = (Math.sign(across) || 1) * REED_OUT;
    target.x = REED_ISLE.x + ux * REED_OUT - uz * across;
    target.z = REED_ISLE.z + uz * REED_OUT + ux * across;
  }

  constrain(x, z, from) {
    const dx = x - REED_ISLE.x, dz = z - REED_ISLE.z, d = Math.hypot(dx, dz) || 0.001;
    const ring = (r) => ({ x: REED_ISLE.x + dx * r / d, z: REED_ISLE.z + dz * r / d });
    if (this.state !== 'open') return d < REED_OUT - GIVE ? ring(REED_OUT - GIVE) : { x, z };
    if (d <= REED_IN || d >= REED_OUT) return { x, z };
    const p = this._local(x, z);
    if (p.s > 0 && Math.abs(p.w) <= LANE) return { x, z };
    const fd = from ? this.dist(from) : d;
    if (from && fd > REED_IN && fd < REED_OUT) {
      const f = this._local(from.x, from.z);
      if (f.s > 0 && Math.abs(f.w) <= LANE + 0.01) return this.spot(p.s, clamp(p.w, -LANE, LANE));
    }
    return ring(fd < (REED_IN + REED_OUT) / 2 ? REED_IN : REED_OUT);
  }

  // the herd lines up at this bearing, then goes
  charge(angle) {
    if (this.state !== 'thick') return;
    this.state = 'lining'; this.angle = angle; this.t = 0;
  }
  // where cousin i of the charge should be
  herdSpot(i, out) {
    const s = this.state === 'lining' ? LINE_UP + (i === 0 ? 0 : 1) : Math.max(4.5, this.front - (i === 0 ? 1 : 0));
    return this.spot(s, [0, -1.25, 1.25][i % 3], out);
  }

  // returns 'go' as the charge starts and 'open' as it breaks through
  update(dt, t, player, ready) {
    let event = null;
    this.t += dt;
    if (this.state === 'lining' && (ready || this.t > LINE_T)) {
      this.state = 'charge'; this.front = LINE_UP; event = 'go';
    } else if (this.state === 'charge') {
      this.front -= CHARGE_SPEED * dt;
      for (const k of this.stalks) {
        const p = this._local(k.x, k.z);
        if (p.s > this.front && Math.abs(p.w) < LANE_CUT) k.down = true;
      }
      if (this.front < REED_IN - 1) { this.state = 'open'; event = 'open'; }
    }
    if (!player || this.dist(player.position) < 70) this._pose(t, player && player.position, dt);
    return event;
  }

  _pose(t, p, dt = 0) {
    const { _m: m, _q: q, _v: v, _s: s } = this;
    const near = p && this.dist(p) < REED_OUT + 3;
    this.stalks.forEach((k, i) => {
      if (k.down) k.fall = Math.min(1, k.fall + dt * 3.5);
      // sway a little; lean away from someone pushing in
      let lx = k.lx + Math.sin(t * 1.1 + k.ph) * 0.04, lz = k.lz + Math.cos(t * 0.9 + k.ph) * 0.04;
      if (near) {
        const dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz) || 0.01;
        if (d < 2.4) { const f = (1 - d / 2.4) * 0.9 / d; lx += dx * f; lz += dz * f; }
      }
      if (k.fall) {     // trampled flat, the way the herd ran
        const f = k.fall * k.fall;
        lx = lx * (1 - f) + (-Math.cos(this.angle) * 14 + k.lx * 40) * f;
        lz = lz * (1 - f) + (-Math.sin(this.angle) * 14 + k.lz * 40) * f;
      }
      q.setFromUnitVectors(this._up, v.set(lx, 1, lz).normalize());
      const y = k.fall ? Math.max(k.y, 0.02) + 0.04 * k.fall * (i % 3) : k.y;
      m.compose(v.set(k.x, y, k.z), q, s.set(1, k.h, 1));
      this.blades.setMatrixAt(i, m);
      if (i % 4 === 0) this.tips.setMatrixAt(i / 4, m);
    });
    this.blades.instanceMatrix.needsUpdate = this.tips.instanceMatrix.needsUpdate = true;
  }
}
