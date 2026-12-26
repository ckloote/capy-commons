// main.js — bootstrap, player controller, camera, render loop
import * as THREE from 'three';
import { createWorld, heightAt, MIST_ISLE, SEA_R } from './world.js';
import { makeCapybara } from './creatures.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Game, toast } from './game.js';
import { Legend, legendSeen, markLegendSeen } from './legend.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- texture loading ----------
const NAMES = ['grass', 'path', 'water', 'bark', 'canopy', 'stone', 'petals',
  'fur_capy', 'fur_dark', 'fur_otter', 'fur_ocelot', 'feathers_heron', 'feathers_duck', 'scales',
  'travertine', 'mud', 'rice.png', 'lilypad.png', 'riverstones'];
const loader = new THREE.TextureLoader();
const T = {};
const texturesReady = Promise.all(NAMES.map((n) => new Promise((res, rej) => {
  const file = n.includes('.') ? n : `${n}.jpg`;   // cut-outs with alpha are .png
  loader.load(`assets/textures/${file}`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    T[n.split('.')[0]] = tex; res();
  }, undefined, rej);
})));

// ---------- state ----------
let world, game, player, input;
const sound = new Sound();
let started = false;
let camYaw = Math.PI;         // behind the capy facing north (-z)
let camPitch = 0.42;
let camDist = 8.5;
let hopY = 0, hopV = 0;
let wasSwimming = false;
let rippleTimer = 0;
let camIdle = 0;     // seconds since the camera was last dragged
let napping = false;
let napZZZTimer = 0, snoreTimer = 0, napZoom = 0;
let wander = null;   // { target, t } during the zen-zero stroll
let legend = null;   // the opening, while it plays
let frozen = false;  // test hook: stop the rAF game step so a script can drive a fixed clock
const clock = new THREE.Clock();

function buildGame() {
  world = createWorld(scene, T);
  game = new Game(scene, T, sound);
  game.world = world;

  player = makeCapybara(T);
  player.group.position.set(0, heightAt(0, 0), 4);
  scene.add(player.group);
  game.player = player;   // riders need the capybara's head/back anchors

  input = new Input(canvas);
  // debug/test hooks
  window.CAPY = {
    scene, camera, game, world,
    get player() { return player; },
    teleport(x, z) { player.group.position.set(x, Math.max(heightAt(x, z), 0), z); },
    heightAt,
    setCam(yaw, pitch, dist) { camYaw = yaw; if (pitch !== undefined) camPitch = pitch; if (dist !== undefined) camDist = dist; },
    get legend() { return legend; },
    freeze(on = true) { frozen = on; },
    tick: (dt, t) => step(dt, t),
    get napping() { return napping; },
    set napping(v) { napping = v; },
  };
  animate();
}

// ---------- player + camera ----------
const camTarget = new THREE.Vector3();
const curTmp = { x: 0, z: 0 };
const camPos = new THREE.Vector3();

