import React, { useEffect, useRef, useState } from "react";
import { type DemoProps, glide } from "./tools";

const BLOCKS = ["Football", "Trending", "Your stay", "Explore Qatar", "News", "Photo gallery"];
const SMALLEST = 210;

const columnsFor = (width: number) => (width >= 560 ? 3 : width >= 280 ? 2 : 1);

/** Living2022: pull the edge and the page finds a new layout. */
export const Columns = ({ report }: DemoProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef(3);
  const [columns, setColumns] = useState(3);
  const [share, setShare] = useState(100);

  const resize = (wanted: number) => {
    const box = boxRef.current;
    const page = pageRef.current;
    if (!box || !page) return;
    const full = box.clientWidth;
    const width = Math.round(Math.min(full, Math.max(SMALLEST, wanted)));
    const next = columnsFor(width);
    const change = () => {
      page.style.width = width === full ? "100%" : `${width}px`;
      setColumns(next);
      setShare(Math.round((width / full) * 100));
    };
    if (next === columnsRef.current) change();
    else glide(page, change);
    columnsRef.current = next;
    report({ width, columns: next });
  };

  const latest = useRef(resize);
  useEffect(() => {
    latest.current = resize;
  });
  // Starts with the layout that fits, and again when the window changes.
  useEffect(() => {
    let full = 0;
    const fit = () => {
      // The address bar of a phone changes only the height
      if (boxRef.current?.clientWidth === full) return;
      full = boxRef.current?.clientWidth ?? 0;
      latest.current(Infinity);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const drag = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !boxRef.current) return;
    resize(event.clientX - boxRef.current.getBoundingClientRect().left);
  };
  const press = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -40, ArrowRight: 40 }[event.key];
    if (!step || !pageRef.current) return;
    event.preventDefault();
    resize(pageRef.current.offsetWidth + step);
  };

  return (
    <div className="columns" ref={boxRef}>
      <div className="demo-page" ref={pageRef}>
        <p>Your personal guide</p>
        <div className="columns-blocks" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {BLOCKS.map((block) => (
            <div key={block} data-moves>
              {block}
            </div>
          ))}
        </div>
        <span
          className="columns-handle"
          role="slider"
          tabIndex={0}
          aria-label="Width of the page"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={share}
          onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
          onPointerMove={drag}
          onKeyDown={press}
        />
      </div>
    </div>
  );
};
