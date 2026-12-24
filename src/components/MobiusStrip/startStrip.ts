import { StripEngine, type StripEvent, type StripInput, type StripOptions } from "./engine";
import type { WorkerInput, WorkerOutput } from "./worker";

/**
 * Starts the strip inside `host`, in a worker when the browser can do that,
 * otherwise on the main thread. Creates its own canvas, because a canvas that
 * was handed to a worker can never be used again.
 */
export function startStrip(
  host: HTMLElement,
  options: StripOptions,
  onEvent: (event: StripEvent | "failed") => void,
  /** Keep it on the main thread even when a worker is possible. */
  onPage = false
) {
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

  const startHere = () => {
    worker?.terminate();
    worker = undefined;
    newCanvas();
    try {
      engine = new StripEngine(canvas, options, onEvent);
      latest.forEach((input) => engine?.handle(input));
    } catch (error) {
      console.warn("Möbius strip is not shown:", error);
      onEvent("failed");
    }
  };

  newCanvas();
  if (!onPage && typeof Worker === "function" && "transferControlToOffscreen" in canvas!) {
    try {
      worker = new Worker(new URL("./worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<WorkerOutput>) => {
        if (data === "failed") startHere();
        else onEvent(data);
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
    /** Whether it runs apart from the page. */
    inWorker: () => worker !== undefined,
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
