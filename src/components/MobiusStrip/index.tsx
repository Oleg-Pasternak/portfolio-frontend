import React, { useEffect, useRef, useState } from "react";
import { StripRenderer } from "./renderer";

const MOBILE_QUERY = "(max-width: 768px)";

const DESKTOP = {
  // Fewer pixels per frame keep scrolling smooth on high-density screens.
  maxPixelRatio: 1.25,
  segments: 100,
  rings: 20,
  halfTwists: 4,
  radius: 0.021,
  balls: false,
  // The strip rests until the pointer or the scroll position moves it.
  morphSpeed: 0,
  spinSpeed: 0,
};

const MOBILE = {
  maxPixelRatio: 1.5,
  segments: 84,
  rings: 11,
  halfTwists: 3,
  radius: 0.055,
  balls: true,
  // Radians per second.
  morphSpeed: 0.35,
  spinSpeed: 0.12,
};

const PHYSICS = { spring: 0.01, damping: 0.9, repel: 0.01, repelDistance: 0.5 };
const STEP = 1000 / 60;
const CAMERA_Z = 5;
const CAMERA_TRAVEL = 45;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const MobiusStrip: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isMobile === null) return;

    const config = isMobile ? MOBILE : DESKTOP;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const morphSpeed = still ? 0 : config.morphSpeed;
    const spinSpeed = still ? 0 : config.spinSpeed;

    // --- Points -----------------------------------------------------------
    const columns = config.segments + 1;
    const rows = config.rings + 1;
    const count = columns * rows;
    const rest = new Float32Array(count * 3);
    const velocity = new Float32Array(count * 3);
    const radii = new Float32Array(count);

    const shape = (phase: number) => {
      for (let column = 0, i = 0; column < columns; column++) {
        const u = (column / config.segments) * Math.PI * 2;
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);
        const twist = (config.halfTwists * u) / 2 + phase;
        const cosTwist = Math.cos(twist);
        const sinTwist = Math.sin(twist);
        for (let row = 0; row < rows; row++, i += 3) {
          const v = row / config.rings - 0.5;
          const ring = 1 + v * cosTwist;
          rest[i] = ring * cosU;
          rest[i + 1] = ring * sinU;
          rest[i + 2] = v * sinTwist;
        }
      }
    };

    shape(0);
    const positions = rest.slice();
    for (let i = 0; i < count; i++) {
      const distance = Math.hypot(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
      radii[i] = config.radius * (config.balls ? 1 : Math.max(0.4, 1 - distance * 0.5));
    }

    let renderer: StripRenderer;
    try {
      renderer = new StripRenderer(canvas, radii, config.balls);
    } catch (error) {
      console.warn("Möbius strip is not shown:", error);
      // Without the light strip behind it, dark text needs the light background.
      if (!isMobile) document.body.style.backgroundColor = "";
      return;
    }

    // --- State ------------------------------------------------------------
    let width = 1;
    let height = 1;
    let restZ = CAMERA_Z;
    let progress = 0;
    let targetOpacity = 1;
    let opacity = 1;
    const pointer = { x: 0, y: 0, active: !isMobile };
    const view = { cameraZ: CAMERA_Z, angle: 0 };
    let time = 0;
    let frame = 0;
    let last = 0;
    let pending = 0;
    let dark: boolean | null = null;

    /** One 60 Hz physics step. Returns whether anything still moves visibly. */
    const step = () => {
      // Pointer on a sphere 5 units from the camera, in the strip's own rotation.
      const dirX = (pointer.x * width) / height / StripRenderer.focal;
      const dirY = pointer.y / StripRenderer.focal;
      const scale = 5 / Math.hypot(dirX, dirY, 1);
      const cos = Math.cos(view.angle);
      const sin = Math.sin(view.angle);
      const px = dirX * scale * cos + dirY * scale * sin;
      const py = dirY * scale * cos - dirX * scale * sin;
      const pz = view.cameraZ - scale;
      const reach = pointer.active ? PHYSICS.repelDistance ** 2 : 0;

      let fastest = 0;
      for (let i = 0; i < positions.length; i += 3) {
        let fx = (rest[i] - positions[i]) * PHYSICS.spring;
        let fy = (rest[i + 1] - positions[i + 1]) * PHYSICS.spring;
        let fz = (rest[i + 2] - positions[i + 2]) * PHYSICS.spring;

        const dx = positions[i] - px;
        const dy = positions[i + 1] - py;
        const dz = positions[i + 2] - pz;
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared < reach) {
          const push = PHYSICS.repel / (squared + 0.01) / (Math.sqrt(squared) || 1);
          fx += dx * push;
          fy += dy * push;
          fz += dz * push;
        }

        const vx = (velocity[i] = (velocity[i] + fx) * PHYSICS.damping);
        const vy = (velocity[i + 1] = (velocity[i + 1] + fy) * PHYSICS.damping);
        const vz = (velocity[i + 2] = (velocity[i + 2] + fz) * PHYSICS.damping);
        positions[i] += vx;
        positions[i + 1] += vy;
        positions[i + 2] += vz;
        fastest = Math.max(fastest, vx * vx + vy * vy + vz * vz);
      }
      return fastest > 1e-8;
    };

    // --- Loop: runs only while something moves and the strip is visible ----
    const tick = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) : STEP;
      last = now;
      pending += elapsed;
      time += elapsed / 1000;

      const targetZ = restZ - progress * CAMERA_TRAVEL;
      const targetAngle = progress * Math.PI * 1.5 + time * spinSpeed;
      const ease = 1 - Math.exp(-elapsed / 80);
      view.cameraZ += (targetZ - view.cameraZ) * ease;
      view.angle += (targetAngle - view.angle) * ease;
      opacity += (targetOpacity - opacity) * ease;
      if (Math.abs(targetOpacity - opacity) < 0.005) opacity = targetOpacity;

      if (morphSpeed) shape(time * morphSpeed);
      let moving = morphSpeed > 0 || spinSpeed > 0;
      // After a slow frame, catch up by at most three steps.
      pending = Math.min(pending, STEP * 3);
      if (pending < STEP) moving = true;
      for (; pending >= STEP; pending -= STEP) moving = step() || moving;

      moving =
        moving ||
        opacity !== targetOpacity ||
        Math.abs(targetZ - view.cameraZ) > 0.001 ||
        Math.abs(targetAngle - view.angle) > 0.0005;

      canvas.style.opacity = String(opacity);
      canvas.style.visibility = opacity === 0 ? "hidden" : "visible";
      if (opacity > 0) renderer.draw(positions, view);

      const hidden = opacity === 0 && targetOpacity === 0;
      if (moving && !hidden) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        last = 0;
      }
    };

    const wake = () => {
      if (!frame && (opacity > 0 || targetOpacity > 0)) frame = requestAnimationFrame(tick);
    };

    // --- Input ------------------------------------------------------------
    let scrollRange = 1;

    const onScroll = () => {
      progress = clamp01(window.scrollY / scrollRange);
      targetOpacity = isMobile
        ? 1 - clamp01((window.scrollY / height - 0.35) / 0.4)
        : 1 - clamp01((progress - 0.1) / 0.05);

      // The page behind the strip is always dark, so only the text changes
      // colour as the strip fades. Changing the background repaints everything.
      if (!isMobile) {
        const nextDark = targetOpacity < 0.5;
        if (nextDark !== dark) document.body.style.color = nextDark ? "#fff" : "";
        dark = nextDark;
      }
      wake();
    };

    const measure = () => {
      scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextWidth = canvas.clientWidth || 1;
      const nextHeight = canvas.clientHeight || 1;
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        renderer.resize(width, height, Math.min(window.devicePixelRatio, config.maxPixelRatio));
        // On narrow screens, step back until the whole strip fits.
        restZ = isMobile
          ? Math.max(CAMERA_Z, (1.62 * StripRenderer.focal * height) / width)
          : CAMERA_Z;
        // A resize clears the canvas, so draw again right away.
        if (opacity > 0) renderer.draw(positions, view);
      }
    };

    const onPointer = (event: PointerEvent) => {
      pointer.x = (event.clientX / width) * 2 - 1;
      pointer.y = 1 - (event.clientY / height) * 2;
      pointer.active = true;
      wake();
    };
    const onRelease = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") pointer.active = false;
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onContextRestored = () => {
      renderer.setUp();
      wake();
    };

    measure();
    view.cameraZ = restZ;
    onScroll();
    wake();

    // The page grows as blocks and images load, which changes the scroll range.
    const observer = new ResizeObserver(() => {
      measure();
      wake();
    });
    observer.observe(document.body);
    observer.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (!isMobile) {
        document.body.style.color = "";
      }
    };
  }, [isMobile]);

  // The key gives each variant a fresh canvas: a WebGL context cannot change its settings.
  return (
    <div className="mobius" aria-hidden="true">
      <canvas ref={canvasRef} key={isMobile ? "mobile" : "desktop"} />
    </div>
  );
};

export default MobiusStrip;
