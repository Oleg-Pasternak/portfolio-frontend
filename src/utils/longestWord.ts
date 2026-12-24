import type { CSSProperties } from "react";

/**
 * For the big headings, whose texts come from the admin panel. Tells the styles
 * how many letters the longest word has: fit-word() in styles/vars.scss makes
 * the text smaller when that word would not fit.
 */
export const longestWord = (text: string) =>
  ({
    "--longest-word": Math.max(...text.split(/\s+/).map((word) => word.length)),
  }) as CSSProperties;
