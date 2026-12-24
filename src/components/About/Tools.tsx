import React, { useState } from "react";
import { PageLink } from "src/components/ui/PageLink";

export interface ToolProject {
  slug: string;
  title: string;
  color: string;
  picture: string;
  tools: string[];
}

const THIS_WEBSITE = {
  title: "This website",
  tools: ["React", "Next.js", "TypeScript", "Node.js", "GraphQL", "Payload CMS", "GSAP", "Lenis", "Sass"],
};

// The same thing can have a longer name in the admin panel.
const SHORT: Record<string, string> = { "Apollo GraphQL": "GraphQL" };
const shorten = (tools: string[]) => tools.map((tool) => SHORT[tool] ?? tool);

/** Pick a tool to see what was made with it. */
export const Tools = ({ projects }: { projects: ToolProject[] }) => {
  const works = projects.map((project) => ({ ...project, tools: shorten(project.tools) }));
  const all = [...works.flatMap(({ tools }) => tools), ...THIS_WEBSITE.tools];
  const countOf = (tool: string) => all.filter((name) => name === tool).length;
  const tools = [...new Set(all)].sort((a, b) => countOf(b) - countOf(a));
  const [picked, setPicked] = useState(tools[0]);
  const stateOf = (list: string[]) => (list.includes(picked) ? "tools-work is-on" : "tools-work");

  return (
    <section className="tools">
      <h2>What I work with</h2>
      <div className="tools-columns">
        <div>
          <ul className="tools-names">
            {tools.map((tool) => (
              <li key={tool}>
                <button
                  aria-pressed={tool === picked}
                  onClick={() => setPicked(tool)}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setPicked(tool)}
                >
                  {tool}
                  <sup>{countOf(tool)}</sup>
                </button>
              </li>
            ))}
          </ul>
          <p className="tools-sum" aria-live="polite">
            {picked}: used in {countOf(picked)} {countOf(picked) === 1 ? "project" : "projects"}
          </p>
        </div>
        <div className="tools-works">
          {works.map(({ slug, title, color, picture, tools: used }) => (
            <div key={slug} className={stateOf(used)} style={{ backgroundColor: color }}>
              <PageLink href={`/project/${slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={picture} alt="" loading="lazy" />
                <span>{title}</span>
              </PageLink>
            </div>
          ))}
          <div className={`${stateOf(THIS_WEBSITE.tools)} tools-this`}>
            <em>You are here</em>
            <span>{THIS_WEBSITE.title}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
