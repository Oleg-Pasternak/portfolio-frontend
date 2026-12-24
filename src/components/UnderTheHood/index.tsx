import React, { useEffect, useRef } from "react";
import type { TitleAndText } from "src/constants/interfaces";
import { longestWord } from "src/utils/longestWord";
import { ApiRequest } from "./ApiRequest";
import { FreezeTest } from "./FreezeTest";
import { VisitNumbers } from "./VisitNumbers";

const builtAt = new Date(process.env.SITE_BUILT_AT!).toLocaleString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

const Version = ({ title, text }: TitleAndText) => (
  <div className="hood-tile hood-version">
    <h3>{title}</h3>
    <p>{text}</p>
    <ol>
      {["Push", "Check", "Build", "Live"].map((stage) => (
        <li key={stage}>{stage}</li>
      ))}
    </ol>
    <p className="hood-version-now">
      You are looking at version <strong>{process.env.SITE_COMMIT}</strong>, built on {builtAt} UTC.
    </p>
  </div>
);

interface UnderTheHoodProps extends TitleAndText {
  freeze: TitleAndText;
  visit: TitleAndText;
  api: TitleAndText;
  version: TitleAndText;
}

/** The page shows how it works: everything here is real and can be tried. */
export const UnderTheHood = ({ title, text, freeze, visit, api, version }: UnderTheHoodProps) => {
  const ref = useRef<HTMLElement>(null);

  // Tiles rise in when they are first seen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.classList.add("hood-seen");
          observer.unobserve(target);
        }
      },
      { threshold: 0.1 }
    );
    ref.current?.querySelectorAll(".hood-tile").forEach((tile) => observer.observe(tile));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="hood" id="under-the-hood" ref={ref}>
      <div className="hood-heading">
        <h2 style={longestWord(title)}>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="hood-tiles">
        <FreezeTest {...freeze} />
        <VisitNumbers {...visit} />
        <ApiRequest {...api} />
        <Version {...version} />
      </div>
    </section>
  );
};
