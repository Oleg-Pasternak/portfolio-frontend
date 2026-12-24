import { gsap } from "gsap";

/**
 * The round cursor. Near and over links it grows and is pulled towards the link,
 * and the link moves a little with the pointer. Over pictures that
 * are links it grows more, and the picture shifts slightly.
 */

// Links attract from this far, in pixels, and let go a little further away, so
// the cursor does not flicker at the border.
const REACH = 40;
const LET_GO = 52;
// Pictures smaller than this are icons.
const PICTURE_WIDTH = 200;
// Ring sizes as a share of its full size in CSS.
const RING = { none: 0.1, link: 0.6, picture: 1 };
const LINK_SHIFT = { share: 0.25, max: 8 };
const PULL = { share: 0.5, max: 16 };
const PICTURE_SHIFT = 0.015;
const PICTURE_SCALE = 1.04;

type Kind = keyof typeof RING;

interface Target {
  kind: Kind;
  /** What the pointer is on. */
  element: Element | null;
  /** What moves with the pointer, if anything. */
  moving: HTMLElement | null;
}

const NOTHING: Target = { kind: "none", element: null, moving: null };

const isPicture = (element?: Element | null): element is HTMLElement =>
  !!element && element.clientWidth >= PICTURE_WIDTH;

/** Where an element is without the shift it already has. */
const restingRect = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return {
    left: left - Number(gsap.getProperty(element, "x")),
    top: top - Number(gsap.getProperty(element, "y")),
    width,
    height,
  };
};

type Point = { x: number; y: number };

/** Distance from the pointer to the edge of an element; 0 when it is over it. */
const distanceTo = (element: HTMLElement, { x, y }: Point) => {
  const { left, top, width, height } = restingRect(element);
  if (!width || !height) return Infinity;
  return Math.hypot(
    Math.max(left - x, 0, x - left - width),
    Math.max(top - y, 0, y - top - height)
  );
};

const linkTarget = (link: HTMLElement): Target => ({
  kind: "link",
  element: link,
  moving: link.querySelector<HTMLElement>("[data-magnet]") ?? link,
});

/** The closest link that attracts the pointer from where it is. */
const findNearLink = (pointer: Point, current: Element | null) => {
  let nearest: HTMLElement | null = null;
  let shortest = Infinity;
  for (const link of document.querySelectorAll<HTMLElement>("a, button")) {
    // A button inside a link counts as that link.
    if (link.tagName === "BUTTON" && link.closest("a")) continue;
    const distance = distanceTo(link, pointer);
    if (distance > (link === current ? LET_GO : REACH) || distance >= shortest) continue;
    if (isPicture(link.querySelector("img, video"))) continue;
    if (getComputedStyle(link).pointerEvents === "none") continue;
    nearest = link;
    shortest = distance;
  }
  return nearest;
};

const findTarget = (at: Element | null, pointer: Point, current: Element | null): Target => {
  const link = at?.closest<HTMLElement>("a") ?? at?.closest<HTMLElement>("button");
  const picture = link?.querySelector<HTMLElement>("img, video");
  if (isPicture(picture)) return { kind: "picture", element: picture, moving: picture };
  const attracting = link ?? findNearLink(pointer, current);
  return attracting ? linkTarget(attracting) : NOTHING;
};

export const startMagneticCursor = (cursor: HTMLElement) => {
  // Touch screens have no pointer to follow.
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return { refresh: () => {}, stop: () => {} };
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [dot, ring] = Array.from(cursor.children);
  gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
  gsap.set(ring, { scale: RING.none, opacity: 0 });

  const follow = { duration: 0.3, ease: "power2.out" };
  const moveX = gsap.quickTo(cursor, "x", follow);
  const moveY = gsap.quickTo(cursor, "y", follow);
  const pointer = { x: -100, y: -100 };
  let target = NOTHING;
  let frame = 0;

  const hold = ({ kind, moving }: Target) => {
    if (still || !moving || kind !== "link") return;
    // CSS transitions of transforms would fight with this movement.
    moving.style.transitionProperty = "color, background-color, border-color, filter";
    // Transforms do nothing on inline text.
    if (getComputedStyle(moving).display === "inline") moving.style.display = "inline-block";
  };

  const release = ({ kind, moving }: Target) => {
    if (still || !moving) return;
    gsap.to(moving, {
      x: 0,
      y: 0,
      scale: 1,
      duration: kind === "link" ? 0.7 : 0.5,
      ease: kind === "link" ? "elastic.out(1, 0.5)" : "power2.out",
      overwrite: "auto",
      onComplete: () => {
        gsap.set(moving, { clearProps: "transform" });
        if (kind !== "link") return;
        moving.style.transitionProperty = "";
        moving.style.display = "";
      },
    });
  };

  const change = (next: Target) => {
    if (next.moving !== target.moving) {
      release(target);
      hold(next);
    }
    if (next.kind !== target.kind) {
      gsap.to(ring, { scale: RING[next.kind], opacity: next.kind === "none" ? 0 : 1, ...follow });
      gsap.to(dot, { scale: next.kind === "link" ? 0 : 1, ...follow });
    }
    target = next;
  };

  const update = (at: Element | null) => {
    const next = findTarget(at, pointer, target.element);
    if (next.element !== target.element) change(next);

    const { kind, moving } = target;
    if (still || !moving) {
      moveX(pointer.x);
      moveY(pointer.y);
      return;
    }
    const rect = restingRect(moving);
    const fromX = pointer.x - rect.left - rect.width / 2;
    const fromY = pointer.y - rect.top - rect.height / 2;

    if (kind === "picture") {
      moveX(pointer.x);
      moveY(pointer.y);
      const share = PICTURE_SHIFT * 2;
      gsap.to(moving, {
        x: gsap.utils.clamp(-rect.width * PICTURE_SHIFT, rect.width * PICTURE_SHIFT, fromX * share),
        y: gsap.utils.clamp(-rect.height * PICTURE_SHIFT, rect.height * PICTURE_SHIFT, fromY * share),
        scale: PICTURE_SCALE,
        duration: 0.6,
        ease: "power2.out",
        overwrite: "auto",
      });
      return;
    }
    // Weaker at the end of its reach, full over the link.
    const strength = Math.max(0.3, 1 - (distanceTo(moving, pointer) / LET_GO) * 0.7);
    const pull = gsap.utils.clamp(-PULL.max * strength, PULL.max * strength);
    moveX(pointer.x - pull(fromX * PULL.share));
    moveY(pointer.y - pull(fromY * PULL.share));
    const shift = gsap.utils.clamp(-LINK_SHIFT.max * strength, LINK_SHIFT.max * strength);
    gsap.to(moving, {
      x: shift(fromX * LINK_SHIFT.share),
      y: shift(fromY * LINK_SHIFT.share),
      duration: 0.4,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  /** Looks at what is under the pointer, at most once per frame. */
  const refresh = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update(document.elementFromPoint(pointer.x, pointer.y));
    });
  };
  const onMouseMove = (event: MouseEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    refresh();
  };
  // The page moves away under the pointer. Only matters while something is held.
  const onScroll = () => {
    if (target.element) refresh();
  };
  const onLeave = () => change(NOTHING);

  window.addEventListener("mousemove", onMouseMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);

  return {
    refresh,
    stop: () => {
      cancelAnimationFrame(frame);
      release(target);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      gsap.killTweensOf([cursor, dot, ring]);
    },
  };
};
