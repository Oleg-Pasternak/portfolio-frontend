import React, { useEffect, useRef } from "react";

const SHADES = " .:-+*=%@#";
const FRAME_MS = 1000 / 30;

// Dense enough for a ring of about 90 letters; a larger one gets small gaps,
// which are closed after drawing.
const TUBE_STEPS = 104;
const RING_STEPS = 320;
const TUBE = 0.4;
const CAMERA_Z = 5;

const TUBE_CIRCLE = Array.from({ length: TUBE_STEPS }, (_, i) => {
  const angle = (i / TUBE_STEPS) * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)];
});

// Turns per millisecond when nobody touches it, and how hard a hand can push
const CALM_SPEED = 0.0003;
const PUSH = 0.006;

interface AsciiDonutProps {
  /** Dark letters on a light page: the shadows get the heavy letters, not the light. */
  ink?: boolean;
}

/** A torus drawn as text, without WebGL. It can be spun by hand. */
const AsciiDonut = ({ ink = false }: AsciiDonutProps) => {
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let columns = 0;
    let rows = 0;
    let cellWidth = 5;
    let lineHeight = 8;
    let depth = new Float32Array(0);
    let shades = new Uint8Array(0);
    let angle = 0.6;
    let speed = CALM_SPEED;
    let hand: { x: number; time: number } | null = null;
    let frame = 0;
    let last = 0;

    const measure = () => {
      element.textContent = "0".repeat(50);
      const range = document.createRange();
      range.selectNodeContents(element);
      cellWidth = range.getBoundingClientRect().width / 50 || cellWidth;
      lineHeight = parseFloat(getComputedStyle(element).lineHeight) || lineHeight;
      columns = Math.floor(element.clientWidth / cellWidth);
      rows = Math.floor(element.clientHeight / lineHeight);
      depth = new Float32Array(columns * rows);
      shades = new Uint8Array(columns * rows);
    };

    const draw = () => {
      depth.fill(0);
      shades.fill(0);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const zoom = Math.min(columns * cellWidth, rows * lineHeight) * (ink ? 1.75 : 1.45);

      for (let i = 0; i < RING_STEPS; i++) {
        const ring = (i / RING_STEPS) * Math.PI * 2;
        const cosRing = Math.cos(ring);
        const sinRing = Math.sin(ring);
        for (let j = 0; j < TUBE_STEPS; j++) {
          const [cosTube, sinTube] = TUBE_CIRCLE[j];

          // Rotate the normal and the point around X and Y by the same angle.
          const nx = cosTube * cosRing;
          const ny = cosTube * sinRing;
          const ny2 = ny * cos - sinTube * sin;
          const nz1 = ny * sin + sinTube * cos;
          const nx2 = nx * cos + nz1 * sin;
          const nz2 = nz1 * cos - nx * sin;
          const cy = sinRing * cos;
          const cz1 = sinRing * sin;
          const x = cosRing * cos + cz1 * sin + nx2 * TUBE;
          const y = cy + ny2 * TUBE;
          const z = cz1 * cos - cosRing * sin + nz2 * TUBE;
          // Skip the side that faces away from the camera.
          if (nz2 * (CAMERA_Z - z) - nx2 * x - ny2 * y <= 0) continue;

          const near = 1 / (CAMERA_Z - z);
          const column = Math.round(columns / 2 + (x * zoom * near) / cellWidth);
          const row = Math.round(rows / 2 - (y * zoom * near) / lineHeight);
          if (column < 0 || column >= columns || row < 0 || row >= rows) continue;
          const cell = row * columns + column;
          if (near <= depth[cell]) continue;
          depth[cell] = near;
          const light = 0.2 + 0.8 * Math.max(0, (nx2 + ny2 + nz2) * 0.577);
          const weight = ink ? 1.15 - light * 0.85 : light;
          shades[cell] = 1 + Math.round(Math.min(1, weight) * (SHADES.length - 2));
        }
      }

      // An empty cell between two filled ones is a gap between the points.
      for (let cell = columns; cell < shades.length - columns; cell++) {
        if (shades[cell]) continue;
        if (shades[cell - 1] && shades[cell + 1]) shades[cell] = shades[cell - 1];
        else if (shades[cell - columns] && shades[cell + columns]) shades[cell] = shades[cell - columns];
      }

      let text = "";
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          text += SHADES[shades[row * columns + column]];
        }
        text += "\n";
      }
      element.textContent = text;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = now - last;
      if (elapsed < FRAME_MS - 2) return;
      last = now;
      if (!hand) {
        angle += Math.min(elapsed, 100) * speed;
        // Slows down to its own pace after a push
        speed += (CALM_SPEED - speed) * 0.035;
      }
      draw();
    };

    const resizeObserver = new ResizeObserver(() => {
      measure();
      draw();
    });
    resizeObserver.observe(element);

    const grab = (event: PointerEvent) => {
      element.setPointerCapture(event.pointerId);
      hand = { x: event.clientX, time: event.timeStamp };
      speed = 0;
    };
    const turn = (event: PointerEvent) => {
      if (!hand) return;
      const way = (event.clientX - hand.x) * PUSH;
      const time = Math.max(1, event.timeStamp - hand.time);
      angle += way;
      speed = speed * 0.5 + (way / time) * 0.5;
      hand = { x: event.clientX, time: event.timeStamp };
      if (still) draw();
    };
    const release = (event: PointerEvent) => {
      // Held still before letting go: no push
      if (hand && event.timeStamp - hand.time > 90) speed = CALM_SPEED;
      hand = null;
    };
    element.addEventListener("pointerdown", grab);
    element.addEventListener("pointermove", turn);
    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);

    // Spin only while on screen.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    visibility.observe(element);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      element.removeEventListener("pointerdown", grab);
      element.removeEventListener("pointermove", turn);
      element.removeEventListener("pointerup", release);
      element.removeEventListener("pointercancel", release);
    };
  }, [ink]);

  return <pre ref={ref} className="ascii" aria-hidden="true" />;
};

export default AsciiDonut;
