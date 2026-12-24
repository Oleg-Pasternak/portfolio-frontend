import React, { useEffect, useRef, useState } from "react";
import type { TitleAndText } from "src/constants/interfaces";

const BARS = 28;

/** Numbers measured in the visitor's own browser. */
export const VisitNumbers = ({ title, text }: TitleAndText) => {
  const [ready, setReady] = useState("–");
  const [files, setFiles] = useState("–");
  const fpsRef = useRef<HTMLElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fpsText = fpsRef.current;
    const bars = barsRef.current;
    if (!fpsText || !bars) return;
    const history: number[] = [];
    let best = 60;
    let frame = 0;
    let frames = 0;
    let since = 0;

    const readPage = () => {
      const [page] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (page) setReady((page.domContentLoadedEventEnd / 1000).toFixed(1));
      setFiles(String(performance.getEntriesByType("resource").length + 1));
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (since) frames++;
      else since = now;
      if (now - since < 250) return;
      const fps = Math.round((frames * 1000) / (now - since));
      since = now;
      frames = 0;
      best = Math.max(best, fps);
      history.push(fps);
      if (history.length > BARS) history.shift();
      fpsText.textContent = String(fps);
      Array.from(bars.children).forEach((bar, index) => {
        const value = history[index - (BARS - history.length)] ?? 0;
        (bar as HTMLElement).style.transform = `scaleY(${Math.max(0.03, value / best)})`;
      });
    };

    // Measure only while someone can see it.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      since = 0;
      frames = 0;
      if (!entry.isIntersecting) return;
      readPage();
      frame = requestAnimationFrame(tick);
    });
    observer.observe(bars);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="hood-tile hood-visit">
      <h3>{title}</h3>
      <p>{text}</p>
      <dl>
        <div>
          <dt>seconds until the page was ready</dt>
          <dd>{ready}</dd>
        </div>
        <div>
          <dt>files loaded so far</dt>
          <dd>{files}</dd>
        </div>
        <div>
          <dt>frames per second right now</dt>
          <dd ref={fpsRef}>–</dd>
        </div>
      </dl>
      <div className="hood-visit-bars" ref={barsRef} aria-hidden="true">
        {Array.from({ length: BARS }, (_, index) => (
          <i key={index} />
        ))}
      </div>
    </div>
  );
};
