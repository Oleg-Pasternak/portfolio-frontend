import type { DocumentNode } from "graphql";
import { GET_INITIAL_DATA } from "src/graphql/index";
import { GET_PROJECT_DATA, GET_PROJECT_SLUGS } from "src/graphql/project";
import type { Landing, Project, WebsiteSettings } from "src/constants/interfaces";
import client from "src/utils/apollo_client";

export interface SiteData {
  settings: WebsiteSettings;
  landing: Landing;
}

export interface ProjectData {
  settings: WebsiteSettings;
  project: Project | null;
}

// Errors are not caught here on purpose: a failed request must fail the build
// instead of publishing empty pages.
async function query<T>(document: DocumentNode, variables = {}): Promise<T> {
  const { data } = await client.query({
    query: document,
    variables,
    fetchPolicy: "no-cache",
  });
  return data as T;
}

export const getSiteData = () => query<SiteData>(GET_INITIAL_DATA);

export const getProjectData = (slug: string) =>
  query<ProjectData>(GET_PROJECT_DATA, { slug });

export async function getProjectSlugs(): Promise<string[]> {
  const { projects } = await query<{ projects: { slug: string }[] }>(GET_PROJECT_SLUGS);
  return projects.map((project) => project.slug);
}
