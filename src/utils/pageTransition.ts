import Router from "next/router";
import type { ProjectData } from "src/utils/content";
import { triggerPageTransition } from "src/constants/triggerPageTransition";

// A click waits at most this long for a page that is not loaded yet.
const LONGEST_WAIT = 1500;

const preloaded = new Map<string, Promise<void>>();
let changing = false;

/** Whether a page is being brought in by a transition right now. */
export const isChangingPage = () => changing;

const loadImage = async (url?: string) => {
  if (!url) return;
  const image = new Image();
  image.src = url;
  await image.decode();
};

/** The pictures at the top of a project page, so they do not pop in later. */
const loadProjectImages = async (href: string) => {
  const { buildId } = window.__NEXT_DATA__;
  const response = await fetch(`/_next/data/${buildId}${href}.json`);
  if (!response.ok) return;
  const { pageProps } = (await response.json()) as { pageProps: { query_data: ProjectData } };
  const project = pageProps.query_data.project;
  await Promise.allSettled([
    loadImage(project?.mainVideoPreview?.rendition?.url),
    loadImage(project?.projectLogo?.rendition?.url),
  ]);
};

/** Loads a page's code, data and first pictures. Repeated calls do nothing. */
export const preloadPage = (href: string) => {
  let loading = preloaded.get(href);
  if (!loading) {
    loading = Promise.all([
      Router.prefetch(href),
      href.startsWith("/project/") ? loadProjectImages(href) : undefined,
    ]).then(
      () => {},
      // Try again next time. The click itself still works without this.
      () => void preloaded.delete(href)
    );
    preloaded.set(href, loading);
  }
  return loading;
};

/** Opens a page with the slide, once the page is there to slide in. */
export const openPage = async (href: string) => {
  if (changing) return;
  const animate =
    "startViewTransition" in document &&
    Router.asPath !== href &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!animate) {
    await Router.push(href);
    return;
  }

  changing = true;
  try {
    // The browser freezes the page during a transition, so load before it.
    await Promise.race([
      preloadPage(href),
      new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT)),
    ]);
    // Resolves when the new page is rendered; only then it is animated.
    const transition = document.startViewTransition(async () => {
      await Router.push(href);
    });
    transition.ready.then(triggerPageTransition, () => {});
    await transition.finished;
  } finally {
    changing = false;
  }
};
