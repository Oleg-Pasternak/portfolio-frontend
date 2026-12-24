import { type RefObject, useEffect, useRef } from "react";
import { flushSync } from "react-dom";

/** Sends the current values of a demo to the code shown next to it. */
export type Report = (values: Record<string, string | number>) => void;

export interface DemoProps {
  report: Report;
  /** The laptop picture of the project. */
  picture?: string;
}

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `draw` on every frame, but only while the element is on the screen. */
export const useFrames = (ref: RefObject<HTMLElement | null>, draw: (seconds: number) => void) => {
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    const loop = (time: number) => {
      latest.current(time / 1000);
      frame = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(loop);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
};

/**
 * Changes the layout and lets every `[data-moves]` element glide from its old
 * place to the new one. Returns the longest way one of them had to go.
 */
export const glide = (container: HTMLElement, change: () => void) => {
  const parts = Array.from(container.querySelectorAll<HTMLElement>("[data-moves]"));
  const before = parts.map((part) => part.getBoundingClientRect());
  flushSync(change);
  let longest = 0;
  parts.forEach((part, index) => {
    part.getAnimations().forEach((animation) => animation.cancel());
    const after = part.getBoundingClientRect();
    const x = before[index].left - after.left;
    const y = before[index].top - after.top;
    longest = Math.max(longest, Math.hypot(x, y));
    if (prefersStill() || (!x && !y)) return;
    part.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
      duration: 700,
      delay: index * 25,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      fill: "backwards",
    });
  });
  return Math.round(longest);
};

/** Where the pointer is inside an element, from 0 to 1. */
export const placeIn = (event: React.PointerEvent<HTMLElement>) => {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
};
