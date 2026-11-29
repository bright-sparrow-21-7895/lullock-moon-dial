/**
 * session.js — the shape of one sitting: dimming, then breathing.
 *
 * One job: hold the session's phase and turn two slow inputs — how
 * many rings have settled, and how much quiet time has passed — into
 * the single brightness the picture and the sound both follow. There
 * is no score, no timer shown, and no way to fail: time here only ever
 * deepens the calm.
 */

/** Brightness at the opening (1) and at the settled end (~0.45). */
export const BRIGHTNESS_START = 1;
export const BRIGHTNESS_END = 0.45;

/** Quiet seconds over which time alone does its share of the dimming. */
export const QUIET_SECONDS = 150;

/** Breathing rhythm: seconds in, seconds out, and how many rounds. */
export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATH_ROUNDS = 4;

/**
 * Screenshot poses, requested with ?demo=<name>. Each pose fixes the
 * ring offsets (in steps), the aligned count's dimming share, and the
 * phase, so a still picture can tell the session's whole story.
 */
export const DEMO_POSES = {
  opening: { offsets: [3, 6, 2, 5], alignedShare: 0, phase: 'playing' },
  mid: { offsets: [0, 6, 0, 5], alignedShare: 2 / 4, phase: 'playing' },
  settled: { offsets: [0, 0, 0, 5], alignedShare: 3 / 4, phase: 'playing' },
  breathing: { offsets: [0, 0, 0, 0], alignedShare: 1, phase: 'breathing' },
};

/** Read the requested demo pose name from the page URL, if any. */
export function demoPoseName() {
  const name = new URLSearchParams(window.location.search).get('demo');
  return name && DEMO_POSES[name] ? name : null;
}

/**
 * Create the session state. `now` is a millisecond timestamp; the
 * session remembers when it began so elapsed quiet time can deepen
 * the dimming even while the player simply rests.
 */
export function createSession(now) {
  return {
    phase: 'playing', // 'playing' | 'breathing' | 'goodnight'
    startedAt: now,
    alignedShare: 0,
    poseShare: null, // fixed aligned share while a demo pose is shown
    breathingStartedAt: -1,
    breathRound: 0,
  };
}

/** Pin the session to a demo pose (used only for screenshots). */
export function applyPose(session, pose, now) {
  session.poseShare = pose.alignedShare;
  if (pose.phase === 'breathing') {
    session.phase = 'breathing';
    session.breathingStartedAt = now;
    session.frozenBreath = true; // a still pose holds one slow inhale
  }
}

/** Record how many of the rings have settled (0..1 share). */
export function noteAlignedShare(session, share) {
  session.alignedShare = share;
}

/**
 * The session's brightness right now: the settled rings do most of
 * the dimming, quiet time does the rest, and the breathing phase sits
 * one shade deeper still. Always between BRIGHTNESS_END and START.
 */
export function brightnessAt(session, now) {
  const share = session.poseShare ?? session.alignedShare;
  const quiet = Math.min(1, Math.max(0, (now - session.startedAt) / 1000 / QUIET_SECONDS));
  const depth = Math.min(1, share * 0.95 + quiet * 0.25);
  let brightness = BRIGHTNESS_START - (BRIGHTNESS_START - BRIGHTNESS_END) * depth;
  if (session.phase !== 'playing') brightness = Math.min(brightness, 0.5);
  // Ease the shown brightness toward the target, so even a step in
  // the inputs (the last ring settling) can never jump the light.
  if (session.shownBrightness === undefined) session.shownBrightness = brightness;
  const drift = brightness - session.shownBrightness;
  session.shownBrightness += drift * 0.02;
  return session.shownBrightness;
}

/** Move from playing to breathing once the picture has settled. */
export function beginBreathing(session, now) {
  if (session.phase !== 'playing') return;
  session.phase = 'breathing';
  session.breathingStartedAt = now;
}

/**
 * Where the breathing cue stands at `now`:
 * { word, scale, done } — the word to show ('breathe in', 'breathe
 * out', or 'good night'), the halo scale 0..1 following the breath,
 * and whether the rounds are finished.
 */
export function breathAt(session, now) {
  if (session.frozenBreath) return { word: 'breathe in', scale: 0.55, done: false };
  if (session.phase === 'goodnight') return { word: 'good night', scale: 0.25, done: true };
  const elapsed = (now - session.breathingStartedAt) / 1000;
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const rounds = Math.floor(elapsed / cycle);
  if (rounds >= BREATH_ROUNDS) {
    session.phase = 'goodnight';
    return { word: 'good night', scale: 0.25, done: true };
  }
  session.breathRound = rounds;
  const within = elapsed - rounds * cycle;
  if (within < BREATH_IN_SECONDS) {
    const t = within / BREATH_IN_SECONDS;
    return { word: 'breathe in', scale: 0.5 - 0.5 * Math.cos(Math.PI * t), done: false };
  }
  const t = (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return { word: 'breathe out', scale: 0.5 + 0.5 * Math.cos(Math.PI * t), done: false };
}
