export interface SitePage {
  href: string;
  name: string;
  /** Background while this page is suggested; white text is on it. */
  color: string;
}

/** Only the letters and digits of the last part: "/project/The-Place/" is "theplace". */
const wordOf = (address: string) =>
  (address.split("/").filter(Boolean).pop() ?? "")
    .toLowerCase()
    .replace(/\.(html?|php)$/, "")
    .replace(/[^a-z0-9]/g, "");

/** How many letters have to be added, removed, changed or swapped to get from one word to the other. */
const countTypos = (from: string, to: string) => {
  let before: number[] = [];
  let row = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (let i = 1; i <= from.length; i++) {
    const next = [i];
    for (let j = 1; j <= to.length; j++) {
      const same = from[i - 1] === to[j - 1];
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (same ? 0 : 1));
      const swapped = from[i - 1] === to[j - 2] && from[i - 2] === to[j - 1];
      if (swapped) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return row[to.length];
};

/** The page an address with a mistake in it was probably meant for. */
export const closestPage = (address: string, pages: SitePage[]) => {
  const word = wordOf(address);
  let closest: SitePage | undefined;
  let fewest = Infinity;
  for (const page of pages) {
    const name = wordOf(page.href);
    // "/about-me" and "/heroes" are not typos, but clear enough. Only the exact name
    // is better.
    const isPart =
      word !== name &&
      Math.min(word.length, name.length) > 3 &&
      (word.includes(name) || name.includes(word));
    const typos = isPart ? 0.5 : countTypos(word, name);
    if (typos > name.length / 3 || typos >= fewest) continue;
    closest = page;
    fewest = typos;
  }
  return closest;
};
