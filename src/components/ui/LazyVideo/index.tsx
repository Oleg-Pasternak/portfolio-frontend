import React, { useEffect, useRef } from "react";

/** A silent looping video that loads and plays only while it is near the screen. */
export const LazyVideo: React.FC<{ src: string }> = ({ src }) => {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // play() rejects when the browser blocks it or pause() comes first.
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return <video ref={ref} src={src} preload="metadata" muted loop playsInline />;
};
