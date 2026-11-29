/**
 * main.js — boot and the main loop for Lullock: Moon-Dial.
 *
 * One job: wire the pieces together. It owns the canvas loop, reads
 * the player's touches (click a ring to choose it, arrow keys or the
 * soft buttons or a drag to turn it), tells the session how the
 * settling is going, and hands render.js the brightness, the chosen
 * ring and the breathing halo for every frame. The rules of the
 * puzzle live in rings.js, the dimming in session.js, the sound in
 * audio.js, and the painting in render.js.
 */

import { allAligned, beginTurn, countAligned, createRings, currentSteps, decayGlow } from './rings.js';
import { applyPose, beginBreathing, breathAt, brightnessAt, createSession, demoPoseName, DEMO_POSES, noteAlignedShare } from './session.js';
import { createSoundscape } from './audio.js';
import { DIAL, drawScene } from './render.js';

const canvas = document.getElementById('dial');
const ctx = canvas.getContext('2d');
const hintEl = document.getElementById('hint');
const breathEl = document.getElementById('breath-word');

const poseName = demoPoseName();
const bootTime = performance.now();
const startOffsets = poseName ? DEMO_POSES[poseName].offsets : [];
const rings = createRings(startOffsets);
const session = createSession(bootTime);
if (poseName) applyPose(session, DEMO_POSES[poseName], bootTime);
const soundscape = createSoundscape();

let selected = 0;
let settleWatchStartedAt = -1;

/** Ring index under a canvas-space point, or -1 outside the dial. */
function ringIndexAt(x, y) {
  const r = Math.hypot(x - DIAL.cx, y - DIAL.cy);
  const index = rings.findIndex((ring) => r >= ring.inner && r < ring.outer);
  return index;
}

/** Ask the chosen ring to ease one step; sound wakes on first touch. */
function turnSelected(direction) {
  soundscape.start();
  if (session.phase !== 'playing') return;
  beginTurn(rings[selected], direction, performance.now());
}

/** A ring has just settled: glow briefly, chime, update the dimming. */
function onRingSettled(ring) {
  ring.glow = 1;
  soundscape.chime(rings.indexOf(ring));
  noteAlignedShare(session, countAligned(rings) / rings.length);
}

canvas.addEventListener('pointerdown', (event) => {
  soundscape.start();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  const index = ringIndexAt(x, y);
  if (index >= 0) selected = index;
  drag = { x, y, moved: false };
});

let drag = null;
canvas.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  if (Math.abs(x - drag.x) > 46 && !drag.moved) {
    drag.moved = true;
    turnSelected(x > drag.x ? 1 : -1);
  }
});
window.addEventListener('pointerup', () => { drag = null; });

window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { turnSelected(-1); event.preventDefault(); }
  if (event.key === 'ArrowRight') { turnSelected(1); event.preventDefault(); }
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    const step = event.key === 'ArrowDown' ? 1 : -1;
    selected = (selected + step + rings.length) % rings.length;
    soundscape.start();
    event.preventDefault();
  }
});

document.getElementById('turn-left').addEventListener('click', () => turnSelected(-1));
document.getElementById('turn-right').addEventListener('click', () => turnSelected(1));

let previousFrameAt = bootTime;

/** One frame: advance the puzzle, the dimming and the breathing cue. */
function frame(now) {
  const elapsedMs = Math.min(100, now - previousFrameAt);
  previousFrameAt = now;
  const offsets = rings.map((ring) => currentSteps(ring, now, onRingSettled));
  for (const ring of rings) decayGlow(ring, elapsedMs);

  // When the last ring settles, rest a moment, then breathe.
  if (session.phase === 'playing' && allAligned(rings)) {
    if (settleWatchStartedAt < 0) settleWatchStartedAt = now;
    if (now - settleWatchStartedAt > 2200) beginBreathing(session, now);
  }

  const brightness = brightnessAt(session, now);
  soundscape.setLevel(brightness);

  let breath = null;
  if (session.phase === 'breathing' || session.phase === 'goodnight') {
    const state = breathAt(session, now);
    breath = { scale: state.scale, opacity: 1 };
    breathEl.hidden = false;
    if (breathEl.textContent !== state.word) breathEl.textContent = state.word;
    hintEl.style.opacity = '0.25';
  } else {
    breathEl.hidden = true;
    hintEl.style.opacity = '';
  }

  drawScene(ctx, rings, offsets, brightness, session.phase === 'playing' ? selected : -1, breath);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
