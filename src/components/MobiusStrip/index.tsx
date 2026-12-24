import React, { useEffect, useRef, useState } from "react";
import { StripEngine, type StripInput, type StripOptions } from "./engine";
import type { WorkerInput, WorkerOutput } from "./worker";

const MOBILE_QUERY = "(max-width: 768px)";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Starts the strip inside `host`, in a worker when the browser can do that,
 * otherwise on the main thread. Creates its own canvas, because a canvas that
 * was handed to a worker can never be used again.
 */
function startStrip(host: HTMLElement, options: StripOptions, onFailed: () => void) {
  let canvas: HTMLCanvasElement;
  let worker: Worker | undefined;
  let engine: StripEngine | undefined;
  // The latest of each input, to repeat when the main thread takes over.
  const latest = new Map<StripInput["type"], StripInput>();

  const newCanvas = () => {
    canvas?.remove();
    canvas = document.createElement("canvas");
    host.append(canvas);
  };
  const onShown = (shown: boolean) => {
    canvas.style.visibility = shown ? "" : "hidden";
  };

  const startHere = () => {
    worker?.terminate();
    worker = undefined;
    newCanvas();
    try {
      engine = new StripEngine(canvas, options, onShown);
      latest.forEach((input) => engine?.handle(input));
    } catch (error) {
      console.warn("Möbius strip is not shown:", error);
      onFailed();
    }
  };

  newCanvas();
  if (typeof Worker === "function" && "transferControlToOffscreen" in canvas!) {
    try {
      worker = new Worker(new URL("./worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<WorkerOutput>) => {
        if (data.type === "failed") startHere();
        else onShown(data.shown);
      };
      // The worker's script could not be loaded.
      worker.onerror = startHere;
      const offscreen = canvas!.transferControlToOffscreen();
      const start: WorkerInput = { type: "start", canvas: offscreen, options };
      worker.postMessage(start, [offscreen]);
    } catch {
      startHere();
    }
  } else {
    startHere();
  }

  return {
    send(input: StripInput) {
      latest.set(input.type, input);
      if (worker) worker.postMessage(input);
      else engine?.handle(input);
    },
    stop() {
      worker?.terminate();
      engine?.destroy();
      canvas.remove();
    },
  };
}

const MobiusStrip: React.FC = () => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || isMobile === null) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const strip = startStrip(host, { isMobile, still }, () => {
      // Without the light strip behind it, dark text needs the light background.
      if (!isMobile) document.body.style.backgroundColor = "";
    });

    let width = 0;
    let height = 0;
    let scrollRange = 1;
    let dark = false;
    let sent = "";

    const onScroll = () => {
      const progress = clamp01(window.scrollY / scrollRange);
      const opacity = isMobile
        ? 1 - clamp01((window.scrollY / height - 0.35) / 0.4)
        : 1 - clamp01((progress - 0.1) / 0.05);

      // The page behind the strip is always dark, so only the text changes
      // colour as the strip fades. Changing the background repaints everything.
      if (!isMobile && opacity < 0.5 !== dark) {
        dark = !dark;
        document.body.style.color = dark ? "#fff" : "";
      }

      // Further down the page nothing changes for a hidden strip.
      const next = opacity > 0 ? `${progress} ${opacity}` : "hidden";
      if (next === sent) return;
      sent = next;
      strip.send({ type: "scroll", progress, opacity });
    };

    const measure = () => {
      scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextWidth = host.clientWidth || 1;
      const nextHeight = host.clientHeight || 1;
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        strip.send({ type: "size", width, height, pixelRatio: window.devicePixelRatio });
      }
      onScroll();
    };

    const onPointer = (event: PointerEvent) => {
      // Nothing to push while the strip is hidden.
      if (sent === "hidden") return;
      strip.send({
        type: "pointer",
        at: [(event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2],
      });
    };
    const onRelease = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") strip.send({ type: "pointer", at: null });
    };

    measure();
    // On desktop the strip starts as if the pointer rests on its middle.
    if (!isMobile) strip.send({ type: "pointer", at: [0, 0] });

    // The page grows as blocks and images load, which changes the scroll range.
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    observer.observe(host);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });

    return () => {
      strip.stop();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      if (!isMobile) document.body.style.color = "";
    };
  }, [isMobile]);

  return <div ref={hostRef} className="mobius" aria-hidden="true" />;
};

export default MobiusStrip;
