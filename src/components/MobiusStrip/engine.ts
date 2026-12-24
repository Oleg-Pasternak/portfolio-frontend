import { StripRenderer, type View } from "./renderer";

/**
 * Moves and draws the strip. It never touches the page, so it can run in a
 * worker, where page work cannot make it freeze, or on the main thread.
 */

const DESKTOP = {
  segments: 100,
  rings: 20,
  halfTwists: 4,
  radius: 0.021,
  balls: false,
  // Fewer pixels per frame keep scrolling smooth on high-density screens.
  maxPixelRatio: 1.25,
  morphSpeed: 0,
  spinSpeed: 0,
  // A slow breath around the resting shape, in radians.
  swayTwist: 0.22,
  swayTurn: 0.05,
};

const MOBILE = {
  segments: 84,
  rings: 11,
  halfTwists: 3,
  radius: 0.055,
  balls: true,
  maxPixelRatio: 1.5,
  // Radians per second.
  morphSpeed: 0.35,
  spinSpeed: 0.12,
  swayTwist: 0,
  swayTurn: 0,
};

// The strip always moves in steps of 1/60 s, so its speed is the same on every
// device. Each frame is drawn between the last two steps, which keeps it smooth
// at any refresh rate.
const PHYSICS = { spring: 0.01, damping: 0.9, repel: 0.01, repelDistance: 0.5 };
// Steps without input after which the points start to slow down, and how long
// it takes until they stand still. Points held by the pointer could otherwise tremble forever.
const CALM_AFTER = 90;
const CALM_STEPS = 120;
const STEP = 1000 / 60;
// Fastest a point moves per step while the strip only sways.
const SWAY_SPEED = 0.001;
// The sway alone is so slow that half the frames are enough.
const IDLE_FRAME = 30;
// After a longer pause than this, go on from where the strip was.
const MAX_CATCH_UP = 100;
// Share of the remaining way covered in one step.
const EASE = 1 - Math.exp(-STEP / 80);
const FOLLOW = 1 - Math.exp(-STEP / 30);
const CAMERA_Z = 5;
const CAMERA_TRAVEL = 45;

// Below about 45 fps for this many frames in a row, draw fewer pixels.
const SLOW_FRAME = 22;
const SLOW_FRAMES = 40;

// The opening: points spiral in from outside the screen and keep whirling for a
// moment while they form the strip. Each point has its own start and speed.
const INTRO_STEPS = 210;
const INTRO_TURN = Math.PI * 2.2;
const INTRO_SPREAD = 4.5;
// As shares of the opening: the latest start, and the fastest and slowest trip.
const INTRO_DELAY = 0.2;
const INTRO_FASTEST = 0.4;
const INTRO_SLOWEST = 0.8;
// From this share on the strip has its shape and the page can show the rest.
const INTRO_FORMED = 0.55;

