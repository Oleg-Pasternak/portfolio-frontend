import React, { useRef, useState, useSyncExternalStore } from "react";
import AsciiDonut, { type AsciiDonutHandle } from "src/components/AsciiDonut";
import { PageLink } from "src/components/ui/PageLink";
import type { TitleAndText } from "src/constants/interfaces";
import { closestPage, type SitePage } from "./closestPage";

// Names do not change faster than this, so they can be read while the ring spins.
const CHANGE_MS = 350;

const DARK = "#0c0c0c";
const ABOUT: SitePage = { href: "/about", name: "About", color: DARK };

// The page is built once for all wrong addresses: only the browser knows which it is.
const never = () => () => {};
const useOpenedAddress = () =>
  useSyncExternalStore(
    never,
    () => {
      const { pathname } = window.location;
      try {
        return decodeURI(pathname);
      } catch {
        return pathname;
      }
    },
    () => null
  );

interface NotFoundProps {
  texts: TitleAndText;
  /** Suggested one after another. */
  projects: SitePage[];
  /** Stands above the number, on the same colour. */
  children: React.ReactNode;
}

/** 404 with a ring as its zero. Every half turn of it brings up another project. */
export const NotFound = ({ texts, projects, children }: NotFoundProps) => {
  const address = useOpenedAddress();
  const [picked, setPicked] = useState<SitePage>();
  const ringRef = useRef<AsciiDonutHandle>(null);
  const changedAt = useRef(0);

  const guess = address === null ? undefined : closestPage(address, [ABOUT, ...projects]);
  // Undefined only if the home page shows no projects.
  const page: SitePage | undefined = picked ?? guess ?? projects[0];
  const isGuess = !picked && Boolean(guess);

  const showNext = () => {
    const now = performance.now();
    if (!page || now - changedAt.current < CHANGE_MS) return;
    changedAt.current = now;
    setPicked(projects[(projects.indexOf(page) + 1) % projects.length]);
  };

  return (
    <div className="lost" style={{ backgroundColor: (address !== null && page?.color) || DARK }}>
      {children}
      <main>
        <div className="lost-number" role="img" aria-label="404">
          <span>4</span>
          <div className="lost-zero">
            <AsciiDonut ref={ringRef} onFlip={showNext} />
          </div>
          <span>4</span>
        </div>
        <div className="lost-facts">
          <div>
            <p className="lost-address">{address ?? "\u00a0"}</p>
            <h1>{texts.title}</h1>
            <p>{texts.text}</p>
          </div>
          {page && (
            <div>
              <div aria-live="polite">
                <p>{isGuess ? "Did you mean" : "How about this project"}</p>
                <PageLink href={page.href}>{page.name}</PageLink>
              </div>
              <button onClick={() => ringRef.current?.push()}>Spin for another one</button>
            </div>
          )}
          <div>
            <p>Or start here</p>
            <PageLink href="/">Home page</PageLink>
          </div>
        </div>
      </main>
    </div>
  );
};
