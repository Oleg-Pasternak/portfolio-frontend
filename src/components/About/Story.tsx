import React, { useEffect, useRef } from "react";
import { onScrollFrame } from "src/utils/onScrollFrame";

const TEXT =
  "I build websites and web apps from both ends. In front it is React and Next.js: pages that open fast and move smoothly. Behind them it is Node.js: the data, the forms and the panel where you change it all. I care about the small things most people never notice, because they are why a website feels good.";
const WORDS = TEXT.split(" ");

/** A few sentences that light up word by word on the way down. */
export const Story = () => {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const text = ref.current;
    if (!text) return;
    let shown = -1;
    return onScrollFrame(() => {
      const { top, height } = text.getBoundingClientRect();
      // Starts when the text comes in and ends when its last line is in the middle.
      const start = window.innerHeight * 0.85;
      const progress = (start - top) / (start - window.innerHeight * 0.5 + height);
      const count = Math.round(Math.min(1, Math.max(0, progress)) * WORDS.length);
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
        {WORDS.map((word, index) => (
          <React.Fragment key={index}>
            <span>{word}</span>{" "}
          </React.Fragment>
        ))}
      </p>
    </section>
  );
};
