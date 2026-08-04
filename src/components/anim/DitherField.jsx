'use client';

import { useMemo } from 'react';
import { useDitherCanvas } from './useDitherCanvas';

/* ---- tuning ------------------------------------------------------------- */
const SPACING = 3;    // dither lattice pitch (px) — fine texture
const DOT = 1.8;      // dot square size (px)

// COSIGN caution (amber) scale — pale crest, deep base (#f5a524 at the floor).
const PALETTE = [
  'rgba(250,224,160,0.85)',
  'rgba(248,203,110,0.92)',
  'rgba(246,184,68,0.97)',
  'rgba(245,165,36,1.0)',
];

const BAYER = [
  [ 0, 8, 2,10],
  [12, 4,14, 6],
  [ 3,11, 1, 9],
  [15, 7,13, 5],
].map(r => r.map(v => (v + 0.5) / 16));

/* ---- noise -------------------------------------------------------------- */
function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < 3; i++) {
    sum += amp * vnoise(x * freq, y * freq);
    freq *= 2.05; amp *= 0.5;
  }
  return sum;
}

/* ---- draw --------------------------------------------------------------- */
// Crest height range as a fraction of the field, low value -> HI-of? see below.
const CREST_LO = 0.20; // the field's crest at the data minimum
const CREST_HI = 0.96; // the field's crest at the data maximum
const SWAY = 0.05;     // how much the crest still breathes on top of the data

