// main.js — boot, fixed-step loop, juice, sound.
// Juice attaches to discrete events (game-feel): the world emits events, this
// file turns them into particles, shake, flash and sound — the simulation
// itself never changes. Shake writes a camera offset only; hit-stop is not
// used (point-and-click has no impacts to freeze).

import { FIELD, STEP, JUICE } from './config.js';
import { freshState, SCREEN_PLAY, SCREEN_END } from './world.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = freshState();
let shotMode = null;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  shotMode = shot;
  // stageShot decides the screen (start/play stay in play; end is the dawn
  // screen) — do not override it here.
  const staged = stageShot(shot, state);
  state.screen = staged.screen;
}

// --- Sound (WebAudio, no assets) -------------------------------------------
let audioCtx = null;
function beep(freq, dur, type = 'sine', gain = 0.12) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration; never break the game */ }
}
function chord() {
  beep(523.25, 0.7, 'sine', 0.1);
  setTimeout(() => beep(659.25, 0.7, 'sine', 0.1), 90);
  setTimeout(() => beep(783.99, 1.1, 'sine', 0.12), 180);
}

// --- Juice ------------------------------------------------------------------
function spawnParticles(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      size: 2 + Math.random() * 3.5,
      color: color || '#f2c94c',
      life: 0.5 + Math.random() * 0.5, maxLife: 1,
    });
  }
}

function feedback(action, id) {
  if (action === 'relight') {
    const j = JUICE.relight;
    state.trauma = Math.min(1, state.trauma + j.trauma);
    state.flash = 1;
    spawnParticles(640, 300, j.particles, '#fff3c4');
    chord();
    // The end screen follows the flash.
    setTimeout(() => { state.screen = SCREEN_END; }, 1600);
    return;
  }
  if (action === 'click' || action === 'examine') {
    state.trauma = Math.min(1, state.trauma + JUICE.click.trauma);
    const spots = { telescope: [1015, 235], logbook: [300, 470], lamp: [640, 300] };
    const s = spots[id];
    if (s) spawnParticles(s[0], s[1], JUICE.click.particles);
    beep(660, 0.08, 'triangle', 0.08);
    return;
  }
  if (action === 'select' || action === 'read') {
    state.trauma = Math.min(1, state.trauma + JUICE.pickup.trauma);
    spawnParticles(880, 600, JUICE.pickup.particles);
    beep(880, 0.1, 'sine', 0.08);
  }
}

function drainEvents() {
  for (const ev of state.events) {
    if (ev.type === 'click') feedback('click', ev.id);
    else if (ev.type === 'select' || ev.type === 'read') feedback(ev.type);
    else if (ev.type === 'relight') feedback('relight');
    else if (ev.type === 'start') beep(440, 0.15, 'sine', 0.08);
    else if (ev.type === 'clue') {
      statusEl.textContent = `Clue ${ev.total} of 3 found. ${state.dialogue.text}`;
    }
    if (ev.type === 'dialogue') {
      statusEl.textContent = `${ev.speaker}: ${state.dialogue.text}`;
    }
  }
  state.events.length = 0;
}

// --- Loop -------------------------------------------------------------------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

bindInput(canvas, state, (action, id) => {
  if (action === 'restart' && state.screen === SCREEN_PLAY) {
    const keep = state.startedAt;
    Object.assign(state, freshState(), { screen: SCREEN_PLAY, startedAt: keep });
    return;
  }
  feedback(action, id);
});

let t = 0;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  render(ctx, state, t, dt);
  drainEvents();
  requestAnimationFrame(frame);
}

function step(dt) {
  t += dt;
  // Trauma decay (real time; game-feel).
  if (state.trauma > 0) state.trauma = Math.max(0, state.trauma - JUICE.shakeDecay * dt);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt / JUICE.relight.flashSeconds);
  if (state.lampLit && state.beamSweep < 1) state.beamSweep = Math.min(1, state.beamSweep + dt * 0.25);
  // Particles.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
  }
  // The storm clock only advances on play.
  if (state.screen === SCREEN_PLAY && !state.lampLit) {
    // 1 real second = 1 game minute of dread (slow burn, not a timer fail).
    state._clockAcc = (state._clockAcc || 0) + dt;
    if (state._clockAcc >= 60) { state._clockAcc = 0; state.clockMinutes += 1; }
  }
}

statusEl.textContent = "The Lighthouse Keeper's Last Night — click to begin.";
requestAnimationFrame(frame);
