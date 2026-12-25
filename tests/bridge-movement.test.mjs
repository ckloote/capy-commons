// Run with node tests/bridge-movement.test.mjs (Node 22.15+).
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
const { LOOKOUT } = await import('../js/world.js');

async function setup(t) {
  const events = {};
  const addEventListener = (type, fn) => { events[type] = fn; };
  const ctx = { fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
  const el = () => ({ addEventListener, appendChild() {}, getContext: () => ctx,
    classList: { add() {}, remove() {}, toggle() {} }, style: {} });
  globalThis.document = { createElement: el, getElementById: el };
  globalThis.window = { addEventListener, innerWidth: 900, innerHeight: 600, devicePixelRatio: 1 };
  globalThis.requestAnimationFrame = () => {};
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => '1', setItem() {} } });   // opening already seen
  t.mock.method(globalThis, 'setTimeout', () => 0);  // skip delayed UI hints
  await import('../js/main.js?' + encodeURIComponent(t.name));
  await events.click();
  const capy = window.CAPY, bridge = capy.world.bridge, p = capy.player.group.position;
  const key = (code, down) => events[down ? 'keydown' : 'keyup']({ code });
  let time = 0;
  const tick = (dt = 1 / 60) => capy.tick(dt, time += dt);
  capy.setCam(Math.atan2(bridge.a.x - bridge.b.x, bridge.a.z - bridge.b.z));
  return { capy, bridge, p, key, tick };
}

test('repeated squeaks cannot lift a swimmer onto Lookout Rock', async (t) => {
  const { capy, p, key, tick } = await setup(t);
  capy.teleport(LOOKOUT.x + LOOKOUT.R + 1.9, LOOKOUT.z);
  capy.setCam(Math.PI / 2);
  key('KeyW', true);
  for (let i = 0; i < 60; i++) {
    if (i % 12 === 0) { key('KeyQ', true); key('KeyQ', false); }
    tick();
    assert.ok(p.x >= LOOKOUT.x + LOOKOUT.R + 1.9 - 1e-6);
    assert.ok(capy.player.swimming);
  }
});

test('a boosted sideways step stays inside either rail at 20 fps', async (t) => {
  const { capy, bridge, p, key, tick } = await setup(t);
  bridge.release();
  bridge.update(2, 2);
  capy.game.boostUntil = 10;
  for (const code of ['KeyA', 'KeyD']) {
    p.copy(bridge.a).lerp(bridge.b, 0.5);
    key(code, true);
    for (let i = 0; i < 5; i++) {
      tick(0.05);
      assert.ok(Math.abs(bridge._local(p.x, p.z).w) <= 0.500001);
      assert.ok(!capy.player.swimming);
    }
    key(code, false);
  }
});

test('turning back halfway across the log lets the player pass Tobi', async (t) => {
  const { capy, bridge, p, key, tick } = await setup(t);
  bridge.release();
  bridge.update(2, 2);
  const tobi = capy.game.friends.find(f => f.cfg.id === 'tapir');
  tobi.state = 'following';
  tobi.cr.group.position.copy(bridge.plate);
  capy.game.followers.push(tobi);
  p.copy(bridge.a);
  key('KeyW', true);
  for (let i = 0; i < 60; i++) tick();
  key('KeyW', false);
  for (let i = 0; i < 90; i++) tick();
  const pos = tobi.cr.group.position;
  assert.ok(bridge.deckAt(pos.x, pos.z, pos.y) !== null);
  key('KeyS', true);
  for (let i = 0; i < 80; i++) tick();
  assert.ok(bridge._local(p.x, p.z).s < 0);
  assert.ok(!capy.player.swimming);
});

test('walkers can leave both ends and swimmers can pass below the rails', async (t) => {
  const { capy, bridge, p, key, tick } = await setup(t);
  bridge.release();
  bridge.update(2, 2);
  p.copy(bridge.a);
  for (const code of ['KeyW', 'KeyS']) {
    key(code, true);
    const frames = code === 'KeyW' ? 45 : 50;
    for (let i = 0; i < frames; i++) {
      tick(0.05);
      assert.ok(!capy.player.swimming);
    }
    key(code, false);
    const { s } = bridge._local(p.x, p.z);
    assert.ok(code === 'KeyW' ? s > bridge.len : s < 0);
  }

  p.copy(bridge.a).lerp(bridge.b, 0.5).setY(-capy.player.swimSink);
  key('KeyD', true);
  for (let i = 0; i < 8; i++) {
    tick(0.05);
    assert.ok(capy.player.swimming);
  }
  assert.ok(Math.abs(bridge._local(p.x, p.z).w) > 1);
});
