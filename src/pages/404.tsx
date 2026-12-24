import React from "react";
import Head from "next/head";
import Header from "src/components/Header";
import { NotFound } from "src/components/NotFound";
import type { SitePage } from "src/components/NotFound/closestPage";
import { getNotFound, getProjectCards, getSiteData } from "src/utils/content";
import type { TitleAndText, WebsiteSettings } from "src/constants/interfaces";

interface NotFoundPageProps {
  texts: TitleAndText;
  settings: WebsiteSettings;
  projects: SitePage[];
}

const NotFoundPage = ({ texts, settings, projects }: NotFoundPageProps) => (
  <>
    <Head>
      <title>{`Pasternak | ${texts.title}`}</title>
      <meta name="robots" content="noindex" />
      <link rel="icon" href={settings.favicon?.rendition?.url} />
    </Head>
    <NotFound texts={texts} projects={projects}>
      <Header logo={settings.pageIcon} contactEmail={settings.contactEmail} />
    </NotFound>
  </>
);

export default NotFoundPage;

export async function getStaticProps(): Promise<{ props: NotFoundPageProps }> {
  const [texts, { settings }, cards] = await Promise.all([
    getNotFound(),
    getSiteData(),
    getProjectCards(),
  ]);
  return {
    props: {
      texts,
      settings,
      projects: cards.map(({ page, backgroundColor }) => ({
        href: `/project/${page.slug}`,
        name: page.title,
        color: backgroundColor || "#333333",
      })),
    },
  };
}
