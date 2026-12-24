import "../styles/main.scss";
import { gsap } from "gsap";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import Context from "src/Context";
import { startMagneticCursor } from "src/utils/magneticCursor";
import TagManager from "react-gtm-module";
import Router, { useRouter } from "next/router";
import type { AppProps } from "next/app";

function MyApp({ Component, pageProps }: AppProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const router = useRouter();

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const lenis = new Lenis({
      lerp: 0.1,
      touchMultiplier: 1.5,
      smoothKeyboard: true,
      // Lenis ignores a step that only goes sideways, and the browser then takes over the rest
      // of that trackpad gesture. Where it may scroll (see common.scss), both at once would
      // shake the page.
      virtualScroll: ({ event, deltaX, deltaY }) => {
        if (event.type !== "wheel") return true;
        // Fingers seldom start exactly straight. A swipe back to the last page is larger.
        const slip = deltaY === 0 && Math.abs(deltaX) < 3;
        if (event.cancelable && !slip) return true;
        if (getComputedStyle(document.documentElement).overflowY === "hidden") return true;
        if (event.cancelable) {
          event.preventDefault();
          return true;
        }
        // Too late, the browser has this gesture: leave it alone
        if (lenis.isScrolling === "smooth") lenis.reset();
        return false;
      },
    });
    lenisRef.current = lenis;
    const raf = () => lenis.raf(performance.now());
    gsap.ticker.add(raf);

    const magnet = startMagneticCursor(cursor);

    const handleRouteChange = () => {
      lenis.stop();
      lenis.scrollTo(0, { immediate: true });
      lenis.start();
      window.scrollTo(0, 0);
      magnet.refresh();
    };
    Router.events.on("routeChangeComplete", handleRouteChange);

    return () => {
      Router.events.off("routeChangeComplete", handleRouteChange);
      magnet.stop();
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      TagManager.initialize({ gtmId: "G-TZEYJMJWHG" });
      TagManager.initialize({ gtmId: "G-BN2RYC8Y38" });
    }
  }, [router]);

  const contextValue = {
    scrollContainerRef,
    cursorRef,
    lenis: lenisRef.current,
  };

  return (
    <Context.Provider value={contextValue}>
      <div className="smooth-scroll-wrapper">
        <div ref={scrollContainerRef} className="smooth-scroll-content">
          <Component {...pageProps} />
          <div className="cursor" ref={cursorRef} aria-hidden="true">
            <div className="cursor-dot" />
            <div className="cursor-ring" />
          </div>
        </div>
      </div>
    </Context.Provider>
  );
}

export default MyApp;
