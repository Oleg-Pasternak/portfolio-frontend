import parse from "html-react-parser";
import React, { useEffect, useRef, useState } from "react";
import { PageLink } from "src/components/ui/PageLink";

interface FooterProps {
  footerText: string;
  contactEmail: string;
  githubLink: string;
  linkedinLink: string;
}

const NAME = "Pasternak";
const year = new Date(process.env.SITE_BUILT_AT!).getUTCFullYear();

/** The time where I am, so people know whether to expect a quick answer. */
const KyivTime = () => {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Kiev",
        })
      );
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);

  return <span>Kyiv, Ukraine {time}</span>;
};

const Footer = ({ footerText, contactEmail, githubLink, linkedinLink }: FooterProps) => {
  const nameRef = useRef<HTMLDivElement>(null);

  // The letters rise when the end of the page is reached.
  useEffect(() => {
    const name = nameRef.current;
    if (!name) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        name.classList.add("is-seen");
        observer.disconnect();
      },
      { threshold: 0.3 }
    );
    observer.observe(name);
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-text">{parse(footerText)}</div>
        <nav className="footer-links" aria-label="Footer">
          <PageLink href="/about">About</PageLink>
          <a href={githubLink} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={linkedinLink} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </nav>
      </div>
      <a className="footer-email" href={`mailto:${contactEmail}`}>
        {contactEmail}
      </a>
      <div className="footer-bottom">
        <span>© {year} Oleg Pasternak</span>
        <KyivTime />
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top</button>
      </div>
      <div className="footer-name" ref={nameRef} aria-hidden="true">
        {NAME.split("").map((letter, index) => (
          <span key={index} style={{ transitionDelay: `${index * 50}ms` }}>
            {letter}
          </span>
        ))}
      </div>
    </footer>
  );
};

export default Footer;
