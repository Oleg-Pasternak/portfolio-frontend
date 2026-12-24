import React, { useEffect, useEffectEvent, useImperativeHandle, useRef } from "react";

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

// Angles are in radians. Its speed per millisecond when nobody touches it (a turn
// takes 21 seconds), and how far it turns for every pixel a hand moves.
const CALM_SPEED = 0.0003;
const PUSH = 0.006;

// As a coin: what pulls its face back to the reader, what slows it down, how far it
// sways on its own, and how fast it goes over its edge after a tap
const PULL = 0.000008;
const FRICTION = 0.0014;
const SWAY = 0.3;
const EDGE_SPEED = 0.003;

export interface AsciiDonutHandle {
  /** The same as a tap on it. */
  push: () => void;
}

interface AsciiDonutProps {
  /** Dark letters on a light page: the shadows get the heavy letters, not the light. */
  ink?: boolean;
  /**
   * Makes it a coin: it faces the reader until someone pushes it, and this is
   * called at every half turn. Without it the ring keeps turning.
   */
  onFlip?: () => void;
  ref?: React.Ref<AsciiDonutHandle>;
}

/** A torus drawn as text, without WebGL. It can be spun by hand. */
const AsciiDonut = ({ ink = false, onFlip, ref }: AsciiDonutProps) => {
  const elementRef = useRef<HTMLPreElement>(null);
  const pushRef = useRef(() => {});
  const isCoin = Boolean(onFlip);
  const flip = useEffectEvent(() => onFlip?.());

  useImperativeHandle(ref, () => ({ push: () => pushRef.current() }), []);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let columns = 0;
    let rows = 0;
    let cellWidth = 5;
    let lineHeight = 8;
    let depth = new Float32Array(0);
    let shades = new Uint8Array(0);
    let angle = isCoin ? 0 : 0.6;
    let halfTurns = 0;
    let face = 0;
    let speed = isCoin ? 0 : CALM_SPEED;
    let hand: { x: number; time: number; path: number } | null = null;
    let frame = 0;
    let last = 0;

    const measure = () => {
      // As drawn, not as styled: Safari rounds the height of a line to whole pixels.
      element.textContent = `${"0".repeat(50)}\n`.repeat(50);
      const range = document.createRange();
      range.selectNodeContents(element);
      const drawn = range.getBoundingClientRect();
      cellWidth = drawn.width / 50 || cellWidth;
      lineHeight = drawn.height / 50 || lineHeight;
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

      // A cell that is empty, or clearly behind both cells beside it, is a gap
      // between the points: it gets the letter of its neighbour.
      for (let cell = columns; cell < depth.length - columns; cell++) {
        const behind = depth[cell] + 0.01;
        let source = cell;
        if (depth[cell - 1] > behind && depth[cell + 1] > behind) source = cell - 1;
        else if (depth[cell - columns] > behind && depth[cell + columns] > behind) source = cell - columns;
        depth[cell] = depth[source];
        shades[cell] = shades[source];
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

    /** The next half begins where the ring is seen from its edge. */
    const countHalfTurns = () => {
      const now = Math.round(angle / Math.PI);
      if (!isCoin || now === halfTurns) return;
      halfTurns = now;
      flip();
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = now - last;
      if (elapsed < FRAME_MS - 2) return;
      last = now;
      if (!hand) {
        const time = Math.min(elapsed, 100);
        angle += time * speed;
        if (isCoin) {
          face = Math.round(angle / Math.PI) * Math.PI + SWAY * Math.sin(now / 1400);
          speed -= time * (PULL * (angle - face) + FRICTION * speed);
        } else {
          // Slows down to its own pace after a push
          speed += (CALM_SPEED - speed) * 0.035;
        }
      }
      countHalfTurns();
      draw();
    };

    const push = () => {
      // Without movement, or off the screen, there is no turn to wait for.
      if (!frame) {
        flip();
        return;
      }
      // Just hard enough for the next half turn, from wherever the ring is now. The
      // 1.3 is a margin: its speed changes on the way, and the friction with it.
      const edge = (halfTurns + 0.5) * Math.PI;
      const uphill = PULL * ((edge - face) ** 2 - (angle - face) ** 2);
      speed = Math.sqrt((EDGE_SPEED + 1.3 * FRICTION * (edge - angle)) ** 2 + uphill);
    };
    pushRef.current = push;

    const resizeObserver = new ResizeObserver(() => {
      measure();
      draw();
    });
    resizeObserver.observe(element);

    const grab = (event: PointerEvent) => {
      // Not with a second finger, nor with a click that opens the menu
      if (!event.isPrimary || event.button !== 0 || event.ctrlKey) return;
      element.setPointerCapture(event.pointerId);
      hand = { x: event.clientX, time: event.timeStamp, path: 0 };
      speed = 0;
    };
    const turn = (event: PointerEvent) => {
      if (!hand || !event.isPrimary) return;
      const way = (event.clientX - hand.x) * PUSH;
      const time = Math.max(1, event.timeStamp - hand.time);
      angle += way;
      speed = speed * 0.5 + (way / time) * 0.5;
      const path = hand.path + Math.abs(event.clientX - hand.x);
      hand = { x: event.clientX, time: event.timeStamp, path };
      if (still) {
        countHalfTurns();
        draw();
      }
    };
    const release = (event: PointerEvent) => {
      if (!hand || !event.isPrimary) return;
      const isTap = event.type === "pointerup" && hand.path < 5;
      // Held still before letting go: no push
      if (event.timeStamp - hand.time > 90) speed = CALM_SPEED;
      hand = null;
      if (!isCoin) return;
      if (isTap) push();
      if (still) {
        angle = halfTurns * Math.PI;
        draw();
      }
    };
    element.addEventListener("pointerdown", grab);
    element.addEventListener("pointermove", turn);
    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);
    element.addEventListener("lostpointercapture", release);

    // Spin only while on screen.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = 0;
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
      element.removeEventListener("lostpointercapture", release);
    };
  }, [ink, isCoin]);

  return <pre ref={elementRef} className="ascii" aria-hidden="true" />;
};

export default AsciiDonut;
