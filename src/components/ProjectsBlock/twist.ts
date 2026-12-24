import { gsap } from "gsap";

// The picture is cut into flat bands that turn one after another, so it twists
// like a strip of paper. Only transforms change, which is cheap to draw.
const DURATION = 1.1;
// How much of the turn is spent waiting for the bands before.
const SPREAD = 0.45;

const ease = gsap.parseEase("power2.inOut");

export interface Twist {
  /** Turns to a project. During a turn it goes on to the last one asked for. */
  show: (index: number) => void;
  stop: () => void;
}

/**
 * `bands` holds one element per band with two pictures in it; `tints` are the
 * two background layers. `onRest` tells which project lies flat, or null from
 * the start of a turn to its end: that is when the bands have to be on screen.
 */
export const createTwist = (
  bands: HTMLElement,
  tints: [HTMLElement, HTMLElement],
  projects: { picture: string; color: string }[],
  onRest: (index: number | null) => void
): Twist => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const strips = Array.from(bands.children) as HTMLElement[];
  const [below, above] = tints;
  let shown = 0;
  let wanted = 0;
  let turn: gsap.core.Tween | undefined;

  const draw = (progress: number, direction: number) => {
    strips.forEach((strip, index) => {
      const order = index / (strips.length - 1);
      const wait = (direction > 0 ? order : 1 - order) * SPREAD;
      const part = ease(gsap.utils.clamp(0, 1, (progress - wait) / (1 - SPREAD)));
      const isNext = part >= 0.5;
      // Past the edge the next picture is on the back, so it is never mirrored.
      const angle = (part - (isNext ? 1 : 0)) * 180 * direction;
      strip.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
      // Darker while turned away from the light.
      strip.style.opacity = String(1 - 0.6 * Math.sin(part * Math.PI));
      (strip.children[0] as HTMLElement).style.visibility = isNext ? "hidden" : "inherit";
      (strip.children[1] as HTMLElement).style.visibility = isNext ? "inherit" : "hidden";
    });
  };

  const start = () => {
    const next = wanted;
    if (still) {
      // Less motion is asked for: no turn, just the next picture.
      shown = next;
      below.style.backgroundColor = projects[next].color;
      onRest(shown);
      return;
    }

    const direction = next > shown ? 1 : -1;
    for (const strip of strips) {
      [shown, next].forEach((project, side) => {
        (strip.children[side] as HTMLElement).style.backgroundImage = `url("${projects[project].picture}")`;
      });
    }
    above.style.backgroundColor = projects[next].color;
    draw(0, direction);
    onRest(null);

    const state = { progress: 0 };
    turn = gsap.to(state, {
      progress: 1,
      duration: DURATION,
      ease: "none",
      onUpdate: () => {
        draw(state.progress, direction);
        above.style.opacity = String(state.progress);
      },
      onComplete: () => {
        turn = undefined;
        shown = next;
        below.style.backgroundColor = projects[next].color;
        above.style.opacity = "0";
        if (wanted !== shown) {
          start();
          return;
        }
        onRest(shown);
      },
    });
  };

  return {
    show: (index) => {
      wanted = index;
      if (!turn && wanted !== shown) start();
    },
    stop: () => {
      turn?.kill();
    },
  };
};
