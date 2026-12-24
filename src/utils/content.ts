import type { DocumentNode } from "graphql";
import { GET_ABOUT } from "src/graphql/about";
import { GET_INITIAL_DATA } from "src/graphql/index";
import { GET_NOT_FOUND } from "src/graphql/notFound";
import { GET_PROJECT_DATA, GET_PROJECT_SLUGS, GET_PROJECT_TOOLS } from "src/graphql/project";
import type {
  AboutTexts,
  ContactTexts,
  Landing,
  Project,
  ProjectItem,
  TitleAndText,
  WebsiteSettings,
} from "src/constants/interfaces";
import client from "src/utils/apollo_client";

export interface SiteData {
  settings: WebsiteSettings;
  landing: Landing;
  contactForm: ContactTexts;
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

export const getAbout = async () => (await query<{ about: AboutTexts }>(GET_ABOUT)).about;

export const getNotFound = async () =>
  (await query<{ notFound: TitleAndText }>(GET_NOT_FOUND)).notFound;

export const getProjectData = (slug: string) =>
  query<ProjectData>(GET_PROJECT_DATA, { slug });

export async function getProjectSlugs(): Promise<string[]> {
  const { projects } = await query<{ projects: { slug: string }[] }>(GET_PROJECT_SLUGS);
  return projects.map((project) => project.slug);
}

/** The projects in the order of the home page. */
export async function getProjectCards(): Promise<ProjectItem[]> {
  const { landing } = await getSiteData();
  const block = (landing.content as { __typename: string; projects?: ProjectItem[] }[]).find(
    ({ __typename }) => __typename === "ProjectsBlock"
  );
  return block?.projects ?? [];
}

/** What each project is built with, as written in the admin panel, by slug. */
export async function getProjectTools(): Promise<Record<string, string[]>> {
  const { projects } = await query<{
    projects: { slug: string; caseStudy: { tools: string | null } | null }[];
  }>(GET_PROJECT_TOOLS);
  return Object.fromEntries(
    projects.map(({ slug, caseStudy }) => [
      slug,
      (caseStudy?.tools ?? "")
        .split(",")
        .map((tool) => tool.trim())
        .filter(Boolean),
    ])
  );
}
