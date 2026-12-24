import React, { useEffect, useRef, useState } from "react";
import type { AboutTexts } from "src/constants/interfaces";

/** Frames per second in this browser, counted once a second while seen. */
const FrameRate = () => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [rate, setRate] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    let frames = 0;
    let since = 0;
    const count = (now: number) => {
      frame = requestAnimationFrame(count);
      if (!since) since = now;
      else frames++;
      if (now - since < 1000) return;
      setRate(Math.round((frames * 1000) / (now - since)));
      since = now;
      frames = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      since = 0;
      frames = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(count);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <p className="rules-rate" ref={ref}>
      <strong>{rate ?? "–"}</strong>
      frames per second,
      <br />
      in your browser right now
    </p>
  );
};

const Movement = () => (
  <div className="rules-moves" aria-hidden>
    <span>Without care</span>
    <i />
    <span>With care</span>
    <i />
  </div>
);

const Chain = () => (
  <ol className="rules-chain">
    {["The page you see", "The server that answers", "The panel where you edit"].map((part) => (
      <li key={part}>{part}</li>
    ))}
  </ol>
);

type RulesProps = { heading: string } & Pick<AboutTexts, "speed" | "movement" | "whole">;

/** Three rules, on cards that lie down on each other. Each one has its own proof. */
export const Rules = ({ heading, speed, movement, whole }: RulesProps) => (
  <section className="rules">
    <h2>{heading}</h2>
    {[
      { ...speed, Proof: FrameRate },
      { ...movement, Proof: Movement },
      { ...whole, Proof: Chain },
    ].map(({ title, text, Proof }, index) => (
      <article key={index}>
        <h3>{title}</h3>
        <p className="rules-text">{text}</p>
        <Proof />
      </article>
    ))}
  </section>
);