function step(dt, t) {
  if (legend) { legendStep(dt, t); return; }
  const g = player.group;
  let mv = input.moveVec();

  // zen hit zero → the capybara wanders off to collect itself (no punishment)
  if (!wander && !game.ferry && game.zen <= 0) {
    napping = false;
    document.getElementById('btn-nap').classList.remove('napping');
    const spots = world.calmSpots.slice();   // spawn, the spring, and one per neighbour island
    spots.sort((a, b) =>
      Math.hypot(g.position.x - a.x, g.position.z - a.z) -
      Math.hypot(g.position.x - b.x, g.position.z - b.z));
    wander = { target: spots[0], t: 0 };
    game.wanderingOff = true;
    document.getElementById('vignette').style.opacity = 1;
    toast('Too much. You wander off to collect yourself… 🍃', 4200);
  }
  if (wander) {
    wander.t += dt;
    const dx = wander.target.x - g.position.x, dz = wander.target.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 2.5 && wander.t < 6) {
      // autopilot expressed in camera space, since movement below is camera-relative
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const fx = -sin, fz = -cos, rx = cos, rz = -sin;
      mv = { y: (dx * fx + dz * fz) / dist, x: (dx * rx + dz * rz) / dist, len: 0.7 };
    } else {
      wander = null;
      game.wanderingOff = false;
      game.zen = 55;
      sound.relief();
      document.getElementById('vignette').style.opacity = 0;
      toast('A deep breath. The wetland is still here. 🌿', 3600);
      mv = { x: 0, y: 0, len: 0 };
    }
    input.takeAction(); input.takeSqueak(); input.takeNap(); // ignore inputs mid-stroll
  }

  // lost in the mist: your paws carry you straight back out of it
  if (game.lost && !wander) {
    const dx = g.position.x - MIST_ISLE.x, dz = g.position.z - MIST_ISLE.z, d = Math.hypot(dx, dz) || 1;
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    mv = { x: (dx * cos - dz * sin) / d, y: (-dx * sin - dz * cos) / d, len: 1 };
    input.takeAction(); input.takeSqueak(); input.takeNap();
  }

  // riding the dolphin: it does the swimming, you hold on
  const riding = !!game.ferry;
  if (riding) { mv = { x: 0, y: 0, len: 0 }; input.takeNap(); }

  // nap toggle
  if (!wander && input.takeNap()) {
    sound.start();
    napping = !napping;
    document.getElementById('btn-nap').classList.toggle('napping', napping);
  }
  if (napping && mv.len > 0.1) {
    napping = false;
    document.getElementById('btn-nap').classList.remove('napping');
  }

  const boost = t < game.boostUntil;
  // The last frame's rendered hop must not lift a swimmer onto the log or cliff.
  const feetY = g.position.y - hopY;
  const h = world.groundAt(g.position.x, g.position.z, feetY);
  const swimming = -h >= player.swimSink;
  const wading = !swimming && h < -0.02;
  // swimming beside the freed dolphin is much faster
  let speed = (swimming ? 4.2 * (game.dolphinTow ? 1.8 : 1) : wading ? 5 : 6) * (boost ? 1.55 : 1);

  let moving = false;
  if (mv.len > 0.05) {
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    // camera-relative: forward = away from camera
    const fx = -sin, fz = -cos;
    const rx = cos, rz = -sin;
    let dx = fx * mv.y + rx * mv.x;
    let dz = fz * mv.y + rz * mv.x;
    const len = Math.hypot(dx, dz);
    if (len > 0) { dx /= len; dz /= len; }
    let nx = g.position.x + dx * speed * mv.len * dt;
    let nz = g.position.z + dz * speed * mv.len * dt;
    const solid = world.collide(nx, nz, 0.55, feetY, g.position);
    nx = solid.x; nz = solid.z;
    if (Math.hypot(nx, nz) < SEA_R) {
      g.position.x = nx; g.position.z = nz;
    }
    const targetRot = Math.atan2(dx, dz);
    let diff = targetRot - g.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    g.rotation.y += diff * Math.min(1, dt * 10);
    moving = true;
  }

  // the river current carries you downstream (swimming against it still wins)
  if (!riding) {
    const cur = world.currentAt(g.position.x, g.position.z, curTmp);
    if (cur.x || cur.z) {
      const nx = g.position.x + cur.x * dt, nz = g.position.z + cur.z * dt;
      if (Math.hypot(nx, nz) < SEA_R) { g.position.x = nx; g.position.z = nz; }
      game.inCurrent = Math.hypot(cur.x, cur.z);
    } else game.inCurrent = 0;
  } else game.inCurrent = 0;

  // dynamic bodies are solid too: no phasing through the ocelot or friends
  if (!riding) {
    const sep = game.separate(g.position.x, g.position.z, 0.5, player, feetY);
    const re = world.collide(sep.x, sep.z, 0.55, feetY, g.position);
    g.position.x = re.x; g.position.z = re.z;
  }

  // hop physics
  if (hopV !== 0 || hopY > 0) {
    hopY += hopV * dt; hopV -= 22 * dt;
    if (hopY <= 0) { hopY = 0; hopV = 0; }
  }

  if (riding) game.ferryMove(dt, t, g);

  // same rule as the parade: wade on the floor while shallow, float once deep
  const h2 = world.groundAt(g.position.x, g.position.z, feetY);
  const aboard = !!game.ferry;   // false on the frame you hop off
  const nowSwimming = !aboard && -h2 >= player.swimSink;
  if (nowSwimming && !wasSwimming) {
    sound.splash();
    game.particles.burst('💧', g.position.clone().add(new THREE.Vector3(0, 0.6, 0)), { count: 6, size: 0.35, up: 2 });
  }
  wasSwimming = nowSwimming;
  if (nowSwimming && napping) {
    napping = false;
    document.getElementById('btn-nap').classList.remove('napping');
  }
  if (h2 < -0.02 && !aboard) {
    rippleTimer -= dt;
    if (rippleTimer <= 0) {
      game.spawnRipple(g.position.x, g.position.z, nowSwimming ? 1 : 0.7);
      rippleTimer = moving ? 0.45 : 1.1;
    }
  }
  if (!aboard) g.position.y = (nowSwimming ? -player.swimSink : h2) + hopY - (napping ? 0.22 : 0);
  player.swimming = nowSwimming;
  player.update(dt, t, moving);
  // hide leg churn while swimming; tuck legs into the loaf while napping
  for (const L of player.legs) L.visible = !nowSwimming && !napping && !aboard;
  player.shadow.visible = h2 >= 0;
  if (napping) {
    player.head.rotation.x = 0.32;    // chin down, eyes soft
    napZZZTimer -= dt;
    if (napZZZTimer <= 0) {
      napZZZTimer = 1.7;
      game.particles.burst('💤', g.position.clone().add(new THREE.Vector3(0.35, 1.05, 0.3)),
        { count: 1, size: 0.42, up: 0.8, speed: 0.2, life: 1.7, gravity: 0.35, spread: 0.2 });
    }
    snoreTimer -= dt;
    if (snoreTimer <= 0) { snoreTimer = 2.7; sound.snore(); }
  }

  // actions
  if (input.takeAction()) {
    sound.start();
    if (napping) {
      napping = false;
      document.getElementById('btn-nap').classList.remove('napping');
    }
    const consumed = game.tryAction(g.position, t);
    if (!consumed) doSqueak(t);
  }
  if (input.takeSqueak()) { sound.start(); doSqueak(t); }

  // camera
  const d = input.takeCamDeltas();
  camYaw -= d.yaw;
  // on the ferry the camera drifts round behind you, unless you're looking about
  camIdle = d.yaw ? 0 : camIdle + dt;
  if (aboard && camIdle > 1.2) {
    let diff = g.rotation.y + Math.PI - camYaw;
    diff -= Math.round(diff / (Math.PI * 2)) * Math.PI * 2;
    camYaw += diff * Math.min(1, dt * 0.9);
  }
  camPitch = Math.max(0.12, Math.min(1.25, camPitch + d.pitch));
  camDist = Math.max(4.5, Math.min(16, camDist + d.zoom));

  napZoom += ((napping ? 2.8 : 0) - napZoom) * Math.min(1, dt * 1.2);
  const cd = camDist + napZoom;
  camTarget.set(g.position.x, g.position.y + 1.1, g.position.z);
  camPos.set(
    camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * cd,
    camTarget.y + Math.sin(camPitch) * cd,
    camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * cd
  );
  const minY = Math.max(heightAt(camPos.x, camPos.z) + 0.6, 0.6);
  if (camPos.y < minY) camPos.y = minY;
  camera.position.lerp(camPos, Math.min(1, dt * 7));
  camera.lookAt(camTarget);

  game.napping = napping;
  game.playerSwimming = nowSwimming;
  game.look.x = -Math.sin(camYaw); game.look.z = -Math.cos(camYaw);
  game.update(dt, t, g, moving || aboard, camera);
  world.update(dt, t);
}

