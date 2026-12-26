// Granny Yuzu: what she says, and when.  node --test tests/elder.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ELDER, Elder, hints, homeLine, wayTo } from '../js/elder.js';

const start = { finale: false, homed: 0, begun: false, who: null, zen: 70, waiting: { name: 'Rio', x: -20, z: 26 } };

test('teaches one thing at a time, and does not start over', () => {
  const E = new Elder();
  assert.equal(E.update(0, true, start), true);
  assert.match(E.line, /wandered off/);
  assert.equal(E.update(5, true, start), false);
  assert.equal(E.update(8, true, start), true);
  assert.match(E.line, /Tobi/);
  E.update(9, false, start);
  E.update(10, true, start);
  assert.match(E.line, /Tobi/);
});

test('says well done once, then just where to go', () => {
  const E = new Elder(), s = { ...start, begun: true, who: 'Pip' };
  E.update(0, true, s);
  assert.match(E.line, /^There, you see\? Now walk Pip/);
  E.update(1, false, s);
  E.update(2, true, s);
  assert.match(E.line, /^Now walk Pip/);
  // the friend is trotting to their stone: nobody is with you, but nobody is home yet
  E.update(3, true, { ...s, who: null });
  assert.doesNotMatch(E.line, /Tobi|wandered off/);
  E.update(4, true, { ...s, who: null, homed: 1 });
  assert.match(E.line, /^One stone awake, seven to go/);
});

test('hints only cover what is left, most pressing first', () => {
  const all = hints({ ...start, zen: 20, mist: true, reeds: true, hana: true, bill: true, log: true });
  assert.equal(all.length, 7);
  assert.match(all[0], /frazzled/);
  assert.match(all[3], /Rio is still out there, dear\. Look to the southwest/);
  assert.deepEqual(hints({ zen: 70, waiting: null }), ['You’ve seen more than I ever did. Sit with me a while.']);
});

test('counts and compass points', () => {
  assert.match(homeLine(2), /^Two stones awake, six to go/);
  assert.equal(wayTo(ELDER.x, ELDER.z - 10), 'north');
  assert.equal(wayTo(ELDER.x + 10, ELDER.z), 'east');
  assert.equal(wayTo(ELDER.x - 10, ELDER.z + 10), 'southwest');
  assert.equal(wayTo(ELDER.x - 10, ELDER.z - 0.01), 'west');
});
