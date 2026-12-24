import React, { useRef, useState } from "react";
import { type DemoProps, prefersStill, useFrames } from "./tools";

const FLOOR = -40;

/** Loudness of a simple drum beat in dB, `beat` beats from the start. */
const levelAt = (beat: number) => {
  const kick = Math.exp(-(beat % 1) * 5);
  const snare = 0.6 * Math.exp(-((beat + 1.5) % 2) * 7);
  const hat = 0.16 * Math.exp(-(beat % 0.25) * 14);
  return Math.max(FLOOR, 20 * Math.log10(Math.min(1, kick + snare + hat) + 0.001));
};

const reductionOf = (level: number, threshold: number, ratio: number) => {
  const over = level - threshold;
  return over > 0 ? over * (1 - 1 / ratio) : 0;
};

const loud = (level: number) => (level - FLOOR) / -FLOOR;

/** Monomono: what a compressor does to a sound, drawn while it plays. */
export const Compressor = ({ report }: DemoProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const needleRef = useRef<HTMLElement>(null);
  const needle = useRef(0);
  const [threshold, setThreshold] = useState(-18);
  const [ratio, setRatio] = useState(4);

  useFrames(boxRef, (now) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const seconds = prefersStill() ? 10 : now;
    const scale = Math.min(2, window.devicePixelRatio);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    const middle = height / 2;
    const beats = width < 500 ? 3 : 5;
    const step = 5;
    // Bars belong to moments in time, so they slide instead of flicker.
    const perBar = (beats * step) / width;
    const last = Math.floor((seconds * 1.6) / perBar);
    const shift = ((seconds * 1.6) / perBar - last) * step;
    for (let bar = 0; bar * step < width + step; bar++) {
      const level = levelAt(Math.max(0, last - bar) * perBar);
      const before = loud(level) * middle * 0.92;
      const after = loud(level - reductionOf(level, threshold, ratio)) * middle * 0.92;
      const x = width - bar * step - shift;
      context.fillStyle = "rgba(255, 255, 255, 0.28)";
      context.fillRect(x, middle - before, 3, before * 2);
      context.fillStyle = "#ffb02e";
      context.fillRect(x, middle - after, 3, after * 2);
    }
    const line = loud(threshold) * middle * 0.92;
    context.fillStyle = "#ffffff";
    context.fillRect(0, middle - line, width, 1);
    context.fillRect(0, middle + line, width, 1);

    const reduction = reductionOf(levelAt(last * perBar), threshold, ratio);
    // Quick to move, slow to come back, like a real needle
    needle.current += (reduction - needle.current) * (reduction > needle.current ? 0.5 : 0.08);
    needleRef.current?.style.setProperty("--turn", `${45 - needle.current * 3}deg`);
    report({ reduction: needle.current.toFixed(1) });
  });

  return (
    <div className="compressor" ref={boxRef}>
      <canvas ref={canvasRef} role="img" aria-label="A drum beat before and after the compressor" />
      <div className="compressor-panel">
        <label>
          <span>
            Threshold <b>{threshold} dB</b>
          </span>
          <input
            type="range"
            min={-36}
            max={0}
            value={threshold}
            onChange={({ target }) => {
              setThreshold(Number(target.value));
              report({ threshold: target.value });
            }}
          />
        </label>
        <label>
          <span>
            Ratio <b>{ratio}:1</b>
          </span>
          <input
            type="range"
            min={1}
            max={20}
            value={ratio}
            onChange={({ target }) => {
              setRatio(Number(target.value));
              report({ ratio: target.value });
            }}
          />
        </label>
        <div className="compressor-meter" aria-hidden>
          <i ref={needleRef} />
          <span>Reduction</span>
        </div>
      </div>
    </div>
  );
};
