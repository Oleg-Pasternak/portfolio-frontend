import "../styles/main.scss";
import { gsap } from "gsap";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import Context from "src/Context";
import { startMagneticCursor } from "src/utils/magneticCursor";
import TagManager from "react-gtm-module";
import { ViewTransitions } from "next-view-transitions";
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
      <ViewTransitions>
        <div className="smooth-scroll-wrapper">
          <div ref={scrollContainerRef} className="smooth-scroll-content">
            <div className="page-tint" aria-hidden="true" />
            <Component {...pageProps} />
            <div className="cursor" ref={cursorRef} aria-hidden="true">
              <div className="cursor-dot" />
              <div className="cursor-ring" />
            </div>
          </div>
        </div>
      </ViewTransitions>
    </Context.Provider>
  );
}

export default MyApp;