// ---------- the opening ----------
const legendEl = document.getElementById('legend');
const legendText = document.getElementById('legend-text');
const legendVeil = document.getElementById('legend-veil');
const legendSkip = document.getElementById('legend-skip');
let legendLine = '';

function legendKey(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
  if (e.code === 'Escape') legend.skip();
  // Enter or Space on the Skip button presses it
  else if (e.target !== legendSkip || (e.code !== 'Enter' && e.code !== 'Space')) legend.next();
}

function startLegend() {
  const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  legend = new Legend(player.group, { still });
  legendLine = '';
  legendEl.classList.add('show');
  window.addEventListener('keydown', legendKey);
  legendEl.onclick = (e) => { if (e.target === legendSkip) legend.skip(); else legend.next(); };
  game.update(0, clock.elapsedTime, player.group, false, camera);   // put everything in its place
}

function legendStep(dt, t) {
  legend.update(dt, camera);
  // asleep the whole time, as it turns out
  const g = player.group;
  g.position.y = heightAt(g.position.x, g.position.z) - 0.22;
  player.update(dt, t, false);
  for (const L of player.legs) L.visible = false;
  player.head.rotation.x = 0.32;
  if (legend.scene.text === '…Zzz.' && (napZZZTimer -= dt) <= 0) {
    napZZZTimer = 1.5;
    sound.snore();
    game.particles.burst('💤', g.position.clone().add(new THREE.Vector3(0.35, 1.05, 0.3)),
      { count: 1, size: 0.42, up: 0.8, speed: 0.2, life: 1.7, gravity: 0.35, spread: 0.2 });
  }
  game.particles.update(dt);
  for (const f of [...game.friends, ...game.critters]) f.cr.update(dt, t, false);
  world.update(dt, t);
  if (legend.done) { endLegend(); return; }
  if (legend.scene.text !== legendLine) legendText.textContent = legendLine = legend.scene.text;
  const veil = legend.veil;
  legendVeil.style.opacity = veil.toFixed(2);
  legendText.style.opacity = (1 - veil).toFixed(2);
}

