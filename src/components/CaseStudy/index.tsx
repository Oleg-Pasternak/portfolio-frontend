import React, { useEffect, useRef } from "react";
import parse from "html-react-parser";
import { MobilePreview } from "src/components/MobilePreview";
import { PageLink } from "src/components/ui/PageLink";
import type { CaseStudyData, Project, ProjectCard, Rendition } from "src/constants/interfaces";
import { HowItWorks } from "./HowItWorks";
import { PictureRows } from "./PictureRows";

interface CaseStudyProps {
  slug: string;
  project: Project;
  color: string;
  next: ProjectCard | null;
}

type Block = {
  __typename: string;
  title?: string;
  text?: string;
  image?: Rendition;
  images?: Rendition[];
};

const NO_CASE: CaseStudyData = { role: null, tools: null, team: null, work: [] };

const urlOf = (image?: Rendition | null) => image?.rendition?.url;

/** Size of the title in vw: long names get smaller so that they stay on one line. */
const titleSize = (title: string) => Math.min(13, 86 / (title.length * 0.56));

/** A project page: what it is, my part in it, and one of its functions to play with. */
export const CaseStudy = ({ slug, project, color, next }: CaseStudyProps) => {
  const ref = useRef<HTMLElement>(null);
  const { role, tools, team, work } = project.caseStudy ?? NO_CASE;
  const blocks = (project.content ?? []) as Block[];
  const laptop = urlOf(project.mainVideoPreview);
  const about = blocks.find((block) => block.__typename === "Description");
  const wide = blocks.find((block) => block.__typename === "WideImage");
  const phones = blocks.find((block) => block.__typename === "MobilePreview");
  const screens = blocks.find((block) => block.__typename === "DesktopPreview");

  const facts = [
    { name: "My role", value: role },
    { name: "Built with", value: tools },
    { name: "Team", value: team },
  ].filter(({ value }) => value);

  // Parts appear when they are first seen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.classList.add("is-seen");
          observer.unobserve(target);
        }
      },
      { threshold: 0.2 }
    );
    ref.current?.querySelectorAll(".case-appear").forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, [project]);

  return (
    <article className="case" ref={ref} style={{ "--project": color } as React.CSSProperties}>
      <div className="case-hero">
        <h1 style={{ "--size": titleSize(project.title) } as React.CSSProperties}>{project.title}</h1>
        <div className="case-hero-text">
          <div className="case-intro">{project.description && parse(project.description)}</div>
          <div className="case-links">
            {project.websiteUrl && (
              <a href={project.websiteUrl} target="_blank" rel="noreferrer">
                Visit website
              </a>
            )}
            {project.iosUrl && (
              <a href={project.iosUrl} target="_blank" rel="noreferrer">
                App Store
              </a>
            )}
          </div>
        </div>
        {facts.length > 0 && (
          <dl className="case-facts">
            {facts.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {laptop && (
        <div className="case-laptop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={laptop} alt={`${project.title} on a laptop`} />
        </div>
      )}

      {work.length > 0 && (
        <section className="case-work">
          <h2>What I did</h2>
          <ul>
            {work.map((item) => (
              <li key={item} className="case-appear">
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      <HowItWorks key={slug} slug={slug} picture={laptop} />

      {phones?.images && <MobilePreview images={phones.images} color={color} />}

      {about && (
        <section className="case-about">
          <h2>{about.title}</h2>
          <div>{about.text && parse(about.text)}</div>
        </section>
      )}

      {screens?.images ? (
        <PictureRows pictures={screens.images.map((image) => image.rendition.url)} title={project.title} />
      ) : (
        urlOf(wide?.image) && (
          <div className="case-wide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlOf(wide?.image)} alt="" loading="lazy" />
          </div>
        )
      )}

      {next && (
        <div className="case-next" style={{ backgroundColor: next.backgroundColor }}>
          <PageLink href={`/project/${next.page.slug}`}>
            <span className="case-next-label">Next project</span>
            <span className="case-next-title">{next.page.title}</span>
            <span className="case-next-picture">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={next.previewImage.rendition.url} alt="" loading="lazy" />
            </span>
          </PageLink>
        </div>
      )}
    </article>
  );
};
