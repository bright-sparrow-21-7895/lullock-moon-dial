/**
 * render.js — painting the night-sky picture, ring by ring.
 *
 * One job: draw the scene onto the canvas. The picture is a single
 * night sky — moon, star field, ridge line, lake reflection — but each
 * concentric band is painted under its own rotation, so turning a ring
 * visibly carries its slice of the sky with it. A soft deep-blue veil
 * whose opacity follows the session's dimming is painted last, so the
 * whole scene sinks evenly toward night without losing its shapes.
 */

import { STEPS_PER_TURN } from './rings.js';

/** Dial geometry in canvas units: the canvas is 900x700, dial centred. */
export const DIAL = { cx: 450, cy: 350, radius: 320 };

const TAU = Math.PI * 2;

/** Stars of the star-field band, fixed once: angle (turns) and radius. */
const BAND_STARS = [];
for (let i = 0; i < 46; i += 1) {
  const a = ((i * 0.61803) % 1) * TAU;
  const r = 116 + ((i * 37) % 56);
  BAND_STARS.push({ a, r, s: 1 + (i % 3) * 0.7 });
}

/** Pinprick stars scattered over the whole sky background. */
const SKY_STARS = [];
for (let i = 0; i < 90; i += 1) {
  const a = ((i * 0.754877) % 1) * TAU;
  const r = 30 + ((i * 53) % 285);
  SKY_STARS.push({ a, r, s: 0.6 + (i % 4) * 0.45 });
}

/** Ridge silhouette: heights (0..1) sampled every step of the band. */
const RIDGE_HEIGHTS = [0.25, 0.55, 0.4, 0.8, 0.5, 0.95, 0.62, 0.35];

/** Restrict drawing to one annulus band of the dial. */
function clipBand(ctx, inner, outer) {
  ctx.beginPath();
  ctx.arc(0, 0, outer, 0, TAU);
  if (inner > 0) ctx.arc(0, 0, inner, 0, TAU, true);
  ctx.clip('evenodd');
}

