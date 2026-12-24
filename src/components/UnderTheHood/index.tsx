import React, { useEffect, useRef } from "react";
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

const Version = () => (
  <div className="hood-tile hood-version">
    <h3>From commit to live</h3>
    <p>I push the code. It is checked, built and published without manual steps.</p>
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

/** The page shows how it works: everything here is real and can be tried. */
export const UnderTheHood = () => {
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
        <h2>Under the hood</h2>
        <p>
          I am a full stack developer: React and Next.js in front, Node.js behind. You do not have to
          take my word for it. This page is my work, so open it up and try it.
        </p>
      </div>
      <div className="hood-tiles">
        <FreezeTest />
        <VisitNumbers />
        <ApiRequest />
        <Version />
      </div>
    </section>
  );
};
