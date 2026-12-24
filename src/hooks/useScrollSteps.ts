import { type RefObject, useEffect, useState } from "react";

interface ScrollSteps {
  /** The tall section; its stage stays in place while it is scrolled. */
  section: RefObject<HTMLElement | null>;
  /** Holds one element per step; each gets `--filled`, how much of it is behind. */
  lines: RefObject<HTMLElement | null>;
  count: number;
}

/** Splits the scroll through a section into equal steps and tells which one is on. */
export const useScrollSteps = ({ section, lines, count }: ScrollSteps) => {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const update = () => {
      const { top, height } = element.getBoundingClientRect();
      const position = Math.min(1, Math.max(0, -top / (height - window.innerHeight))) * count;
      Array.from(lines.current?.children ?? []).forEach((line, index) => {
        const filled = Math.min(1, Math.max(0, position - index));
        (line as HTMLElement).style.setProperty("--filled", filled.toFixed(4));
      });
      setActive(Math.min(count - 1, Math.floor(position)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [section, lines, count]);

  const goTo = (index: number) => {
    const element = section.current;
    if (!element) return;
    const { top, height } = element.getBoundingClientRect();
    // A little into its part, so its line has visibly started.
    const part = (index + 0.1) / count;
    window.scrollTo({ top: window.scrollY + top + (height - window.innerHeight) * part });
  };

  return { active, goTo };
};
