import { StripEngine, type StripInput, type StripOptions } from "./engine";

export type WorkerInput =
  | { type: "start"; canvas: OffscreenCanvas; options: StripOptions }
  | StripInput;

/** What the page hears back: not possible here, or shown/hidden. */
export type WorkerOutput = { type: "failed" } | { type: "shown"; shown: boolean };

// The project's types describe a page; a worker's postMessage takes only the message.
const reply = (message: WorkerOutput) =>
  (self as unknown as { postMessage(message: WorkerOutput): void }).postMessage(message);

let engine: StripEngine | undefined;

self.addEventListener("message", ({ data }: MessageEvent<WorkerInput>) => {
  if (data.type !== "start") {
    engine?.handle(data);
    return;
  }
  try {
    // Some browsers have canvases in workers, but no frames to draw them on.
    if (typeof requestAnimationFrame !== "function") throw new Error("No animation frames");
    engine = new StripEngine(data.canvas, data.options, (shown) => reply({ type: "shown", shown }));
  } catch {
    reply({ type: "failed" });
  }
});
