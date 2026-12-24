import Header from "src/components/Header";
import Head from "src/components/Head";
import { CaseStudy } from "src/components/CaseStudy";
import Footer from "src/components/Footer";
import { getProjectCards, getProjectData, getProjectSlugs, type ProjectData } from "src/utils/content";
import type { WebsiteSettings, Project, ProjectCard } from "src/constants/interfaces";
import { GetStaticPropsContext, GetStaticPathsResult } from "next";
import { useRef, useEffect } from "react";
import { useRevealer } from "src/hooks/useRevealer";
import { isChangingPage } from "src/utils/pageTransition";
import gsap from "gsap";

interface ProjectPageProps {
  slug: string;
  query_data: ProjectData;
  color: string;
  next: ProjectCard | null;
}

export default function Project(props: ProjectPageProps) {
  const project: Project | null = props.query_data.project;
  const settings: WebsiteSettings = props.query_data.settings;
  const pageRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const { reveal } = useRevealer();

  useEffect(() => {
    // A page that slides in is complete already: no second entrance.
    if (isChangingPage()) {
      gsap.set(pageRef.current, { opacity: 1 });
    } else if (pageRef.current) {
      gsap.fromTo(
        pageRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 1.2, ease: "power2.inOut" }
      );
    }
  }, []);

  return (
    <div className="main-container case-page"
      ref={pageRef}
      style={{ opacity: 0, "--project": props.color } as React.CSSProperties}
    >
      {project && (
        <>
          <Head page={project.seoTitle ? project.seoTitle : project.title} pageIcon={settings.favicon} />
          <Header
            logo={settings.pageIcon}
            contactEmail={settings.contactEmail}
          />
          <CaseStudy slug={props.slug} project={project} color={props.color} next={props.next} />
          <Footer
            footerText={settings.footerText}
            contactEmail={settings.contactEmail}
            githubLink={settings.githubLink}
            linkedinLink={settings.linkedinLink}
          />
        </>
      )}
    </div>
  );
}

export async function getStaticProps(context: GetStaticPropsContext) {
  const slug = String(context.params?.slug);
  const [query_data, cards] = await Promise.all([getProjectData(slug), getProjectCards()]);
  if (!query_data.project) return { notFound: true };
  const index = cards.findIndex(({ page }) => page.slug === slug);
  const following = cards.length > 1 ? cards[(index + 1) % cards.length] : null;
  return {
    props: {
      slug,
      query_data,
      color: cards[index]?.backgroundColor || "#333333",
      next: following && {
        page: following.page,
        previewImage: following.previewImage,
        backgroundColor: following.backgroundColor || "#333333",
      },
    },
  };
}

export async function getStaticPaths(): Promise<GetStaticPathsResult> {
  const slugs = await getProjectSlugs();
  return {
    paths: slugs.map((slug) => ({ params: { slug } })),
    fallback: false,
  };
}
