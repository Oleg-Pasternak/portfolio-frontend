import { StripRenderer } from "./renderer";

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
  // The strip rests until the pointer or the scroll position moves it.
  morphSpeed: 0,
  spinSpeed: 0,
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
};

// Per 1/60 s; the step scales them to the time that really passed.
const PHYSICS = { spring: 0.01, damping: 0.9, repel: 0.01, repelDistance: 0.5 };
const STEP = 1000 / 60;
const CAMERA_Z = 5;
const CAMERA_TRAVEL = 45;

// Below about 45 fps for this many frames in a row, draw fewer pixels.
const SLOW_FRAME = 22;
const SLOW_FRAMES = 40;

export interface StripOptions {
  isMobile: boolean;
  /** Reduced motion: no movement of its own. */
  still: boolean;
}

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
  private renderer: StripRenderer;

  private rest: Float32Array;
  private positions: Float32Array;
  private velocity: Float32Array;

  private width = 0;
  private height = 0;
  private devicePixelRatio = 1;
  private quality = 1;
  private slowFrames = 0;

  private restZ = CAMERA_Z;
  private view = { cameraZ: CAMERA_Z, angle: 0, opacity: 1 };
  private progress = 0;
  private targetOpacity = 1;
  private pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  private time = 0;
  private frame = 0;
  private last = 0;
  private shown = true;
  private lost = false;

  /** Throws when WebGL is not available. */
  constructor(
    private canvas: HTMLCanvasElement | OffscreenCanvas,
    { isMobile, still }: StripOptions,
    private onShown: (shown: boolean) => void
  ) {
    const config = (this.config = isMobile ? MOBILE : DESKTOP);
    this.morphSpeed = still ? 0 : config.morphSpeed;
    this.spinSpeed = still ? 0 : config.spinSpeed;

    const count = (config.segments + 1) * (config.rings + 1);
    this.rest = new Float32Array(count * 3);
    this.velocity = new Float32Array(count * 3);
    this.shape(0);
    this.positions = this.rest.slice();

    const { rest } = this;
    const radii = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const distance = Math.hypot(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
      radii[i] = config.radius * (config.balls ? 1 : Math.max(0.4, 1 - distance * 0.5));
    }
    this.renderer = new StripRenderer(canvas, radii, config.balls);
    canvas.addEventListener("webglcontextlost", this.onContextLost);
    canvas.addEventListener("webglcontextrestored", this.onContextRestored);
  }

  handle(input: StripInput) {
    if (input.type === "size") {
      this.width = input.width;
      this.height = input.height;
      this.devicePixelRatio = input.pixelRatio;
      // On narrow screens, step back until the whole strip fits.
      const fit = (1.62 * StripRenderer.focal * input.height) / input.width;
      const restZ = this.config.balls ? Math.max(CAMERA_Z, fit) : CAMERA_Z;
      this.view.cameraZ += restZ - this.restZ;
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
    if (this.view.opacity > 0) this.renderer.draw(this.positions, this.view);
  }

  private wake() {
    if (this.frame || this.lost || !this.width) return;
    if (this.view.opacity === 0 && this.targetOpacity === 0) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Runs only while something moves and the strip is visible. */
  private tick = (now: number) => {
    const { view, pointer } = this;
    const interval = this.last ? now - this.last : STEP;
    const elapsed = Math.min(interval, STEP * 3);
    this.last = now;
    this.time += elapsed / 1000;
    this.adaptQuality(interval);

    const targetZ = this.restZ - this.progress * CAMERA_TRAVEL;
    const targetAngle = this.progress * Math.PI * 1.5 + this.time * this.spinSpeed;
    const ease = 1 - Math.exp(-elapsed / 80);
    view.cameraZ += (targetZ - view.cameraZ) * ease;
    view.angle += (targetAngle - view.angle) * ease;
    view.opacity += (this.targetOpacity - view.opacity) * ease;
    if (Math.abs(this.targetOpacity - view.opacity) < 0.005) view.opacity = this.targetOpacity;

    // Pointer events arrive unevenly: follow them smoothly.
    const follow = 1 - Math.exp(-elapsed / 30);
    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.y += (pointer.targetY - pointer.y) * follow;

    if (this.morphSpeed) this.shape(this.time * this.morphSpeed);
    // Every frame moves by exactly its own duration, split when it was long.
    const steps = Math.ceil(elapsed / STEP - 0.25) || 1;
    let moving = this.morphSpeed > 0 || this.spinSpeed > 0;
    for (let i = 0; i < steps; i++) moving = this.step(elapsed / STEP / steps) || moving;

    moving =
      moving ||
      view.opacity !== this.targetOpacity ||
      Math.abs(targetZ - view.cameraZ) > 0.001 ||
      Math.abs(targetAngle - view.angle) > 0.0005 ||
      Math.abs(pointer.targetX - pointer.x) + Math.abs(pointer.targetY - pointer.y) > 0.001;

    const shown = view.opacity > 0;
    if (shown) this.renderer.draw(this.positions, view);
    if (shown !== this.shown) this.onShown((this.shown = shown));

    const hidden = !shown && this.targetOpacity === 0;
    this.frame = moving && !hidden ? requestAnimationFrame(this.tick) : 0;
  };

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

  /** Moves the points by `h` sixtieths of a second. Returns whether anything still moves visibly. */
  private step(h: number) {
    const { pointer, view, rest, positions, velocity } = this;
    // Pointer on a sphere 5 units from the camera, in the strip's own rotation.
    const dirX = (pointer.x * this.width) / this.height / StripRenderer.focal;
    const dirY = pointer.y / StripRenderer.focal;
    const scale = 5 / Math.hypot(dirX, dirY, 1);
    const cos = Math.cos(view.angle);
    const sin = Math.sin(view.angle);
    const px = dirX * scale * cos + dirY * scale * sin;
    const py = dirY * scale * cos - dirX * scale * sin;
    const pz = view.cameraZ - scale;
    const reach = pointer.active ? PHYSICS.repelDistance ** 2 : 0;
    const spring = PHYSICS.spring * h;
    const repel = PHYSICS.repel * h;
    const damping = PHYSICS.damping ** h;

    let fastest = 0;
    for (let i = 0; i < positions.length; i += 3) {
      let fx = (rest[i] - positions[i]) * spring;
      let fy = (rest[i + 1] - positions[i + 1]) * spring;
      let fz = (rest[i + 2] - positions[i + 2]) * spring;

      const dx = positions[i] - px;
      const dy = positions[i + 1] - py;
      const dz = positions[i + 2] - pz;
      const squared = dx * dx + dy * dy + dz * dz;
      if (squared < reach) {
        const push = repel / (squared + 0.01) / (Math.sqrt(squared) || 1);
        fx += dx * push;
        fy += dy * push;
        fz += dz * push;
      }

      const vx = (velocity[i] = (velocity[i] + fx) * damping);
      const vy = (velocity[i + 1] = (velocity[i + 1] + fy) * damping);
      const vz = (velocity[i + 2] = (velocity[i + 2] + fz) * damping);
      positions[i] += vx * h;
      positions[i + 1] += vy * h;
      positions[i + 2] += vz * h;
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
