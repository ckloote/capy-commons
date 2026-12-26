// Run with node tests/legend.test.mjs (Node 22.15+).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const three = new URL('../lib/three.module.min.js', import.meta.url).href;
registerHooks({
  resolve(name, context, next) { return next(name === 'three' ? three : name, context); },
});
const THREE = await import(three);
const { Legend, SCENES, legendSeen, markLegendSeen } = await import('../js/legend.js');
const { heightAt } = await import('../js/world.js');

const setup = (opt) => {
  const sleeper = new THREE.Group();
  sleeper.position.set(0, heightAt(0, 4), 4);
  return { legend: new Legend(sleeper, opt), camera: new THREE.PerspectiveCamera(58, 1.5) };
};

test('left alone, it plays every scene in about 25 seconds and ends', () => {
  const { legend, camera } = setup();
  const seen = new Set();
  let time = 0;
  for (; time < 60 && !legend.done; time += 0.05) {
    seen.add(legend.i);
    legend.update(0.05, camera);
    assert.ok(camera.position.toArray().every(Number.isFinite));
    assert.ok(camera.position.y > heightAt(camera.position.x, camera.position.z) + 0.5, 'camera above ground');
  }
  assert.equal(seen.size, SCENES.length);
  assert.ok(time > 22 && time < 28, `${time}`);
});

test('a tap turns one page, a double tap on Begin turns none, skip ends it', () => {
  const { legend, camera } = setup();
  legend.next();
  assert.equal(legend.i, 0);
  legend.update(0.5, camera);
  legend.next();
  assert.equal(legend.i, 1);
  for (let i = 0; i < SCENES.length + 3; i++) legend.next();
  assert.ok(legend.done);
  assert.ok(legend.scene, 'still has a scene to draw');
  const other = setup().legend;
  other.skip();
  assert.ok(other.done);
});

test('with reduced motion the camera holds still within a scene', () => {
  const { legend, camera } = setup({ still: true });
  legend.update(0.1, camera);
  const at = camera.position.clone();
  for (let i = 0; i < 20; i++) legend.update(0.1, camera);
  assert.equal(legend.i, 0);
  assert.ok(camera.position.distanceTo(at) < 1e-9);
});

test('it is remembered, and blocked storage does no harm', () => {
  const store = {};
  const set = (value) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...value });
  set({ value: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  assert.equal(legendSeen(), false);
  markLegendSeen();
  assert.equal(legendSeen(), true);
  set({ get() { throw new Error('blocked'); } });
  markLegendSeen();
  assert.equal(legendSeen(), false);
});
