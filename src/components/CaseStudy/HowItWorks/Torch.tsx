import React, { useRef, useState } from "react";
import { type DemoProps, placeIn, prefersStill, useFrames } from "./tools";

// Where they are on the screen, from 0 to 1
const THINGS = [
  { name: "red book", x: 0.556, y: 0.668 },
  { name: "green lamp", x: 0.92, y: 0.44 },
  { name: "plant", x: 0.427, y: 0.41 },
];
const REACH = 0.08;

/** Heroes of Light: a dark room and a torch that finds what is hidden in it. */
export const Torch = ({ report, picture }: DemoProps) => {
  const roomRef = useRef<HTMLDivElement>(null);
  const light = useRef({ x: 0.3, y: 0.5 });
  const target = useRef<{ x: number; y: number } | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const all = found.length === THINGS.length;

  useFrames(roomRef, (seconds) => {
    const room = roomRef.current;
    if (!room) return;
    const still = prefersStill();
    // Nobody holds the torch yet: it looks around by itself.
    const goal = target.current ?? {
      x: still ? 0.3 : 0.32 + Math.sin(seconds * 0.6) * 0.16,
      y: still ? 0.5 : 0.7 + Math.cos(seconds * 0.8) * 0.1,
    };
    const { x, y } = light.current;
    const next = { x: x + (goal.x - x) * 0.14, y: y + (goal.y - y) * 0.14 };
    light.current = next;
    const flicker = still ? 1 : 1 + Math.sin(seconds * 11) * 0.015 + Math.sin(seconds * 23) * 0.01;
    room.style.setProperty("--x", `${next.x * 100}%`);
    room.style.setProperty("--y", `${next.y * 100}%`);
    room.style.setProperty("--flicker", String(flicker));

    const shape = room.clientHeight / room.clientWidth;
    const near = (thing: (typeof THINGS)[number]) =>
      Math.hypot(next.x - thing.x, (next.y - thing.y) * shape);
    const closest = THINGS.reduce((a, b) => (near(b) < near(a) ? b : a));
    report({ x: next.x.toFixed(2), y: next.y.toFixed(2), distance: near(closest).toFixed(2) });
    if (target.current && near(closest) < REACH && !found.includes(closest.name)) {
      const names = [...found, closest.name];
      setFound(names);
      report({ found: names.length });
    }
  });

  const follow = (event: React.PointerEvent<HTMLElement>) => {
    target.current = placeIn(event);
  };
  const restart = () => {
    setFound([]);
    target.current = null;
    report({ found: 0 });
  };

  return (
    <>
      <div className="demo-buttons torch-list" aria-live="polite">
        {THINGS.map(({ name }) => (
          <span key={name} className={found.includes(name) ? "is-found" : undefined}>
            {name}
          </span>
        ))}
        {all && <button onClick={restart}>Turn the light off</button>}
      </div>
      <div
        className={all ? "torch is-light" : "torch"}
        ref={roomRef}
        onPointerMove={follow}
        onPointerDown={follow}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture && <img src={picture} alt="A painted room with a blue 3D hero" draggable={false} />}
        <div className="torch-dark" />
        {THINGS.filter(({ name }) => found.includes(name)).map(({ name, x, y }) => (
          <i key={name} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
        ))}
      </div>
    </>
  );
};
