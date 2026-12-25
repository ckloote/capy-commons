// Run with node tests/reeds.test.mjs (Node 22.15+).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Run the actual input handler and fixed-clock player controller without WebGL.
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
const headless = `
  export * from '${three}';
  import { Texture } from '${three}';
  export class TextureLoader { load(url, done) { done(new Texture()); } }
  export class WebGLRenderer { setPixelRatio() {} setSize() {} render() {} }
`;
registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return next('data:text/javascript,' + encodeURIComponent(headless), context);
    return next(name, context);
  },
});
const { REED_ISLE } = await import('../js/world.js');
const { REED_IN, REED_OUT } = await import('../js/reeds.js');

async function setup(t) {
  const events = {};
  const addEventListener = (type, fn) => { events[type] = fn; };
  const ctx = { fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
  const bar = { style: {} };
  const el = () => ({ addEventListener, appendChild() {}, getContext: () => ctx, firstElementChild: bar,
    classList: { add() {}, remove() {}, toggle() {} }, style: {} });
  globalThis.document = { createElement: el, getElementById: el };
  globalThis.window = { addEventListener, innerWidth: 900, innerHeight: 600, devicePixelRatio: 1 };
  globalThis.requestAnimationFrame = () => {};
  t.mock.method(globalThis, 'setTimeout', () => 0);  // skip delayed UI hints
  await import('../js/main.js?' + encodeURIComponent(t.name));
  await events.click();
  const capy = window.CAPY, game = capy.game, mist = capy.world.mist, p = capy.player.group.position;
  const key = (code, down) => events[down ? 'keydown' : 'keyup']({ code });
  const face = (q) => capy.setCam(Math.atan2(p.x - q.x, p.z - q.z));
  let time = 0;
  const tick = (dt = 0.05) => capy.tick(dt, time += dt);
  // the player at distance r on bearing a, with the parade strung out behind
  const place = (a, r) => {
    const at = (d) => ({ x: REED_ISLE.x + Math.cos(a) * d, z: REED_ISLE.z + Math.sin(a) * d });
    capy.teleport(at(r).x, at(r).z);
    game.trail.length = 0;
    for (let d = 44; d >= 0; d--) game.recordTrail(at(r + d));
    game.followers.forEach((f, i) => { const q = at(r + 2.4 * (i + 1)); f.cr.group.position.set(q.x, 0, q.z); });
  };
  const parade = (cousins, friends = 0) => {
    for (const c of game.critters.filter((x) => x.cfg.kind === 'cousin' && x.state === 'waiting').slice(0, cousins)) {
      c.cr.group.position.copy(p);
      game._recruitCritter(c, time, capy.player.group);
    }
    for (const f of game.friends.filter((x) => x.state === 'waiting').slice(0, friends)) game._befriend(f, { quiet: true });
  };
  const go = (q, steps = 300) => {        // true if you get there
    key('KeyW', true);
    let i = 0;
    for (; i < steps && Math.hypot(q.x - p.x, q.z - p.z) > 0.8; i++) { face(q); tick(); }
    key('KeyW', false);
    return i < steps;
  };
  return { capy, game, reeds: capy.world.reeds, p, key, face, tick, place, parade, go };
}

test('a big parade with only two cousins cannot get in, however fast', async (t) => {
  const { game, reeds, p, key, tick, face, place, parade } = await setup(t);
  parade(2, 8);
  for (let a = 0; a < 6.28; a += 0.8) {
    place(a, 15);
    key('KeyW', true);
    for (let i = 0; i < 80; i++) {
      game.boostUntil = 1e9;
      if (i % 3 === 0) { key('KeyQ', true); key('KeyQ', false); }
      face(REED_ISLE);
      tick();
      assert.ok(reeds.dist(p) > REED_OUT - 1);
    }
    key('KeyW', false);
  }
  assert.equal(reeds.state, 'thick');
});

test('three cousins open a lane, and a full parade can go in, turn round and leave', async (t) => {
  const { game, reeds, p, tick, place, parade, go } = await setup(t);
  parade(3, 8);
  place(1, 15);
  go(REED_ISLE, 80);
  for (let i = 0; i < 160 && reeds.state !== 'open'; i++) tick();
  assert.equal(reeds.state, 'open');
  assert.equal(game.herd.length, 0);
  for (let trip = 0; trip < 3; trip++) {
    place(reeds.angle, 18);
    for (const s of [13, 5, -5]) assert.ok(go(reeds.spot(s, 0)), `trip ${trip}: reached ${s} on the way in`);
    for (const s of [6, 10, 6, 17, 44]) assert.ok(go(reeds.spot(s, 0)), `trip ${trip}: reached ${s} on the way out`);
    for (let i = 0; i < 200; i++) tick();
    assert.ok(game.followers.every((f) => reeds.dist(f.cr.group.position) > REED_IN), 'nobody left behind');
  }
});

test('the reeds either side of the lane still stand', async (t) => {
  const { capy, game, reeds, p, key, tick, face } = await setup(t);
  reeds.charge(0);
  for (let i = 0; i < 160; i++) tick();
  assert.equal(reeds.state, 'open');
  for (const [r, to] of [[6, 20], [14, 0]]) {
    for (let a = 0.4; a < 5.9; a += 0.5) {
      const at = (d) => ({ x: REED_ISLE.x + Math.cos(a) * d, z: REED_ISLE.z + Math.sin(a) * d });
      capy.teleport(at(r).x, at(r).z);
      key('KeyW', true);
      for (let i = 0; i < 25; i++) {
        game.boostUntil = 1e9;
        face(at(to));
        tick();
        assert.ok(r === 6 ? reeds.dist(p) < REED_IN + 0.01 : reeds.dist(p) > REED_OUT - 0.01);
      }
      key('KeyW', false);
    }
  }
});

test('the lane opens by itself after the finale', async (t) => {
  const { game, reeds, tick } = await setup(t);
  game._startFinale();
  for (let i = 0; i < 160; i++) tick();
  assert.equal(reeds.state, 'open');
});
