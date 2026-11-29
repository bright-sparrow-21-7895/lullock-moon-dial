/**
 * audio.js — the quiet soundscape.
 *
 * One job: keep a soft bed of synthesized wind and distant water under
 * the session, and let its loudness follow the same dimming curve as
 * the picture. Everything is made with WebAudio oscillators and shaped
 * noise — no audio files, no network. Sound starts only after the
 * player's first touch, as browsers require, and never starts loudly.
 */

/** The loudest the soundscape ever gets — a murmur, not a presence. */
const MAX_GAIN = 0.055;

/** Build filtered noise that reads as slow wind over water. */
function makeWindSource(ctx, destination) {
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    // Brown-ish noise: integrate white noise gently for a low hush.
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  source.connect(filter).connect(destination);
  return source;
}

/** A very low sine swell that breathes under the wind, period ~11 s. */
function makeSwellOscillator(ctx, destination) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 96;
  const swell = ctx.createGain();
  swell.gain.value = 0.35;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / 11;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.18;
  lfo.connect(lfoDepth).connect(swell.gain);
  osc.connect(swell).connect(destination);
  return [osc, lfo];
}

/**
 * Create the soundscape controller. `start()` is idempotent and safe
 * to call on every first interaction; `setLevel(brightness)` eases the
 * master gain toward the level the dimming asks for; `chime()` plays
 * the single soft note a ring makes when it settles into place.
 */
export function createSoundscape() {
  let ctx = null;
  let master = null;

  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    makeWindSource(ctx, master).start();
    for (const node of makeSwellOscillator(ctx, master)) node.start();
  }

  function setLevel(brightness) {
    if (!ctx || !master) return;
    const target = MAX_GAIN * Math.max(0.12, brightness);
    master.gain.setTargetAtTime(target, ctx.currentTime, 1.6);
  }

  function chime(ringIndex = 0) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    // Inner rings chime a little higher, outer rings lower and deeper,
    // like tapping nearer and farther edges of the same still pond.
    osc.frequency.value = [587.33, 523.25, 440, 392][ringIndex] ?? 523.25;
    const note = ctx.createGain();
    const now = ctx.currentTime;
    note.gain.setValueAtTime(0, now);
    note.gain.linearRampToValueAtTime(0.05, now + 0.25);
    note.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(note).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  return { start, setLevel, chime };
}
