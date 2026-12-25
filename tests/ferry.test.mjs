// Run with node tests/ferry.test.mjs (Node 22.15+).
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
const { createWorld, islandAt, SEA_R } = await import('../js/world.js');
const { SeaRoutes } = await import('../js/ferry.js');
const { Game } = await import('../js/game.js');
const ctx = { fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document = {
  createElement: () => ({ getContext: () => ctx, appendChild() {} }),
  getElementById: () => ({ classList: { add() {}, remove() {} }, appendChild() {} }),
};
const textures = new Proxy({}, { get: () => new THREE.Texture() });
const routes = new SeaRoutes(createWorld(new THREE.Scene(), textures));

function setup(px, pz, dx, dz) {
  const game = new Game(new THREE.Scene(), textures, { splash() {}, friendJoin() {} });
  game.routes = routes;
  game.player = { group: new THREE.Group() };
  game.player.group.position.set(px, 0, pz);
  game.playerSwimming = true;
  game.dolphin.state = 'free';
  game.dolphin.cr.group.position.set(dx, 0, dz);
  return game;
}

test('the Commons ferry passes the western islet and lands at home', () => {
  const game = setup(-76, -22, -76, -22);
  const player = game.player.group;
  game.ferryOffer = routes.stops.find(s => s.island.id === 'home');
  assert.ok(game._startFerry(0));
  for (let i = 0; i < 900 && game.ferry; i++) game.ferryMove(1 / 30, i / 30, player);
  assert.equal(game.ferry, null);
  assert.equal(islandAt(player.position.x, player.position.z)?.id, 'home');
});

// Cover both starting a nearby call and continuing a longer call past the islet.
for (const x of [-80, -84]) {
  test(`a squeak brings the dolphin around the western islet from x=${x}`, () => {
    const game = setup(-68, -16, x, -16);
    const player = game.player.group;
    game._callDolphin(player, 0);
    for (let i = 0; i < 180 && !game.dolphinTow; i++) game._updateDolphin(1 / 30, i / 30, player);
    assert.ok(game.dolphinTow);
  });
}

test('boarding and immediately hopping off stays inside the playable sea', () => {
  const game = setup(149.9, -1.7, 148, 0);
  const player = game.player.group;
  player.rotation.y = Math.PI / 2;
  for (let i = 0; i < 60; i++) game._updateDolphin(1 / 30, i / 30, player);
  assert.ok(game.ferryOffer);
  assert.ok(game._startFerry(2));
  game._endFerry(2, false);
  assert.ok(Math.hypot(player.position.x, player.position.z) < SEA_R);
});
