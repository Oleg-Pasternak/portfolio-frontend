import React, { useEffect, useRef } from "react";
import { onScrollFrame } from "src/utils/onScrollFrame";

/** Two rows of screenshots that slide in opposite directions while scrolling. */
export const PictureRows = ({ pictures, title }: { pictures: string[]; title: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const half = Math.ceil(pictures.length / 2);

  useEffect(() => {
    const box = ref.current;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = Array.from(box.children) as HTMLElement[];
    return onScrollFrame(() => {
      const { top, height } = box.getBoundingClientRect();
      const screen = window.innerHeight;
      if (top > screen || top + height < 0) return;
      // 0 when it comes in from below, 1 when it leaves at the top
      const progress = (screen - top) / (screen + height);
      rows.forEach((row, index) => {
        const room = Math.max(0, row.scrollWidth - box.clientWidth);
        const shift = index % 2 ? 1 - progress : progress;
        row.style.transform = `translate3d(${(-shift * room).toFixed(1)}px, 0, 0)`;
      });
    });
  }, [pictures]);

  return (
    <div className="case-rows" ref={ref}>
      {[pictures.slice(0, half), pictures.slice(half)].map((row, index) => (
        <div key={index} className="case-row">
          {row.map((picture) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={picture} src={picture} alt={`${title} screenshot`} loading="lazy" width={901} height={506} />
          ))}
        </div>
      ))}
    </div>
  );
};
