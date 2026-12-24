import React, { useEffect, useRef } from "react";

/**
 * Small moving pictures for the "What I build" cards, drawn with HTML and CSS.
 * A card picks one by its slug in the admin panel.
 */

const Frontend = () => (
  <div className="skill-devices">
    {["desktop", "tablet", "phone"].map((device) => (
      <div className={`skill-device skill-device-${device}`} key={device}>
        <i className="skill-block skill-block-title" />
        <i className="skill-block skill-block-text" />
        <div className="skill-device-cards">
          <i className="skill-block" />
          <i className="skill-block" />
          <i className="skill-block" />
        </div>
      </div>
    ))}
  </div>
);

const QUERY = ["query {", "  projects {", "    title", "    slug", "  }", "}"];
const ANSWER = [
  "{ projects: [",
  '  { title: "AQRM",',
  '    slug: "aqrm" },',
  '  { title: "QL Events",',
  '    slug: "qlevents" }, …',
  "] }",
];

const Lines = ({ lines, from }: { lines: string[]; from: number }) => (
  <pre>
    {lines.map((line, index) => (
      <span key={index} style={{ animationDelay: `${(from + index) * 0.18}s` }}>
        {line}
      </span>
    ))}
  </pre>
);

const Backend = () => (
  <div className="skill-code">
    <Lines lines={QUERY} from={0} />
    <Lines lines={ANSWER} from={QUERY.length + 2} />
  </div>
);

const BARS = 32;

/** The real frame rate of this page in this browser. */
const Performance = () => {
  const numberRef = useRef<HTMLElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const number = numberRef.current;
    const bars = barsRef.current;
    if (!number || !bars) return;
    const history: number[] = [];
    let best = 60;
    let frame = 0;
    let frames = 0;
    let since = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!since) since = now;
      else frames++;
      if (now - since < 250) return;
      const fps = Math.round((frames * 1000) / (now - since));
      since = now;
      frames = 0;
      best = Math.max(best, fps);
      history.push(fps);
      if (history.length > BARS) history.shift();
      number.textContent = String(fps);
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
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(bars);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="skill-meter">
      <p>
        <strong ref={numberRef}>–</strong> frames per second in your browser, live
      </p>
      <div className="skill-meter-bars" ref={barsRef}>
        {Array.from({ length: BARS }, (_, index) => (
          <i key={index} />
        ))}
      </div>
    </div>
  );
};

const STAGES = ["Push", "Check", "Build", "Live"];

const Delivery = () => (
  <div className="skill-stages">
    {STAGES.map((stage, index) => (
      <div key={stage} style={{ "--stage": index } as React.CSSProperties}>
        <i />
        <span>{stage}</span>
      </div>
    ))}
  </div>
);

const VISUALS: Record<string, { Picture: React.FC; tools: string[] }> = {
  frontend: { Picture: Frontend, tools: ["React", "Next.js", "TypeScript", "Sass"] },
  backend: { Picture: Backend, tools: ["Node.js", "GraphQL", "REST", "Payload CMS"] },
  performance: { Picture: Performance, tools: ["GSAP", "WebGL", "Web Workers"] },
  delivery: { Picture: Delivery, tools: ["Git", "Vercel", "Netlify", "Cloudflare"] },
};

export const hasSkillVisual = (slug?: string | null): slug is string =>
  !!slug && Object.hasOwn(VISUALS, slug);

export const SkillVisual = ({ slug }: { slug: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { Picture, tools } = VISUALS[slug];

  // Animations start when the card is seen and pause when it is not.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => element.classList.toggle("skill-live", entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="skill" ref={ref}>
      <div className="skill-picture" aria-hidden="true">
        <Picture />
      </div>
      <ul className="skill-tools">
        {tools.map((tool) => (
          <li key={tool}>{tool}</li>
        ))}
      </ul>
    </div>
  );
};
