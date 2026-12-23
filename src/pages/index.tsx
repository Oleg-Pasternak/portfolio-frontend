import Header from "src/components/Header";
import Head from "src/components/Head";
import Hero from "src/components/Hero";
import Boiler from "src/components/_Boiler";
import Footer from "src/components/Footer";
import { getSiteData, type SiteData } from "src/utils/content";
import { WebsiteSettings, Landing } from "src/constants/interfaces";
import { useEffect, useRef, useState } from "react";
import MobiusStrip from "src/components/MobiusStrip";
import { HeroVideo } from "src/components/ui/HeroVideo";
import { useRevealer } from "src/hooks/useRevealer";

function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < breakpoint);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, [breakpoint]);

  return isMobile;
}

export default function Home(props: { query_data: SiteData }) {
  const settings: WebsiteSettings = props.query_data.settings;
  const landing: Landing = props.query_data.landing;
  let darkMode = landing.darkMode;
  const revealRef = useRef<HTMLDivElement>(null);
  const { reveal } = useRevealer();
  const isMobile = useIsMobile();

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  useEffect(() => {
    if (revealRef.current) {
      reveal(revealRef.current);
    }
  }, [reveal]);

  useEffect(() => {
    document.body.style.backgroundColor = "#050505";
    return () => {
      document.body.style.backgroundColor = "";
    };
  });

  return (
    <div className="main-container">
      {landing && (
        <>
          <div ref={revealRef} className="reveal" />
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
          <Footer
              footerText={settings.footerText}
              githubLink={settings.githubLink}
              linkedinLink={settings.linkedinLink}
              darkMode={true}
          />
          {isMobile ? <HeroVideo src="https://pstrkstorage.s3.eu-north-1.amazonaws.com/mobius.mp4" /> : <MobiusStrip />}
        </>
      )}
    </div>
  );
}

export async function getStaticProps() {
  return { props: { query_data: await getSiteData() } };
}
