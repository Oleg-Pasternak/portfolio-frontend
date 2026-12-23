/**
 * Calls back with the scroll position at most once per frame, and once right
 * away. Returns a function that stops it.
 */
export const onScrollFrame = (callback: (scrollY: number) => void) => {
  let frame = 0;
  const run = () => {
    frame = 0;
    callback(window.scrollY);
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };

  run();
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
  };
};
