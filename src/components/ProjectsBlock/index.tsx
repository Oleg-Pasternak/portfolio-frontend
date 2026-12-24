import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useScrollSteps } from "src/hooks/useScrollSteps";
import { PageLink } from "src/components/ui/PageLink";
import { ProjectItem } from "src/constants/interfaces";
import { createTwist } from "./twist";

const BANDS = 28;

interface ProjectsBlockProps {
  title: string;
  projects: ProjectItem[];
}

/** The first sentence of a rich text from the admin panel, as plain text. */
const firstSentence = (html?: string | null) => {
  const text = (html ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#39;|&rsquo;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
  return text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
};

// White text is on top, so the admin panel should hold fairly dark colours.
const tintOf = (project: ProjectItem) => project.backgroundColor || "#333333";

/**
 * One project at a time fills the screen. Scrolling twists its picture into the
 * next one, and the background takes that project's colour.
 */
export const ProjectsBlock: React.FC<ProjectsBlockProps> = ({ title, projects }) => {
  // The project whose picture lies flat; null while it twists.
  const [resting, setResting] = useState<number | null>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const bandsRef = useRef<HTMLDivElement>(null);
  const belowRef = useRef<HTMLDivElement>(null);
  const aboveRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLElement>(null);
  const twistRef = useRef<ReturnType<typeof createTwist> | null>(null);
  const count = projects.length;
  const { active, goTo } = useScrollSteps({ section: sectionRef, lines: namesRef, count });

  useEffect(() => {
    if (!bandsRef.current || !belowRef.current || !aboveRef.current) return;
    const twist = createTwist(
      bandsRef.current,
      [belowRef.current, aboveRef.current],
      projects.map((project) => ({
        picture: project.previewImage.rendition.url,
        color: tintOf(project),
      })),
      setResting
    );

    twistRef.current = twist;
    return () => {
      twist.stop();
      twistRef.current = null;
    };
  }, [projects]);

  useEffect(() => {
    twistRef.current?.show(active);
  }, [projects, active]);

  return (
    <section
      className="projects"
      id="projects"
      ref={sectionRef}
      style={{ "--count": count } as React.CSSProperties}
    >
      <div className="projects-stage">
        <div className="projects-tint" ref={belowRef} style={{ backgroundColor: tintOf(projects[0]) }} />
        <div className="projects-tint" ref={aboveRef} style={{ opacity: 0 }} />

        <h2>{title}</h2>

        <div className="projects-texts">
          {projects.map(({ page }, index) => (
            <div key={page.slug} className={index === active ? "projects-text is-active" : "projects-text"}>
              <h3>{page.title}</h3>
              <p>{firstSentence(page.description)}</p>
              <PageLink href={`/project/${page.slug}`}>
                <span className="projects-open">Open project</span>
              </PageLink>
            </div>
          ))}
        </div>

        <div className="projects-picture">
          {projects.map(({ page, previewImage }, index) => (
            <div key={page.slug} className={index === resting ? "projects-flat is-active" : "projects-flat"}>
              <PageLink href={`/project/${page.slug}`}>
                <Image src={previewImage.rendition.url} alt={`${page.title} website`} width={1000} height={600} />
              </PageLink>
            </div>
          ))}
          <div
            className={resting === null ? "projects-bands is-active" : "projects-bands"}
            ref={bandsRef}
            aria-hidden="true"
          >
            {Array.from({ length: BANDS }, (_, index) => (
              <div key={index} style={{ top: `${(index * 100) / BANDS}%`, height: `calc(${100 / BANDS}% + 1px)` }}>
                {[0, 1].map((side) => (
                  <i key={side} style={{ transform: `translateY(${(-index * 100) / BANDS}%)` }} />
                ))}
              </div>
            ))}
          </div>
        </div>

        <nav className="projects-names" ref={namesRef} aria-label="Projects">
          {projects.map(({ page }, index) => (
            <button key={page.slug} aria-current={index === active} onClick={() => goTo(index)}>
              <span>{page.title}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
};

export default ProjectsBlock;
