import "../styles/main.scss";
import type Lenis from "lenis";
import { useEffect, useRef } from "react";
import Context from "src/Context";
import { startMagneticCursor } from "src/utils/magneticCursor";
import { startSmoothScroll } from "src/utils/smoothScroll";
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

    const scroll = startSmoothScroll();
    lenisRef.current = scroll.lenis;

    const magnet = startMagneticCursor(cursor);

    const handleRouteChange = () => {
      scroll.toTop();
      magnet.refresh();
    };
    Router.events.on("routeChangeComplete", handleRouteChange);

    return () => {
      Router.events.off("routeChangeComplete", handleRouteChange);
      magnet.stop();
      scroll.stop();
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
