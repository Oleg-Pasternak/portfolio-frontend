import Header from "src/components/Header";
import Head from "src/components/Head";
import Boiler from "src/components/_Boiler";
import Hero from "src/components/Hero";
import Footer from "src/components/Footer";
import { getProjectData, getProjectSlugs, type ProjectData } from "src/utils/content";
import type { WebsiteSettings, Project } from "src/constants/interfaces";
import { WideImage } from "src/components/ui/WideImage";
import { GetStaticPropsContext, GetStaticPathsResult } from "next";
import { useRef, useEffect } from "react";
import { useRevealer } from "src/hooks/useRevealer";
import { isChangingPage } from "src/utils/pageTransition";
import gsap from "gsap";

export default function Project(props: { query_data: ProjectData }) {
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
    <div className="main-container" ref={pageRef} style={{ opacity: 0 }}>
      {project && (
        <>
          <Head page={project.seoTitle ? project.seoTitle : project.title} />
          <Header
            logo={settings.pageIcon}
            contactEmail={settings.contactEmail}
          />
          <Hero
            title={project.title}
            description={project.description}
            projectLogo={project.projectLogo}
            websiteUrl={project.websiteUrl}
            iosUrl={project.iosUrl}
          />
          <WideImage
            image={project.mainVideoPreview}
            maxHeight="initial"
            padding="0 200px"
            disableParallax
          />
          <Boiler pageData={project} />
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
  const query_data = await getProjectData(String(context.params?.slug));
  if (!query_data.project) return { notFound: true };
  return { props: { query_data } };
}

export async function getStaticPaths(): Promise<GetStaticPathsResult> {
  const slugs = await getProjectSlugs();
  return {
    paths: slugs.map((slug) => ({ params: { slug } })),
    fallback: false,
  };
}
