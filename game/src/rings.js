/**
 * rings.js — the moon-dial puzzle state.
 *
 * One job: know the four concentric rings, how far each one is turned,
 * and how a turn eases from one resting step to the next. Nothing here
 * draws, plays sound, or knows about the clock; render.js paints what
 * this module reports and main.js asks it to turn.
 */

/** Steps around a full circle; every ring rests on a whole step. */
export const STEPS_PER_TURN = 8;

/** Milliseconds one step of turning takes — deliberately unhurried. */
export const TURN_DURATION_MS = 900;

/**
 * The four rings, innermost first. `inner` and `outer` are radii in the
 * dial's own units (the whole dial is 640 units across). `startSteps`
 * is the opening scramble used when no screenshot pose is requested.
 */
export const RING_BANDS = [
  { name: 'moon', inner: 0, outer: 104, startSteps: 3 },
  { name: 'starfield', inner: 104, outer: 182, startSteps: 6 },
  { name: 'ridge', inner: 182, outer: 254, startSteps: 2 },
  { name: 'lake', inner: 254, outer: 320, startSteps: 5 },
];

/** Wrap a step count into the range 0..STEPS_PER_TURN-1. */
export function wrapSteps(steps) {
  return ((steps % STEPS_PER_TURN) + STEPS_PER_TURN) % STEPS_PER_TURN;
}

/** A ring rests aligned when its resting offset is a whole turn. */
export function isAligned(ring) {
  return wrapSteps(ring.restSteps) === 0;
}

/**
 * Create the puzzle state from a list of starting offsets (in steps).
 * Each ring tracks a resting offset plus, while a turn is easing, the
 * offset it started from, the one it heads to, and how far it has got.
 */
export function createRings(startOffsets) {
  return RING_BANDS.map((band, index) => ({
    ...band,
    restSteps: wrapSteps(startOffsets[index] ?? band.startSteps),
    fromSteps: 0,
    toSteps: 0,
    turnStartedAt: -1,
    glow: 0,
  }));
}

/** Begin easing `ring` by `direction` steps (+1 or -1) at time `now`. */
export function beginTurn(ring, direction, now) {
  if (ring.turnStartedAt >= 0) return false;
  ring.fromSteps = ring.restSteps;
  ring.toSteps = ring.restSteps + direction;
  ring.turnStartedAt = now;
  return true;
}

/** A gentle ease that leaves slowly and settles without a snap. */
export function easeInOutSine(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
}

/**
 * The ring's current offset in steps at time `now`, easing any turn in
 * flight. A finished turn is folded into the resting offset here, and
 * `onSettled` is called once if that finish newly aligns the ring.
 */
export function currentSteps(ring, now, onSettled) {
  if (ring.turnStartedAt < 0) return ring.restSteps;
  const t = (now - ring.turnStartedAt) / TURN_DURATION_MS;
  if (t >= 1) {
    ring.restSteps = wrapSteps(ring.toSteps);
    ring.turnStartedAt = -1;
    if (isAligned(ring) && onSettled) onSettled(ring);
    return ring.restSteps;
  }
  const eased = easeInOutSine(t);
  return ring.fromSteps + (ring.toSteps - ring.fromSteps) * eased;
}

/** True while `ring` is still easing toward its next resting step. */
export function isTurning(ring) {
  return ring.turnStartedAt >= 0;
}

/**
 * Fade a settled ring's glow over about two seconds of wall-clock
 * time, so the fade feels the same on any display's refresh rate.
 */
export function decayGlow(ring, elapsedMs) {
  ring.glow = Math.max(0, ring.glow - elapsedMs / 2000);
}

/** How many rings currently rest aligned. */
export function countAligned(rings) {
  return rings.filter((ring) => isAligned(ring) && ring.turnStartedAt < 0).length;
}

/** True when every ring rests aligned — the picture has settled. */
export function allAligned(rings) {
  return countAligned(rings) === rings.length;
}
