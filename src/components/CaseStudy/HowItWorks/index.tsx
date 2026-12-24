import React, { useCallback, useRef } from "react";
import { DEMOS } from "./demos";
import type { Report } from "./tools";

interface HowItWorksProps {
  slug: string;
  picture?: string;
}

/** The code of a demo; its live values can be found by name. */
const renderCode = (code: string) =>
  code.split(/(\{\w+=[^}]*\}|\/\/[^\n{]*)/).map((part, index) => {
    const live = /^\{(\w+)=([^}]*)\}$/.exec(part);
    if (live) {
      return (
        <b key={index} data-live={live[1]}>
          {live[2]}
        </b>
      );
    }
    return part.startsWith("//") ? <i key={index}>{part}</i> : part;
  });

/** One interesting function of the project: a demo to play with and the code behind it. */
export const HowItWorks = ({ slug, picture }: HowItWorksProps) => {
  const codeRef = useRef<HTMLElement>(null);
  // Demos report on every frame, so the values are written past React.
  const report = useCallback<Report>((values) => {
    for (const [name, value] of Object.entries(values)) {
      const field = codeRef.current?.querySelector(`[data-live="${name}"]`);
      if (field && field.textContent !== String(value)) field.textContent = String(value);
    }
  }, []);

  const demo = DEMOS[slug];
  if (!demo) return null;
  const { title, challenge, solution, hint, code, Live } = demo;

  return (
    <section className="works">
      <h2>How it works</h2>
      <h3>{title}</h3>
      <div className="works-story">
        <div className="case-appear">
          <h4>The challenge</h4>
          <p>{challenge}</p>
        </div>
        <div className="case-appear">
          <h4>The solution</h4>
          <p>{solution}</p>
        </div>
      </div>
      <div className="works-try">
        <div className="works-demo">
          <p className="works-hint">{hint}</p>
          <Live report={report} picture={picture} />
        </div>
        <pre className="works-code">
          <code ref={codeRef}>{renderCode(code)}</code>
        </pre>
      </div>
      <p className="works-note">A small version of the idea, rebuilt for this page.</p>
    </section>
  );
};
