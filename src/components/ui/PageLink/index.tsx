import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { openPage, preloadPage } from "src/utils/pageTransition";

interface PageLinkProps {
  href: string;
  children: React.ReactNode;
}

/** A link to another page of this site: loads it ahead and opens it with the slide. */
export const PageLink = ({ href, children }: PageLinkProps) => {
  const ref = useRef<HTMLAnchorElement>(null);

  // Load the page when its link comes near the screen.
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        preloadPage(href);
      },
      { rootMargin: "200px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [href]);

  const onClick = (event: React.MouseEvent) => {
    // Leave "open in a new tab" and the like to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPage(href);
  };

  return (
    <Link ref={ref} href={href} prefetch={false} onClick={onClick} onMouseEnter={() => preloadPage(href)}>
      {children}
    </Link>
  );
};
