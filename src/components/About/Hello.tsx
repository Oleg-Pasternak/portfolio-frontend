import React, { useEffect, useState } from "react";
import AsciiDonut from "src/components/AsciiDonut";

const KYIV = "Europe/Kiev";

/** Minutes a time zone is ahead of UTC at this moment. */
const offsetOf = (now: Date, timeZone?: string) => {
  const inZone = new Date(now.toLocaleString("en-US", { timeZone }));
  const inUtc = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  return Math.round((inZone.getTime() - inUtc.getTime()) / 60000);
};

const compare = (now: Date) => {
  const hours = (offsetOf(now, KYIV) - offsetOf(now)) / 60;
  if (!hours) return "the same time as yours";
  const count = Math.abs(hours);
  return `${count} ${count === 1 ? "hour" : "hours"} ${hours > 0 ? "ahead of" : "behind"} you`;
};

const KyivClock = () => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return <dd>&nbsp;</dd>;
  const time = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: KYIV,
  });
  return (
    <dd>
      {time}, {compare(now)}
    </dd>
  );
};

export const Hello = () => (
  <section className="hello">
    <h1>
      Hi, <span>I’m Oleg</span>
    </h1>
    <div className="hello-donut">
      <AsciiDonut ink />
      <p>Give it a spin</p>
    </div>
    <dl>
      <div>
        <dt>What I do</dt>
        <dd>Full stack developer</dd>
      </div>
      <div>
        <dt>Where I am</dt>
        <dd>Kyiv, Ukraine</dd>
      </div>
      <div>
        <dt>My time now</dt>
        <KyivClock />
      </div>
    </dl>
  </section>
);
