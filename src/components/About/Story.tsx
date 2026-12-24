import React, { useEffect, useRef } from "react";
import { onScrollFrame } from "src/utils/onScrollFrame";

/** A few sentences that light up word by word on the way down. */
export const Story = ({ text: story }: { text: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = story.trim().split(/\s+/);

  useEffect(() => {
    const text = ref.current;
    if (!text) return;
    let shown = -1;
    return onScrollFrame(() => {
      const { top, height } = text.getBoundingClientRect();
      // Starts when the text comes in and ends when its last line is in the middle.
      const start = window.innerHeight * 0.85;
      const progress = (start - top) / (start - window.innerHeight * 0.5 + height);
      const count = Math.round(Math.min(1, Math.max(0, progress)) * text.children.length);
      if (count === shown) return;
      shown = count;
      Array.from(text.children).forEach((word, index) =>
        word.classList.toggle("is-lit", index < count)
      );
    });
  }, []);

  return (
    <section className="story">
      <p ref={ref}>
        {words.map((word, index) => (
          <React.Fragment key={index}>
            <span>{word}</span>{" "}
          </React.Fragment>
        ))}
      </p>
    </section>
  );
};
