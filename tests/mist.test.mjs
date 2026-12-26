// Run with node tests/mist.test.mjs (Node 22.15+).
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
const { MIST_ISLE, pathPoint } = await import('../js/world.js');
const { MIST_R } = await import('../js/mist.js');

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
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => '1', setItem() {} } });   // opening already seen
  t.mock.method(globalThis, 'setTimeout', () => 0);  // skip delayed UI hints
  await import('../js/main.js?' + encodeURIComponent(t.name));
  await events.click();
  const capy = window.CAPY, game = capy.game, mist = capy.world.mist, p = capy.player.group.position;
  const key = (code, down) => events[down ? 'keydown' : 'keyup']({ code });
  const face = (q) => capy.setCam(Math.atan2(p.x - q.x, p.z - q.z));
  let time = 0;
  const tick = (dt = 0.05) => capy.tick(dt, time += dt);
  const recruit = (kind) => {
    const c = game.critters.find((x) => x.cfg.kind === kind && x.state === 'waiting');
    c.cr.group.position.copy(p);
    game._recruitCritter(c, time, capy.player.group);
    for (let i = 0; i < 20; i++) tick();
  };
  const follow = () => {        // walk the winding path, then a few steps up onto the isle
    const way = Array.from({ length: 19 }, (_, i) => pathPoint(0.1 + i * 0.05));
    way.push({ x: MIST_ISLE.x * 0.95, z: MIST_ISLE.z * 0.95 });
    key('KeyW', true);
    for (const q of way) {
      for (let n = 0; n < 40 && Math.hypot(q.x - p.x, q.z - p.z) > 0.7; n++) { face(q); tick(); }
    }
    key('KeyW', false);
  };
  return { capy, game, mist, p, key, face, tick, recruit, follow };
}

test('without a songbird, no hurry or hopping gets you through the mist', async (t) => {
  const { capy, game, mist, p, key, face, tick } = await setup(t);
  for (let a = 0; a < 6.28; a += 0.8) {
    capy.teleport(MIST_ISLE.x + Math.cos(a) * (MIST_R + 2), MIST_ISLE.z + Math.sin(a) * (MIST_R + 2));
    key('KeyW', true);
    let turned = false;
    for (let i = 0; i < 160; i++) {
      game.boostUntil = 1e9;
      if (i % 3 === 0) { key('KeyQ', true); key('KeyQ', false); }
      face(MIST_ISLE);
      tick();
      turned ||= game.lost;
      assert.ok(mist.dist(p) > MIST_R - 9.01);
    }
    key('KeyW', false);
    assert.ok(turned);
    for (let i = 0; i < 100; i++) tick();
    assert.ok(!game.lost && mist.dist(p) > MIST_R);      // always let go again, out in the clear
  }
});

test('the forced retreat through the mist can pass the parade', async (t) => {
  const { capy, game, mist, p, key, tick } = await setup(t);
  capy.teleport(MIST_ISLE.x, MIST_ISLE.z + MIST_R + 2);
  capy.setCam(0);
  for (const id of ['tapir', 'caiman']) {
    const friend = game.friends.find(f => f.cfg.id === id);
    friend.state = 'following';
    game.followers.push(friend);
    friend.cr.group.position.copy(p).z += 3 * game.followers.length;
  }

  key('KeyW', true);
  for (let i = 0; i < 60 && !game.lost; i++) tick();
  key('KeyW', false);
  assert.ok(game.lost);
  for (let i = 0; i < 100 && game.lost; i++) tick();
  assert.ok(!game.lost && mist.dist(p) > MIST_R);
});

test('a turtle is no guide, a songbird is, and reaching the isle lifts the mist', async (t) => {
  const { capy, game, mist, p, tick, recruit, follow } = await setup(t);
  const start = pathPoint(0.1);
  capy.teleport(start.x, start.z);
  recruit('turtle');
  follow();
  assert.equal(mist.state, 'thick');
  for (let i = 0; i < 100; i++) tick();
  capy.teleport(start.x, start.z);
  recruit('songbird');
  follow();
  assert.ok(mist.dist(p) < 9);
  assert.ok(!capy.player.swimming);
  for (let i = 0; i < 140; i++) tick();
  assert.equal(mist.state, 'gone');
});

test('the mist lifts by itself after the finale', async (t) => {
  const { game, mist, tick } = await setup(t);
  game._startFinale();
  for (let i = 0; i < 140; i++) tick();
  assert.equal(mist.state, 'gone');
});
