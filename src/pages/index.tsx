import Header from "src/components/Header";
import Head from "src/components/Head";
import Hero from "src/components/Hero";
import Boiler from "src/components/_Boiler";
import { Contact } from "src/components/Contact";
import Footer from "src/components/Footer";
import { getSiteData, type SiteData } from "src/utils/content";
import { WebsiteSettings, Landing } from "src/constants/interfaces";
import { useCallback, useEffect, useState } from "react";
import MobiusStrip from "src/components/MobiusStrip";

// The opening plays once per visit, not each time someone returns to this page.
let introPlayed = false;

export default function Home(props: { query_data: SiteData }) {
  const settings: WebsiteSettings = props.query_data.settings;
  const landing: Landing = props.query_data.landing;
  let darkMode = landing.darkMode;

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  // The strip whirls in alone, then the title and the menu appear.
  const [intro] = useState(!introPlayed);
  const [contentShown, setContentShown] = useState(introPlayed);

  const showContent = useCallback(() => {
    introPlayed = true;
    setContentShown(true);
  }, []);

  useEffect(() => {
    if (!intro) return;
    // Never keep the page waiting for the strip, or for someone who scrolls.
    const timeout = setTimeout(showContent, 4000);
    window.addEventListener("scroll", showContent, { passive: true, once: true });
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("scroll", showContent);
    };
  }, [intro, showContent]);

  useEffect(() => {
    document.body.style.backgroundColor = "#050505";
    return () => {
      document.body.style.backgroundColor = "";
    };
  }, []);

  return (
    <div className={contentShown ? "main-container" : "main-container intro"}>
      {landing && (
        <>
          <Head
            page={landing.seoTitle ? landing.seoTitle : landing.title}
            pageIcon={settings.favicon}
          />
          <Header
            logo={settings.pageIcon}
            contactEmail={settings.contactEmail}
            darkMode={true}
          />
          <Hero
            title={landing.title}
            description={landing.pageDescription}
            advancedHero={landing.advancedHero}
          />
          <Boiler
            pageData={landing}
          />
          <Contact email={settings.contactEmail} texts={props.query_data.contactForm} />
          <Footer
              footerText={settings.footerText}
              contactEmail={settings.contactEmail}
              githubLink={settings.githubLink}
              linkedinLink={settings.linkedinLink}
          />
          <MobiusStrip intro={intro} onFormed={showContent} />
        </>
      )}
    </div>
  );
}

export async function getStaticProps() {
  return { props: { query_data: await getSiteData() } };
}
