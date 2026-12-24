import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { PageLink } from "src/components/ui/PageLink";
import { ProjectItem } from "src/constants/interfaces";
import { createTwist } from "./twist";

const BANDS = 28;

interface ProjectsBlockProps {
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

// Darker than in the admin panel, so white text is readable on all of them.
const tintOf = (project: ProjectItem) =>
  `color-mix(in srgb, ${project.backgroundColor || "#333333"} 70%, black)`;

/**
 * One project at a time fills the screen. Scrolling twists its picture into the
 * next one, and the background takes that project's colour.
 */
export const ProjectsBlock: React.FC<ProjectsBlockProps> = ({ projects }) => {
  const [active, setActive] = useState(0);
  // The project whose picture lies flat; null while it twists.
  const [resting, setResting] = useState<number | null>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const bandsRef = useRef<HTMLDivElement>(null);
  const belowRef = useRef<HTMLDivElement>(null);
  const aboveRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLElement>(null);
  const count = projects.length;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !bandsRef.current || !belowRef.current || !aboveRef.current) return;
    const twist = createTwist(
      bandsRef.current,
      [belowRef.current, aboveRef.current],
      projects.map((project) => ({
        picture: project.previewImage.rendition.url,
        color: tintOf(project),
      })),
      setResting
    );

    const onScroll = () => {
      const { top, height } = section.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      // Every project has an equal part of the scroll, and its line shows how
      // much of that part is behind.
      const position = progress * count;
      const index = Math.min(count - 1, Math.floor(position));
      Array.from(namesRef.current?.children ?? []).forEach((name, line) => {
        const filled = Math.min(1, Math.max(0, position - line));
        (name as HTMLElement).style.setProperty("--filled", filled.toFixed(4));
      });
      setActive(index);
      twist.show(index);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      twist.stop();
    };
  }, [projects, count]);

  const goTo = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const { top, height } = section.getBoundingClientRect();
    const start = window.scrollY + top;
    // A little into its part, so its line has visibly started.
    window.scrollTo({ top: start + ((height - window.innerHeight) * (index + 0.1)) / count });
  };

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

        <h2>Featured work</h2>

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
          <div className="projects-bands" ref={bandsRef} aria-hidden="true">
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
