import React, { useEffect, useRef, useState } from "react";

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

const RULES = [
  {
    title: "Speed comes first",
    text: "If an effect makes a page stutter, the effect goes. It does not matter how good it looked.",
    Proof: FrameRate,
  },
  {
    title: "Movement needs a reason",
    text: "It shows where you are, or what has just changed. Movement that only decorates gets tiring.",
    Proof: Movement,
  },
  {
    title: "Front and back belong together",
    text: "A page is only as good as the data behind it. I built both for this website, down to the admin panel.",
    Proof: Chain,
  },
];

/** Three rules, on cards that lie down on each other. */
export const Rules = () => (
  <section className="rules">
    <h2>How I work</h2>
    {RULES.map(({ title, text, Proof }) => (
      <article key={title}>
        <h3>{title}</h3>
        <p className="rules-text">{text}</p>
        <Proof />
      </article>
    ))}
  </section>
);