function makeDraw(points, palette, amplitude = 1, lower = null, fill = false, shape = null, spacing = 0, dot = 0) {
  const pal = palette && palette.length ? palette : PALETTE;
  const SP = spacing || SPACING; // lattice pitch (finer for small shape icons)
  const DT = dot || DOT;
  const buckets = pal.map(() => []);
  const band = CREST_HI - CREST_LO;
  const mid = (CREST_HI + CREST_LO) / 2;

  // Normalize the data to 0..1 heights. With no data the field falls back to a
  // flat mid-height (its original ambient behaviour). When `lower` is supplied
  // (blood pressure: systolic on `points`, diastolic on `lower`), both series
  // share ONE min/max so the vertical gap between them is the real reading gap —
  // the field then fills the BAND between the two curves instead of from the
  // ground to one crest.
  let hs = null;
  let ls = null;
  if (points && points.length > 1) {
    const hasLower = lower && lower.length === points.length;
    const all = hasLower ? points.concat(lower) : points;
    const min = Math.min(...all);
    const max = Math.max(...all);
    const span = max - min || 1;
    hs = points.map((v) => (v - min) / span);
    if (hasLower) ls = lower.map((v) => (v - min) / span);
  }

  // Smoothly interpolate a normalized series at xNorm in [0,1] so a crest is a
  // soft curve through the points rather than straight segments with kinks.
  function heightAt(arr, xNorm) {
    const seg = xNorm * (arr.length - 1);
    const i = Math.min(arr.length - 2, Math.floor(seg));
    const f = smoothstep(0, 1, seg - i);
    return arr[i] + (arr[i + 1] - arr[i]) * f;
  }
  function dataHeight(xNorm) {
    return hs ? heightAt(hs, xNorm) : 0.5;
  }

  return (ctx, W, H, t) => {
    ctx.clearRect(0, 0, W, H);
    for (const b of buckets) b.length = 0;

    const maxH = H * 0.98;

    // Heart geometry (used only in shape === 'heart'): centre + scale so the
    // implicit-curve heart sits centred and fills most of the box height.
    const hScale = H * 0.36;
    const hcx = W / 2;
    const hcy = H * 0.5;

    for (let py = 0, gy = 0; py < H; py += SP, gy++) {
      const yb = H - py; // height above the bottom edge

      for (let px = 0, gx = 0; px < W; px += SP, gx++) {
        // Drifting cloud texture so it reads as flowing energy, not a gradient.
        const flow = fbm(px * 0.018 + t * 0.04, yb * 0.020 - t * 0.15);

        let d;
        if (shape === 'heart') {
          // Implicit heart curve (x²+y²−1)³ − x²y³ ≤ 0: negative inside, ~0 at
          // the outline. The field is dense in the core and dithers out toward
          // the edge, so the heart is *formed* by the dots, not clipped from a
          // grid — dots dissolve at the outline instead of being sliced.
          const u = (px - hcx) / hScale;
          const v = (yb - hcy) / hScale;
          const q = u * u + v * v - 1;
          const f = q * q * q - u * u * v * v * v;
          const inside = 1 - smoothstep(-0.5, 0, f);
          if (inside <= 0.001) continue;
          // solid core, dithering out only near the outline
          d = inside * (0.9 + 0.3 * flow);
        } else if (fill) {
          // Fill mode: texture across the whole box, shape imposed externally (a
          // mask to the BP ribbon / heart). Low base + strong flow so it breaks
          // up into flowing patches rather than a solid slab.
          d = 0.2 + 0.95 * flow;
        } else {
          // A little sway so the field stays alive, layered *on top of* the data.
          const wob =
            Math.sin(px * 0.012 + t * 0.28) * 0.5 +
            Math.sin(px * 0.023 - t * 0.20) * 0.3 +
            Math.sin(px * 0.005 + t * 0.11) * 0.2;

          // The crest follows the data: tall where the value is high, low where
          // it's low. `amplitude` scales the deviation around the mid-height, so
          // a clinically-flat series can read flat instead of amplifying its
          // noise. The silhouette *is* the trend.
          const xN = W > 0 ? px / W : 0;
          const hiShape = dataHeight(xN);
          const hiCrest = maxH * (mid + band * amplitude * (hiShape - 0.5) + SWAY * wob);

          if (ls) {
            // Band mode: keep dots between the lower and upper curves, densest
            // at the band's centre and dithering out toward both edges.
            const loShape = heightAt(ls, xN);
            const loCrest = maxH * (mid + band * amplitude * (loShape - 0.5) + SWAY * wob);
            if (yb > hiCrest || yb < loCrest) continue;
            const c = (hiCrest + loCrest) / 2;
            const half = Math.max(1, (hiCrest - loCrest) / 2);
            d = 1 - Math.abs(yb - c) / half;
          } else {
            // Single-crest mode: dense at the ground, dithering out to the crest.
            if (yb > hiCrest) continue;
            d = 1 - smoothstep(hiCrest * 0.5, hiCrest, yb);
          }

          d *= 0.45 + 0.85 * flow;
        }

        d = Math.min(1, d);
        if (d < 0.02) continue;
        if (d <= BAYER[gy & 3][gx & 3]) continue;

        let bi = Math.floor(d * pal.length);
        if (bi >= pal.length) bi = pal.length - 1;
        buckets[bi].push(px, py);
      }
    }

    for (let i = 0; i < pal.length; i++) {
      const b = buckets[i];
      if (!b.length) continue;
      ctx.fillStyle = pal[i];
      for (let j = 0; j < b.length; j += 2) ctx.fillRect(b[j], b[j + 1], DT, DT);
    }
  };
}

/**
 * Dithered field whose crest traces a data series. A soft mass rises from the
 * bottom edge and dissolves upward through a crest shaped by `points` — tall
 * where the value is high, low where it's low — so the silhouette reads as the
 * trend itself, still breathing with a little sway. With no `points` it falls
 * back to a flat ambient field. Fills its parent; anchor it to the bottom.
 */
export default function DitherField({ points, palette, amplitude = 1, lower, fill = false, shape, spacing = 0, dot = 0, speed = 1, className, style }) {
  const key =
    (points ? points.join(',') : '') +
    '|' + (palette ? palette.join(',') : '') +
    '|' + amplitude +
    '|' + (lower ? lower.join(',') : '') +
    '|' + fill +
    '|' + (shape || '') +
    '|' + spacing + '|' + dot;
  // Rebuild the draw closure only when series, palette, amplitude, lower band,
  // fill, shape or lattice changes. `speed` is read live, so not part of key.
  const draw = useMemo(() => makeDraw(points, palette, amplitude, lower, fill, shape, spacing, dot), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useDitherCanvas(draw, { speed });
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', ...style }}
    />
  );
}
