import { useRef, useEffect } from "react";
import { gsap } from "gsap";
import parse from "html-react-parser";
import { Rendition } from "src/constants/interfaces";
import { Img } from "src/components/ui/Img";
import Button from "src/components/ui/Button";
import { onScrollFrame } from "src/utils/onScrollFrame";

interface HeroProps {
  title: string;
  description: string;
  projectLogo?: Rendition;
  websiteUrl?: string;
  iosUrl?: string;
  color1?: string;
  color2?: string;
  darkMode?: boolean;
  advancedHero?: boolean;
}

// How much the title grows per scrolled pixel.
const GROWTH = 0.002;

function isMobile() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px)").matches;
}

export default function Hero(props: HeroProps) {
  const titleRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const text = titleRef.current as HTMLElement | null;
    const hero = heroRef.current;
    if (!text || !hero) return;

    if (isMobile()) {
      let shown = true;
      return onScrollFrame((scrollY) => {
        const show = scrollY <= 250;
        if (show === shown) return;
        shown = show;
        gsap.to(text, { opacity: show ? 1 : 0, duration: 0.3, ease: "power1.out", overwrite: true });
      });
    }

    gsap.set(text, { transformPerspective: 1000, transformOrigin: "center center" });
    const scroll = { duration: 0.3, ease: "power1.out" };
    const moveY = gsap.quickTo(text, "y", scroll);
    const scaleX = gsap.quickTo(text, "scaleX", scroll);
    const scaleY = gsap.quickTo(text, "scaleY", scroll);
    const stopScroll = onScrollFrame((scrollY) => {
      // Where the growing title has fully left the screen, plus room for its
      // easing. From there on it is neither grown nor drawn.
      const halfTitle = window.innerWidth * 0.08;
      const gone =
        (window.innerHeight / 2 + halfTitle) / Math.max(0.3, 1 - halfTitle * GROWTH) + 250;
      const distance = Math.min(scrollY, gone);
      const visibility = scrollY > gone ? "hidden" : "";
      if (text.style.visibility !== visibility) text.style.visibility = visibility;
      moveY(-distance);
      scaleX(1 + distance * GROWTH);
      scaleY(1 + distance * GROWTH);
    });

    const tilt = { duration: 0.4, ease: "power1.out" };
    const rotateX = gsap.quickTo(text, "rotationX", tilt);
    const rotateY = gsap.quickTo(text, "rotationY", tilt);
    const limit = gsap.utils.clamp(-10, 10);
    const onMouseMove = (event: MouseEvent) => {
      if (window.scrollY > window.innerHeight) return;
      const rect = hero.getBoundingClientRect();
      rotateY(limit((event.clientX - rect.left - rect.width / 2) * 0.01));
      rotateX(limit((rect.top + rect.height / 2 - event.clientY) * 0.01));
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    return () => {
      stopScroll();
      window.removeEventListener("mousemove", onMouseMove);
      gsap.killTweensOf(text);
    };
  }, []);

  return (
    <div
      ref={heroRef}
      className={props.advancedHero ? "hero hero-advanced" : "hero"}
    >
      <div className="hero-inner">
        {!props.projectLogo && props.title && (
          <h1 className="hero-inner-title" ref={titleRef}>
            {props.title}
          </h1>
        )}
        {props.projectLogo && (
          <Img image={props.projectLogo} alt="Project logo" />
        )}
        {props.description && (
          <div className="hero-inner-description">
            {parse(props.description)}
          </div>
        )}
        <div className="hero-inner-buttons">
          {props.websiteUrl && <Button link={props.websiteUrl}>Open</Button>}
          {props.iosUrl && (
            <Button link={props.iosUrl} ios websiteUrl={props.websiteUrl} />
          )}
        </div>
      </div>
      <a href="#projects" className="hero-scroll-down" ref={scrollContainerRef}>
        <span data-magnet />
      </a>
    </div>
  );
}
