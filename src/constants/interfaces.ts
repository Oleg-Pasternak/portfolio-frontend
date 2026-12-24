export interface WebsiteSettings {
    __typename: string;
    contactEmail: string;
    footerText: string;
    githubLink: string;
    linkedinLink: string;
    pageIcon: {
      rendition: Rendition;
    };
    /** Address of the picture. */
    favicon: string;
}

export interface TitleAndText {
  title: string;
  text: string;
}

export interface AboutTexts {
  titleFirstLine: string;
  titleSecondLine: string;
  job: string;
  place: string;
  story: string;
  toolsHeading: string;
  siteTools: string[];
  rulesHeading: string;
  speed: TitleAndText;
  movement: TitleAndText;
  whole: TitleAndText;
  seoTitle: string;
  seoDescription: string;
}

export interface ContactTexts {
  title: string;
  topics: string[];
  thanksTitle: string;
  /** {name} and {email} stand for what the person wrote. */
  thanksText: string;
}

export interface Landing {
    __typename: string;
    color1: string;
    color2: string;
    content: object[];
    pageDescription: string;
    seoTitle: string;
    darkMode: boolean;
    title: string;
    pageIcon: {
      rendition: Rendition;
    };
    advancedHero: boolean;
}

export interface Project {
  __typename: string;
  title: string;
  seoTitle: string;
  searchDescription: string;
  description: string;
  iosUrl: string;
  websiteUrl: string;
  projectLogo: Rendition;
  mainVideoPreview: Rendition;
  content: object[];
  caseStudy: CaseStudyData | null;
}

export interface CaseStudyData {
  role: string | null;
  tools: string | null;
  team: string | null;
  work: string[];
}

/** What a project looks like in a list of projects. */
export type ProjectCard = Pick<ProjectItem, "page" | "previewImage" | "backgroundColor">;

export interface ProjectItem {
  __typename: string;
  employer: {
    __typename: string;
    link: string;
    title: string;
  };
  link: string;
  title: string;
  page: {
    __typename: string;
    title: string;
    slug: string;
    description?: string | null;
  };
  previewImage: {
    __typename: string;
    rendition: {
      url: string;
      __typename: string;
    };
  };
  backgroundColor: string;
}

  
export interface StackBlockProps {
  leftSide: {
    title: string;
    content: {
      text: string;
      icons: {
        rendition: Rendition;
      }[];
    }[];
  };
  rightSide: {
    title: string;
    content: {
      text: string;
      icons: {
        rendition: Rendition;
      }[];
    }[];
  };
  color1: string;
  color2: string;
  darkMode?: boolean;
}

export interface StackOverviewBlockProps {
  title: string;
  description: string;
  icons: {
    rendition: Rendition;
  }[];
  color1: string;
  color2: string;
  darkMode?: boolean;
}

export interface ImageProps {
  image: {
    rendition: {
      url: string;
    };
  };
  maxHeight?: string;
  disableParallax?: boolean;
  padding?: string;
}

export interface Rendition {
  url: string;
  rendition: {
    url: string;
  }
  __typename: string;
}