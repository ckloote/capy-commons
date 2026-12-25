// Run with node tests/bridge.test.mjs (Node 22.15+).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from '../lib/three.module.min.js';

// Mirror the browser's import map and run the real terrain and game logic without a renderer.
registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return next(new URL('../lib/three.module.min.js', import.meta.url).href, context);
    return next(name, context);
  },
});
const { createWorld, LOOKOUT } = await import('../js/world.js');
const { Game } = await import('../js/game.js');
const ctx = { fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, getContext: () => ctx, style: {} });
globalThis.document = { createElement: el, getElementById: el };
const textures = new Proxy({}, { get: () => new THREE.Texture() });
const sound = new Proxy({}, { get: () => () => {} });

// a game with the capybara and `friends` followers standing on the plate
function setup(friends) {
  const game = new Game(new THREE.Scene(), textures, sound);
  game.world = createWorld(new THREE.Scene(), textures);
  const player = new THREE.Group(), P = game.world.bridge.plate;
  player.position.set(P.x, P.y, P.z);
  for (const f of game.friends.slice(0, friends)) {
    f.state = 'following';
    f.cr.group.position.set(P.x, P.y, P.z);
    game.followers.push(f);
  }
  const wait = (s) => { for (let i = 0; i < s * 30; i++) game._updateBridge(1 / 30, i / 30, player, false); };
  return { game, bridge: game.world.bridge, wait };
}
const mid = (B) => ({ x: (B.a.x + B.b.x) / 2, z: (B.a.z + B.b.z) / 2 });

test('five animals are too light for the plate, six bring the log down', () => {
  const few = setup(4);
  few.wait(5);
  assert.equal(few.bridge.state, 'up');
  const enough = setup(5);
  enough.wait(5);
  assert.equal(enough.bridge.state, 'down');
});

test('once everyone is home, the capybara alone is enough', () => {
  const { game, bridge, wait } = setup(0);
  game.finaleStarted = true;
  wait(5);
  assert.equal(bridge.state, 'down');
});

test('the log carries walkers, not swimmers below it, and only once it is down', () => {
  const { bridge, wait } = setup(5), { x, z } = mid(bridge);
  assert.ok(bridge.groundAt(x, z, 2.5) < -1);
  wait(5);
  assert.ok(bridge.groundAt(x, z, 2.5) > 1.5);
  assert.ok(bridge.groundAt(x, z, -0.45) < -1);
});

test('the cliffs keep swimmers out and walkers in', () => {
  const { game } = setup(0);
  for (let a = 0; a < 6.28; a += 0.2) {
    const at = (r) => [LOOKOUT.x + Math.cos(a) * r, LOOKOUT.z + Math.sin(a) * r];
    const from = (p) => Math.hypot(p.x - LOOKOUT.x, p.z - LOOKOUT.z);
    assert.ok(from(game.world.collide(...at(LOOKOUT.R + 1), 0.55, -0.45)) > LOOKOUT.R + 1.5);
    assert.ok(from(game.world.collide(...at(LOOKOUT.R + 0.1), 0.55, LOOKOUT.top)) < LOOKOUT.R);
  }
});
