import React, { useRef, useState } from "react";
import { type DemoProps, glide } from "./tools";

const EVENTS = [
  { title: "Fan zone", from: 5, to: 16 },
  { title: "Food market", from: 9, to: 20 },
  { title: "Open-air cinema", from: 14, to: 18 },
  { title: "Night run", from: 21, to: 21 },
  { title: "Kite festival", from: 24, to: 28 },
];
type Event = (typeof EVENTS)[number];

const stateOf = ({ from, to }: Event, today: number) =>
  today > to ? "ended" : today >= from ? "now" : "soon";
const ORDER = { now: 0, soon: 1, ended: 2 };

const sorted = (today: number) =>
  [...EVENTS].sort(
    (a, b) => ORDER[stateOf(a, today)] - ORDER[stateOf(b, today)] || a.from - b.from
  );

const labelOf = (event: Event, today: number) => {
  const state = stateOf(event, today);
  if (state === "ended") return "Ended";
  if (state === "now") return event.to === today ? "Last day" : "On now";
  return event.from - today === 1 ? "Tomorrow" : `In ${event.from - today} days`;
};

/** QL Events: the list keeps itself in order as the days go by. */
export const Calendar = ({ report }: DemoProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const [today, setToday] = useState(8);
  const order = sorted(today);

  const change = (day: number) => {
    const list = listRef.current;
    if (!list) return;
    const isSame = sorted(day).every((event, index) => event === order[index]);
    // Only a new order needs the animation
    if (isSame) setToday(day);
    else glide(list, () => setToday(day));
    const count = (state: string) => EVENTS.filter((event) => stateOf(event, day) === state).length;
    report({ today: day, now: count("now"), ended: count("ended") });
  };

  return (
    <div className="calendar">
      <label>
        <span>
          Today is <b>{today} October</b>
        </span>
        <input
          type="range"
          min={1}
          max={31}
          value={today}
          onChange={(event) => change(Number(event.target.value))}
        />
      </label>
      <ul ref={listRef}>
        {order.map((event) => (
          <li key={event.title} data-moves className={`is-${stateOf(event, today)}`}>
            <strong>{event.title}</strong>
            <span>{event.from === event.to ? event.from : `${event.from}–${event.to}`} Oct</span>
            <em>{labelOf(event, today)}</em>
          </li>
        ))}
      </ul>
    </div>
  );
};
