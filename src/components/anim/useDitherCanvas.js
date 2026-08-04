'use client';

import { useEffect, useRef } from 'react';

/**
 * Drives a container-filling <canvas> animation.
 *
 *  - Sizes the canvas to its own box (retina-crisp, devicePixelRatio-aware).
 *  - Runs a requestAnimationFrame loop, calling draw(ctx, width, height, tSeconds).
 *    `width`/`height` are CSS pixels; the context is pre-scaled for dpr so you
 *    draw in CSS pixels and it stays sharp.
 *  - Pauses automatically when scrolled offscreen or when the tab is hidden
 *    (saves CPU / battery — important when several of these live on a page).
 *  - Honors prefers-reduced-motion by painting a single static frame.
 *
 * Returns a ref to attach to your <canvas>.
 *
 * @param {(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void} draw
 * @param {{ maxDpr?: number, staticTime?: number, fps?: number, speed?: number }} [opts]
 *   fps caps the repaint rate (default 30). The motion is slow/ambient, so a
 *   lower cap looks identical while roughly halving main-thread cost. The clock
 *   stays real-time, so animation speed is unchanged — only the frame count drops.
 *   speed (default 1) scales how fast the animation clock advances. It's read
 *   live each frame and the clock is *accumulated*, so changing speed ramps the
 *   flow up or down smoothly — it never jumps the phase and reshuffles the field.
 */
export function useDitherCanvas(draw, { maxDpr = 1.5, staticTime = 1.5, fps = 30, speed = 1 } = {}) {
  const canvasRef = useRef(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let w = 0, h = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let inView = true;

    // Accumulated animation clock (seconds). Advanced each painted frame by the
    // real elapsed time times the current speed, so speed changes ramp the flow
    // rather than jump its phase. `lastTime` marks the previous painted frame.
    let clock = 0;
    let lastTime = performance.now();

    // Frame-rate cap: repaint at most every `frameInterval` ms.
    const frameInterval = fps > 0 ? 1000 / fps : 0;
    let lastPaint = 0;

    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function paint(t) {
      drawRef.current(ctx, w, h, t);
    }

    function size() {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Keep a correct frame up while paused (resize, reduced-motion, offscreen).
      if (!running) paint(reduce ? staticTime : clock);
    }

    function loop() {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      // Skip this frame if we're ahead of the fps cap — keeps the rAF loop
      // alive but avoids the expensive repaint until enough time has passed.
      const now = performance.now();
      if (frameInterval && now - lastPaint < frameInterval) return;
      // Advance the clock by the real time since the last painted frame, scaled
      // by the live speed. Integrating like this keeps the phase continuous when
      // speed changes, so the field flows faster/slower instead of jumping.
      clock += ((now - lastTime) / 1000) * speedRef.current;
      lastTime = now;
      lastPaint = now;
      paint(clock);
    }

    function start() {
      if (running || reduce || !visible || !inView) return;
      running = true;
      // Reset the frame timer so time spent paused (offscreen/hidden) doesn't
      // dump into one giant dt and lurch the clock forward on resume.
      lastTime = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        inView ? start() : stop();
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    function onVisibility() {
      visible = document.visibilityState === 'visible';
      visible ? start() : stop();
    }
    document.addEventListener('visibilitychange', onVisibility);

    size();
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [maxDpr, staticTime]);

  return canvasRef;
}