/** The same scattered number from 0 to 1 for the same point every time. */
const scatter = (point: number, seed: number) => {
  const value = Math.sin(point * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

export interface StripOptions {
  isMobile: boolean;
  /** Reduced motion: no movement of its own. */
  still: boolean;
  /** Play the opening. */
  intro: boolean;
  /** How much faster than usual it moves by itself. */
  pace?: number;
}

/** What the strip tells the page. `formed` comes right away without an opening. */
export type StripEvent = "formed" | "shown" | "hidden";

/** Everything the page tells the strip. */
export type StripInput =
  | { type: "size"; width: number; height: number; pixelRatio: number }
  /** How far the page is scrolled and how visible the strip should be, 0 to 1. */
  | { type: "scroll"; progress: number; opacity: number }
  /** Pointer in clip space, or null when there is none. */
  | { type: "pointer"; at: [number, number] | null };

export class StripEngine {
  private config: typeof DESKTOP;
  private morphSpeed: number;
  private spinSpeed: number;
  private swayTwist: number;
  private swayTurn: number;
  private renderer: StripRenderer;

  private rest: Float32Array;
  private positions: Float32Array;
  private velocity: Float32Array;
  private previous: Float32Array;
  private drawn: Float32Array;

  private width = 0;
  private height = 0;
  private devicePixelRatio = 1;
  private quality = 1;
  private slowFrames = 0;

  private restZ = CAMERA_Z;
  private view: View = { cameraZ: CAMERA_Z, angle: 0, opacity: 1 };
  private previousView: View = { ...this.view };
  private drawnView: View = { ...this.view };
  private progress = 0;
  private targetOpacity = 1;
  private pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  private time = 0;
  private frame = 0;
  private last = 0;
  private pending = 0;
  private sinceInput = 0;
  private introStep: number;
  private formed = false;
  private moving = false;
  private shown = true;
  private lost = false;

  /** Throws when WebGL is not available. */
  constructor(
    private canvas: HTMLCanvasElement | OffscreenCanvas,
    { isMobile, still, intro, pace = 1 }: StripOptions,
    private emit: (event: StripEvent) => void
  ) {
    const config = (this.config = isMobile ? MOBILE : DESKTOP);
    this.morphSpeed = still ? 0 : config.morphSpeed * pace;
    this.spinSpeed = still ? 0 : config.spinSpeed * pace;
    this.swayTwist = still ? 0 : config.swayTwist;
    this.swayTurn = still ? 0 : config.swayTurn;
    this.introStep = intro && !still ? 0 : INTRO_STEPS;

    const count = (config.segments + 1) * (config.rings + 1);
    this.rest = new Float32Array(count * 3);
    this.velocity = new Float32Array(count * 3);
    this.shape(0);
    this.positions = this.rest.slice();
    this.previous = this.rest.slice();
    this.drawn = this.rest.slice();

    const { rest } = this;
    const radii = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const distance = Math.hypot(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
      radii[i] = config.radius * (config.balls ? 1 : Math.max(0.4, 1 - distance * 0.5));
    }
    this.renderer = new StripRenderer(canvas, radii, config.balls);
    canvas.addEventListener("webglcontextlost", this.onContextLost);
    canvas.addEventListener("webglcontextrestored", this.onContextRestored);
    this.whirl(0);
  }

  handle(input: StripInput) {
    if (input.type === "size") {
      this.width = input.width;
      this.height = input.height;
      this.devicePixelRatio = input.pixelRatio;
      // On narrow screens, step back until the whole strip fits.
      const fit = (1.62 * StripRenderer.focal * input.height) / input.width;
      const restZ = this.config.balls ? Math.max(CAMERA_Z, fit) : CAMERA_Z;
      for (const view of [this.view, this.previousView, this.drawnView]) {
        view.cameraZ += restZ - this.restZ;
      }
      this.restZ = restZ;
      this.resize();
    } else if (input.type === "scroll") {
      this.progress = input.progress;
      this.targetOpacity = input.opacity;
    } else {
      const { pointer } = this;
      if (input.at) {
        [pointer.targetX, pointer.targetY] = input.at;
        // A new touch starts where the finger is, not where the last one ended.
        if (!pointer.active) [pointer.x, pointer.y] = input.at;
      }
      pointer.active = input.at !== null;
    }
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lost = true;
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onContextRestored);
  }

  private resize() {
    const ratio = Math.min(this.devicePixelRatio, this.config.maxPixelRatio * this.quality);
    this.renderer.resize(this.width, this.height, ratio);
    // A resize clears the canvas, so draw again right away.
    if (this.drawnView.opacity > 0) this.renderer.draw(this.drawn, this.drawnView);
  }

  private wake() {
    this.moving = true;
    this.sinceInput = 0;
    if (this.frame || this.lost || !this.width) return;
    if (this.view.opacity === 0 && this.targetOpacity === 0) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Runs only while something moves and the strip is visible. */
  private tick = (now: number) => {
    const interval = this.last ? now - this.last : STEP;
    const idle = this.swayTwist > 0 && this.sinceInput > CALM_AFTER && this.introStep >= INTRO_STEPS;
    if (idle && interval < IDLE_FRAME) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    this.last = now;
    if (!idle) this.adaptQuality(interval);

    this.pending += Math.min(interval, MAX_CATCH_UP);
    for (; this.pending >= STEP; this.pending -= STEP) {
      this.previous.set(this.positions);
      Object.assign(this.previousView, this.view);
      this.moving = this.advance();
    }
    if (!this.moving) this.pending = 0;
    this.blend(this.moving ? this.pending / STEP : 1);

    const shown = this.drawnView.opacity > 0;
    if (shown) this.renderer.draw(this.drawn, this.drawnView);
    if (shown !== this.shown) this.emit((this.shown = shown) ? "shown" : "hidden");
    if (!this.formed && this.introStep >= INTRO_STEPS * INTRO_FORMED) {
      this.formed = true;
      this.emit("formed");
    }

    const hidden = !shown && this.targetOpacity === 0;
    this.frame = this.moving && !hidden ? requestAnimationFrame(this.tick) : 0;
  };

  /** Prepares the frame to draw: `amount` of the way from the previous step to the last. */
  private blend(amount: number) {
    const { previous, positions, drawn, previousView, view, drawnView } = this;
    for (let i = 0; i < drawn.length; i++) {
      drawn[i] = previous[i] + (positions[i] - previous[i]) * amount;
    }
    this.whirl(amount);
    for (const key of ["cameraZ", "angle", "opacity"] as const) {
      drawnView[key] = previousView[key] + (view[key] - previousView[key]) * amount;
    }
  }

  /** Moves the points to draw to where they are in the opening. */
  private whirl(amount: number) {
    if (this.introStep >= INTRO_STEPS) return;
    const { drawn } = this;
    const progress = Math.max(0, this.introStep - 1 + amount) / INTRO_STEPS;
    for (let i = 0, point = 0; i < drawn.length; i += 3, point++) {
      const delay = scatter(point, 1) * INTRO_DELAY;
      const trip = INTRO_FASTEST + scatter(point, 2) * (INTRO_SLOWEST - INTRO_FASTEST);
      const left = 1 - Math.min(1, Math.max(0, progress - delay) / trip);
      // Both slow down softly; the shape closes before the turning ends.
      const spread = 1 + INTRO_SPREAD * left ** 4;
      const turn = -INTRO_TURN * (0.8 + 0.4 * scatter(point, 3)) * left ** 3;
      const cos = Math.cos(turn) * spread;
      const sin = Math.sin(turn) * spread;
      const x = drawn[i];
      const y = drawn[i + 1];
      drawn[i] = x * cos - y * sin;
      drawn[i + 1] = x * sin + y * cos;
    }
  }

  /** Moves everything by one step. Returns whether anything still moves visibly. */
  private advance() {
    const { view, pointer } = this;
    this.time += STEP / 1000;
    this.sinceInput++;
    if (this.introStep < INTRO_STEPS) this.introStep++;

    const targetZ = this.restZ - this.progress * CAMERA_TRAVEL;
    const targetAngle =
      this.progress * Math.PI * 1.5 +
      this.time * this.spinSpeed +
      Math.sin(this.time * 0.23) * this.swayTurn;
    view.cameraZ += (targetZ - view.cameraZ) * EASE;
    view.angle += (targetAngle - view.angle) * EASE;
    view.opacity += (this.targetOpacity - view.opacity) * EASE;
    if (Math.abs(this.targetOpacity - view.opacity) < 0.005) view.opacity = this.targetOpacity;

    // Pointer events arrive unevenly: follow them smoothly.
    pointer.x += (pointer.targetX - pointer.x) * FOLLOW;
    pointer.y += (pointer.targetY - pointer.y) * FOLLOW;

    if (this.morphSpeed || this.swayTwist) {
      this.shape(this.time * this.morphSpeed + Math.sin(this.time * 0.4) * this.swayTwist);
    }
    const pointsMove = this.movePoints();

    return (
      pointsMove ||
      this.introStep < INTRO_STEPS ||
      this.morphSpeed > 0 ||
      this.spinSpeed > 0 ||
      this.swayTwist > 0 ||
      view.opacity !== this.targetOpacity ||
      Math.abs(targetZ - view.cameraZ) > 0.001 ||
      Math.abs(targetAngle - view.angle) > 0.0005 ||
      Math.abs(pointer.targetX - pointer.x) + Math.abs(pointer.targetY - pointer.y) > 0.001
    );
  }

  private adaptQuality(interval: number) {
    // A single long gap is a pause, not a slow graphics card.
    if (interval > 200) return;
    this.slowFrames = interval > SLOW_FRAME ? this.slowFrames + 1 : 0;
    if (this.slowFrames < SLOW_FRAMES || this.quality < 0.7) return;
    this.slowFrames = 0;
    this.quality *= 0.8;
    this.resize();
  }

  /** Writes the undisturbed strip, twisted by `phase`, into `rest`. */
  private shape(phase: number) {
    const { rest } = this;
    const { segments, rings, halfTwists } = this.config;
    for (let column = 0, i = 0; column <= segments; column++) {
      const u = (column / segments) * Math.PI * 2;
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const twist = (halfTwists * u) / 2 + phase;
      const cosTwist = Math.cos(twist);
      const sinTwist = Math.sin(twist);
      for (let row = 0; row <= rings; row++, i += 3) {
        const v = row / rings - 0.5;
        const ring = 1 + v * cosTwist;
        rest[i] = ring * cosU;
        rest[i + 1] = ring * sinU;
        rest[i + 2] = v * sinTwist;
      }
    }
  }

  private movePoints() {
    const { pointer, view, rest, positions, velocity } = this;
    // The line from the camera through the pointer, in the strip's own rotation.
    const dirX = (pointer.x * this.width) / this.height / StripRenderer.focal;
    const dirY = pointer.y / StripRenderer.focal;
    const length = Math.hypot(dirX, dirY, 1);
    const cos = Math.cos(view.angle);
    const sin = Math.sin(view.angle);
    const rayX = (dirX * cos + dirY * sin) / length;
    const rayY = (dirY * cos - dirX * sin) / length;
    const rayZ = -1 / length;
    const reach = pointer.active ? PHYSICS.repelDistance ** 2 : 0;
    const { spring, repel } = PHYSICS;
    const calm = this.morphSpeed
      ? 0
      : Math.min(1, Math.max(0, this.sinceInput - CALM_AFTER) / CALM_STEPS);
    // While it sways, points keep moving, but only as fast as the sway needs.
    const damping = PHYSICS.damping * (this.swayTwist ? 1 : 1 - calm);
    const limit = this.swayTwist && calm ? SWAY_SPEED / calm ** 3 : Infinity;

    let fastest = 0;
    for (let i = 0; i < positions.length; i += 3) {
      let fx = (rest[i] - positions[i]) * spring;
      let fy = (rest[i + 1] - positions[i + 1]) * spring;
      let fz = (rest[i + 2] - positions[i + 2]) * spring;

      // Push points away from that line. Sizes grow with the distance to the
      // camera, so the push looks the same however far the page is scrolled.
      const z = positions[i + 2] - view.cameraZ;
      const along = positions[i] * rayX + positions[i + 1] * rayY + z * rayZ;
      if (along > 0.1) {
        const size = along / CAMERA_Z;
        const dx = (positions[i] - along * rayX) / size;
        const dy = (positions[i + 1] - along * rayY) / size;
        const dz = (z - along * rayZ) / size;
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared < reach) {
          // Fades out towards the edge. With a hard edge, points there would
          // bounce in and out forever and the strip could never rest.
          const fade = 1 - squared / reach;
          const push = (repel * size * fade) / (squared + 0.01) / (Math.sqrt(squared) || 1);
          fx += dx * push;
          fy += dy * push;
          fz += dz * push;
        }
      }

      let vx = (velocity[i] + fx) * damping;
      let vy = (velocity[i + 1] + fy) * damping;
      let vz = (velocity[i + 2] + fz) * damping;
      if (limit < Infinity) {
        const slow = Math.min(1, limit / (Math.hypot(vx, vy, vz) || 1));
        vx *= slow;
        vy *= slow;
        vz *= slow;
      }
      velocity[i] = vx;
      velocity[i + 1] = vy;
      velocity[i + 2] = vz;
      positions[i] += vx;
      positions[i + 1] += vy;
      positions[i + 2] += vz;
      fastest = Math.max(fastest, vx * vx + vy * vy + vz * vz);
    }
    return fastest > 1e-8;
  }

  private onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lost = true;
  };

  private onContextRestored = () => {
    this.lost = false;
    this.renderer.setUp();
    this.resize();
    this.wake();
  };
}
