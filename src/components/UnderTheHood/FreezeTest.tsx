import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { startStrip } from "src/components/MobiusStrip/startStrip";
import type { TitleAndText } from "src/constants/interfaces";

const FREEZE_MS = 2000;
const LESS_MOTION = "(prefers-reduced-motion: reduce)";

const watchMotion = (onChange: () => void) => {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** A small strip that runs only while it is on screen. */
const SmallStrip = ({ onPage, onFallback }: { onPage: boolean; onFallback?: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let strip: ReturnType<typeof startStrip> | undefined;

    const measure = () =>
      strip?.send({
        type: "size",
        width: host.clientWidth || 1,
        height: host.clientHeight || 1,
        pixelRatio: window.devicePixelRatio,
      });
    const start = () => {
      const still = window.matchMedia(LESS_MOTION).matches;
      strip = startStrip(
        host,
        { isMobile: true, still, intro: false, pace: 6 },
        () => {
          if (!onPage && strip && !strip.inWorker()) onFallback?.();
        },
        onPage
      );
      measure();
      if (!onPage && !strip.inWorker()) onFallback?.();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !strip) start();
      strip?.send({ type: "scroll", progress: 0, opacity: entry.isIntersecting ? 1 : 0 });
    });
    visibility.observe(host);
    const size = new ResizeObserver(measure);
    size.observe(host);
    return () => {
      visibility.disconnect();
      size.disconnect();
      strip?.stop();
    };
  }, [onPage, onFallback]);

  return <div className="hood-strip" ref={ref} aria-hidden="true" />;
};

/** Blocks the page on purpose: one strip stops with it, the other does not. */
export const FreezeTest = ({ title, text }: TitleAndText) => {
  const [state, setState] = useState<"ready" | "frozen" | "done">("ready");
  const [separate, setSeparate] = useState(true);
  const still = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(LESS_MOTION).matches,
    () => false
  );
  const onFallback = useCallback(() => setSeparate(false), []);

  const freeze = () => {
    setState("frozen");
    // Let the browser show the pressed button first.
    requestAnimationFrame(() =>
      setTimeout(() => {
        const until = performance.now() + FREEZE_MS;
        while (performance.now() < until);
        setState("done");
      }, 50)
    );
  };

  return (
    <div className="hood-tile hood-freeze">
      <h3>{title}</h3>
      <p>
        {text}{" "}
        {still
          ? "Your device asks for less motion, so the strips stand still."
          : "Watch which strip keeps spinning."}
      </p>
      <div className="hood-freeze-strips">
        <figure>
          <SmallStrip onPage />
          <figcaption>Runs with the page</figcaption>
        </figure>
        <figure>
          <SmallStrip onPage={false} onFallback={onFallback} />
          <figcaption>{separate ? "Runs in its own thread" : "Own thread: not in this browser"}</figcaption>
        </figure>
      </div>
      <div className="hood-action">
        <button onClick={freeze} disabled={state === "frozen"}>
          {state === "frozen" ? "Frozen…" : state === "done" ? "Freeze it again" : "Freeze for 2 seconds"}
        </button>
        <p role="status">
          {state === "done" &&
            (separate && !still
              ? "The page stood still. The strip in its own thread did not notice, and the one at the top of this page works the same way."
              : "The page stood still for two seconds.")}
        </p>
      </div>
    </div>
  );
};
