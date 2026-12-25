import { gsap } from "gsap";
import Lenis from "lenis";

/**
 * Lenis moves the page, smoothly, for the mouse wheel, the trackpad and the keys. Fingers are
 * left to the browser; common.scss says on which screens it may scroll by itself.
 */
export const startSmoothScroll = () => {
  const lenis = new Lenis({
    lerp: 0.1,
    touchMultiplier: 1.5,
    smoothKeyboard: true,
    // Lenis ignores a step that only goes sideways, and the browser then takes over the rest
    // of that trackpad gesture. Where it may scroll too, both at once would shake the page.
    virtualScroll: ({ event, deltaX, deltaY }) => {
      if (event.type !== "wheel") return true;
      // Fingers seldom start exactly straight. A swipe back to the last page is larger.
      const slip = deltaY === 0 && Math.abs(deltaX) < 3;
      if (event.cancelable && !slip) return true;
      if (getComputedStyle(document.documentElement).overflowY === "hidden") return true;
      if (event.cancelable) {
        // Long lines of code can be moved sideways
        if (!(event.target as Element).closest("pre")) event.preventDefault();
        return true;
      }
      // Too late, the browser has this gesture: leave it alone
      stopGlide();
      return false;
    },
  });

  // While the page glides, Lenis overrules everything else that moves it: a link to a section,
  // "Back to top", the project names or the Tab key.
  const stopGlide = () => {
    if (lenis.isScrolling === "smooth") lenis.reset();
  };
  const onClick = (event: MouseEvent) => {
    if ((event.target as Element).closest("a, button")) stopGlide();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Tab") stopGlide();
  };
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKeyDown, true);

  const raf = () => lenis.raf(performance.now());
  gsap.ticker.add(raf);

  return {
    lenis,
    /** Without gliding, for a page that has just opened. */
    toTop: () => {
      lenis.stop();
      lenis.scrollTo(0, { immediate: true });
      lenis.start();
      window.scrollTo(0, 0);
    },
    stop: () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKeyDown, true);
      gsap.ticker.remove(raf);
      lenis.destroy();
    },
  };
};
