import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface AnimatedSvgProps {
  width?: number;
  height?: number;
  color?: string;
  duration?: number;
  svgUrl: string;
  mouseMoveSensitivity?: number;
}

const AnimatedSvg: React.FC<AnimatedSvgProps> = ({
  width = 100,
  height = 100,
  duration = 5,
  svgUrl,
  mouseMoveSensitivity = 50,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState("");

  useEffect(() => {
    if (!ref.current) return;
    const moveX = gsap.quickTo(ref.current, "x", { duration: 0.3, ease: "power2.out" });
    const moveY = gsap.quickTo(ref.current, "y", { duration: 0.3, ease: "power2.out" });
    const onMouseMove = (event: MouseEvent) => {
      moveX((event.clientX - window.innerWidth / 2) / mouseMoveSensitivity);
      moveY((event.clientY - window.innerHeight / 2) / mouseMoveSensitivity);
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, [mouseMoveSensitivity]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(svgUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.text();
      })
      .then(setSvgContent)
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to load SVG:", error);
      });
    return () => controller.abort();
  }, [svgUrl]);

  return (
    <div className="animated-svg" ref={ref}>
      <div
        className="animated-svg__spin"
        style={{ width, height, animationDuration: `${duration}s` }}
        dangerouslySetInnerHTML={{ __html: svgContent }}
      />
    </div>
  );
};

export default AnimatedSvg;
