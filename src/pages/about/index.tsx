import React from "react";
import Head from "next/head";
import { Hello } from "src/components/About/Hello";
import { Rules } from "src/components/About/Rules";
import { Story } from "src/components/About/Story";
import { type ToolProject, Tools } from "src/components/About/Tools";
import { Contact } from "src/components/Contact";
import Footer from "src/components/Footer";
import Header from "src/components/Header";
import { getAbout, getProjectCards, getProjectTools, getSiteData } from "src/utils/content";
import type { AboutTexts, ContactTexts, WebsiteSettings } from "src/constants/interfaces";

interface AboutProps {
  about: AboutTexts;
  contactForm: ContactTexts;
  settings: WebsiteSettings;
  projects: ToolProject[];
}

const About = ({ about, contactForm, settings, projects }: AboutProps) => (
  <div className="about-page">
    <Head>
      <title>{about.seoTitle}</title>
      <meta name="description" content={about.seoDescription} />
      <link rel="icon" href={settings.favicon?.rendition?.url} />
    </Head>
    <Header logo={settings.pageIcon} contactEmail={settings.contactEmail} />
    <main>
      <Hello
        titleFirstLine={about.titleFirstLine}
        titleSecondLine={about.titleSecondLine}
        job={about.job}
        place={about.place}
      />
      <Story text={about.story} />
      <Tools heading={about.toolsHeading} projects={projects} siteTools={about.siteTools} />
      <Rules
        heading={about.rulesHeading}
        speed={about.speed}
        movement={about.movement}
        whole={about.whole}
      />
    </main>
    <Contact email={settings.contactEmail} texts={contactForm} />
    <Footer
      footerText={settings.footerText}
      contactEmail={settings.contactEmail}
      githubLink={settings.githubLink}
      linkedinLink={settings.linkedinLink}
    />
  </div>
);

export default About;

export async function getStaticProps(): Promise<{ props: AboutProps }> {
  const [about, { settings, contactForm }, cards, tools] = await Promise.all([
    getAbout(),
    getSiteData(),
    getProjectCards(),
    getProjectTools(),
  ]);
  return {
    props: {
      about,
      contactForm,
      settings,
      projects: cards.map(({ page, previewImage, backgroundColor }) => ({
        slug: page.slug,
        title: page.title,
        color: backgroundColor || "#333333",
        picture: previewImage.rendition.url,
        tools: tools[page.slug] ?? [],
      })),
    },
  };
}