/** Paint the moon disc that fills the innermost ring. */
function paintMoon(ctx) {
  const grad = ctx.createRadialGradient(-30, -34, 10, 0, 0, 108);
  grad.addColorStop(0, '#fdf6d8');
  grad.addColorStop(0.7, '#f0dfae');
  grad.addColorStop(1, '#d9c48c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 104, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(178, 152, 96, 0.5)';
  for (const [x, y, r] of [[-38, 18, 15], [22, -30, 11], [34, 34, 8], [-8, -6, 6]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

/** Paint the deep band of clustered stars (second ring). */
function paintStarfield(ctx) {
  ctx.fillStyle = '#26355e';
  ctx.fillRect(-182, -182, 364, 364);
  ctx.fillStyle = '#e8ecff';
  for (const star of BAND_STARS) {
    ctx.globalAlpha = 0.55 + (star.s - 1) * 0.2;
    ctx.beginPath();
    ctx.arc(Math.cos(star.a) * star.r, Math.sin(star.a) * star.r, star.s, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Paint the mountain ridge silhouette (third ring). */
function paintRidge(ctx) {
  ctx.fillStyle = '#1d2a4a';
  ctx.fillRect(-254, -254, 508, 508);
  ctx.fillStyle = '#0f1830';
  ctx.beginPath();
  ctx.moveTo(Math.cos(0) * 254, Math.sin(0) * 254);
  for (let i = 0; i <= STEPS_PER_TURN; i += 1) {
    const a = (i / STEPS_PER_TURN) * TAU;
    const h = RIDGE_HEIGHTS[i % STEPS_PER_TURN];
    const r = 254 - h * 62;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  // Snow-soft highlights along the ridge edge.
  ctx.strokeStyle = 'rgba(190, 205, 240, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Paint the lake band: dark water with the moon's broken reflection. */
function paintLake(ctx) {
  ctx.fillStyle = '#16233f';
  ctx.fillRect(-320, -320, 640, 640);
  ctx.strokeStyle = 'rgba(240, 223, 174, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const r = 268 + i * 6;
    const start = -0.5 + (i % 3) * 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, r, start, start + 0.55);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(160, 180, 230, 0.28)';
  for (let i = 0; i < 7; i += 1) {
    const r = 262 + i * 8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 2.2 + (i % 2) * 0.3, 2.9);
    ctx.stroke();
  }
}

/** Painters per ring name, in the order the bands nest. */
const PAINTERS = { moon: paintMoon, starfield: paintStarfield, ridge: paintRidge, lake: paintLake };

/**
 * Draw the whole scene.
 * `rings` carry live offsets in steps; `brightness` runs 1 (opening)
 * to about 0.45 (the settled end); `selected` is the chosen ring index
 * or -1; `breathScale` > 0 draws the breathing moon-crescent halo.
 */
export function drawScene(ctx, rings, offsets, brightness, selected, breath) {
  const { cx, cy, radius } = DIAL;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Page-side sky behind the dial card.
  ctx.fillStyle = '#1a2444';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.clip();

  // Unbroken sky gradient under everything, so gaps never show.
  const sky = ctx.createRadialGradient(0, -60, 40, 0, 0, radius);
  sky.addColorStop(0, '#33477c');
  sky.addColorStop(0.6, '#24355e');
  sky.addColorStop(1, '#141f3a');
  ctx.fillStyle = sky;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.fillStyle = '#dfe6ff';
  for (const star of SKY_STARS) {
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(Math.cos(star.a) * star.r, Math.sin(star.a) * star.r, star.s, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Each band under its own rotation, clipped to its annulus.
  rings.forEach((ring, index) => {
    ctx.save();
    clipBand(ctx, ring.inner, ring.outer);
    ctx.rotate((offsets[index] / STEPS_PER_TURN) * TAU);
    PAINTERS[ring.name](ctx);
    ctx.restore();

    // The soft ring of light a ring wears just after it aligns.
    if (ring.glow > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(250, 236, 180, ${0.45 * ring.glow})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, (ring.inner + ring.outer) / 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Hairline seams between the bands.
  ctx.strokeStyle = 'rgba(10, 14, 28, 0.55)';
  ctx.lineWidth = 2;
  for (const ring of rings) {
    if (ring.inner === 0) continue;
    ctx.beginPath();
    ctx.arc(0, 0, ring.inner, 0, TAU);
    ctx.stroke();
  }

  // The chosen ring is marked by one faint, unhurried outline.
  if (selected >= 0 && rings[selected]) {
    const ring = rings[selected];
    ctx.strokeStyle = 'rgba(214, 224, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, (ring.inner + ring.outer) / 2, 0, TAU);
    ctx.stroke();
  }

  // The breathing halo: a crescent of light that swells and eases.
  if (breath && breath.scale > 0) {
    const r = 60 + breath.scale * 46;
    const halo = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
    halo.addColorStop(0, 'rgba(240, 230, 190, 0)');
    halo.addColorStop(0.8, `rgba(240, 230, 190, ${0.35 * breath.opacity})`);
    halo.addColorStop(1, 'rgba(240, 230, 190, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
  }

  // The night veil: one even deepening over the whole picture.
  const veil = 1 - brightness;
  if (veil > 0.003) {
    ctx.fillStyle = `rgba(6, 10, 26, ${veil * 0.82})`;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }

  // A resting vignette: the dial's rim is always a shade deeper than
  // its heart, which keeps the moon readable however dark it gets.
  const vignette = ctx.createRadialGradient(0, 0, radius * 0.62, 0, 0, radius);
  vignette.addColorStop(0, 'rgba(4, 6, 16, 0)');
  vignette.addColorStop(1, 'rgba(4, 6, 16, 0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();

  // A thin frame so the dial reads as one held picture.
  ctx.strokeStyle = 'rgba(174, 186, 221, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1, 0, TAU);
  ctx.stroke();
}