function endLegend() {
  legend = null;
  markLegendSeen();
  legendEl.classList.remove('show');
  window.removeEventListener('keydown', legendKey);
  // whatever was pressed to turn the page isn't meant for the game
  input.takeAction(); input.takeSqueak(); input.takeNap(); input.takeCamDeltas();
  napZZZTimer = 0;
  hopV = 4;                 // up you get
  sound.squeak();
  startPlaying();
}

function doSqueak(t) {
  if (hopY === 0) hopV = 5.5;
  game.squeak(player.group, t);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (started && !frozen) step(dt, t);
  renderer.render(scene, camera);
}

// ---------- boot ----------
const beginBtn = document.getElementById('begin-btn');
const note = document.getElementById('loading-note');
const legendBtn = document.getElementById('legend-btn');

async function begin(withLegend) {
  beginBtn.disabled = legendBtn.disabled = true;
  note.textContent = 'Waking the wetland…';
  try {
    await texturesReady;
  } catch (e) {
    note.textContent = 'Some textures failed to load — starting anyway.';
  }
  if (!world) buildGame();
  sound.start();
  if (withLegend) startLegend();
  document.getElementById('title-screen').classList.add('hidden');
  started = true;
  if (!withLegend) startPlaying();
}

function startPlaying() {
  document.getElementById('hud').classList.remove('hidden');
  setTimeout(() => {
    toast('Find the eight friends of the commons and lead them to the glowing grove in the north. 🌿', 6500);
  }, 800);
  setTimeout(() => {
    if (game && game.followers.length === 0) {
      toast(navigator.maxTouchPoints > 0
        ? 'Drag left side to walk · drag right to look · 🐾 interact · 🎵 squeak · 💤 nap'
        : 'WASD to walk · drag to look · E to interact · Q to squeak · Z to nap', 7000);
    }
  }, 9000);
}

// the first time, Begin tells the legend; after that it's there if you ask
if (legendSeen()) legendBtn.classList.add('show');
legendBtn.addEventListener('click', () => begin(true));
beginBtn.addEventListener('click', () => begin(!legendSeen()));
