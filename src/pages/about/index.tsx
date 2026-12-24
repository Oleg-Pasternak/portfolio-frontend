import React from "react";
import Head from "next/head";
import { Hello } from "src/components/About/Hello";
import { Rules } from "src/components/About/Rules";
import { Story } from "src/components/About/Story";
import { type ToolProject, Tools } from "src/components/About/Tools";
import { Contact } from "src/components/Contact";
import Footer from "src/components/Footer";
import Header from "src/components/Header";
import { getProjectCards, getProjectTools, getSiteData } from "src/utils/content";
import type { WebsiteSettings } from "src/constants/interfaces";

interface AboutProps {
  settings: WebsiteSettings;
  projects: ToolProject[];
}

const About = ({ settings, projects }: AboutProps) => (
  <div className="about-page">
    <Head>
      <title>About | Oleg Pasternak</title>
      <meta
        name="description"
        content="Oleg Pasternak, full stack developer in Kyiv, Ukraine: what I work with and how I work."
      />
      <link rel="icon" href={settings.favicon?.rendition?.url} />
    </Head>
    <Header logo={settings.pageIcon} contactEmail={settings.contactEmail} />
    <main>
      <Hello />
      <Story />
      <Tools projects={projects} />
      <Rules />
    </main>
    <Contact email={settings.contactEmail} />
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
  const [{ settings }, cards, tools] = await Promise.all([
    getSiteData(),
    getProjectCards(),
    getProjectTools(),
  ]);
  return {
    props: {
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
