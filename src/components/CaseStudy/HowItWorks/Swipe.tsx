import React, { useRef, useState } from "react";
import { type DemoProps, prefersStill } from "./tools";

const CARDS = ["Food menu", "Drinks menu", "Café", "Working hours", "41 Dzirnavu"];
const FAR = 110;
const FAST = 0.5;

/** Zivju Lete: cards that fly away when they are thrown, or come back. */
export const Swipe = ({ report }: DemoProps) => {
  const [top, setTop] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; x: number; time: number; speed: number } | null>(null);
  const flying = useRef(false);

  const place = (x: number) => {
    const card = cardRef.current;
    if (card) card.style.transform = `translateX(${x}px) rotate(${x / 18}deg)`;
  };

  const finish = (x: number, side: number) => {
    const card = cardRef.current;
    if (!card || flying.current) return;
    const start = `translateX(${x}px) rotate(${x / 18}deg)`;
    card.style.transform = "";
    if (!side) {
      card.animate([{ transform: start }, { transform: "none" }], {
        duration: prefersStill() ? 0 : 500,
        easing: "cubic-bezier(0.3, 1.6, 0.5, 1)",
      });
      return;
    }
    flying.current = true;
    const flight = card.animate(
      [
        { transform: start, opacity: 1 },
        { transform: `translateX(${side * 520}px) rotate(${side * 26}deg)`, opacity: 0 },
      ],
      { duration: prefersStill() ? 0 : 320, easing: "ease-out", fill: "forwards" }
    );
    flight.onfinish = () => {
      flying.current = false;
      setTop((index) => index + 1);
    };
  };

  const move = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state) return;
    const x = event.clientX - state.from;
    const time = Math.max(1, event.timeStamp - state.time);
    const speed = state.speed * 0.6 + ((x - state.x) / time) * 0.4;
    drag.current = { ...state, x, speed, time: event.timeStamp };
    place(x);
    report({ distance: Math.round(x), speed: speed.toFixed(2) });
  };
  const release = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    const { x } = state;
    // A finger that stopped before letting go did not throw
    const speed = event.timeStamp - state.time > 90 ? 0 : state.speed;
    const isThrown = Math.abs(x) > FAR || (Math.abs(speed) > FAST && speed * x > 0);
    finish(x, isThrown ? Math.sign(x) : 0);
    report({ result: isThrown ? '"next"' : '"back"' });
  };

  return (
    <div className="swipe">
      <div className="swipe-cards">
        {[3, 2, 1, 0].map((depth) => {
          const index = top + depth;
          return (
            <div
              key={index}
              ref={depth === 0 ? cardRef : undefined}
              className="swipe-card"
              style={{ "--depth": depth } as React.CSSProperties}
              aria-hidden={depth > 0}
              onPointerDown={(event) => {
                if (depth || flying.current) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { from: event.clientX, x: 0, time: event.timeStamp, speed: 0 };
              }}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={release}
            >
              <span>
                {(index % CARDS.length) + 1} / {CARDS.length}
              </span>
              <strong>{CARDS[index % CARDS.length]}</strong>
            </div>
          );
        })}
      </div>
      <div className="demo-buttons">
        <button onClick={() => finish(0, -1)} aria-label="Throw the card to the left">
          ←
        </button>
        <button onClick={() => finish(0, 1)} aria-label="Throw the card to the right">
          →
        </button>
      </div>
    </div>
  );
};
