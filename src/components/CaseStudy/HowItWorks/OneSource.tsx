import React, { useState } from "react";
import type { DemoProps } from "./tools";

const ROOMS = ["Screening room", "Library", "Rooftop"];

/** The Britely: one event, shown by the website and by the app. */
export const OneSource = ({ report }: DemoProps) => {
  const [title, setTitle] = useState("Movie night");
  const [room, setRoom] = useState(ROOMS[0]);
  const shown = title.trim() || "Untitled";

  const changeTitle = (value: string) => {
    setTitle(value);
    report({ title: `"${value.trim() || "Untitled"}"` });
  };
  const changeRoom = (value: string) => {
    setRoom(value);
    report({ room: `"${value}"` });
  };

  return (
    <div className="source">
      <div className="source-form">
        <label>
          Event
          <input value={title} maxLength={28} onChange={(event) => changeTitle(event.target.value)} />
        </label>
        <div className="demo-buttons" role="group" aria-label="Room">
          {ROOMS.map((name) => (
            <button key={name} aria-pressed={name === room} onClick={() => changeRoom(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="source-screens">
        {(["Website", "App"] as const).map((screen) => (
          <figure key={screen} className={`source-${screen.toLowerCase()}`}>
            <div>
              {/* A new key starts the short flash again */}
              <span className="source-room" key={room}>
                {room}
              </span>
              <strong key={shown}>{shown}</strong>
              <i>Add to waitlist</i>
            </div>
            <figcaption>{screen}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
};
