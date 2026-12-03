import { fold } from '@/lib/text';

const isFence = (line: string) => line.trimStart().startsWith('```');

/**
 * A long body in pieces, cut before each `## ` heading (never inside a code
 * fence), so a screen can mount one section a frame instead of the whole
 * document in one commit. Joined back with newlines, the pieces are the body.
 */
export const docSections = (body: string): string[] => {
  const parts: string[][] = [[]];
  let fenced = false;
  for (const line of body.split('\n')) {
    if (isFence(line)) fenced = !fenced;
    const current = parts[parts.length - 1];
    if (!fenced && line.startsWith('## ') && current.length) parts.push([line]);
    else current.push(line);
  }
  return parts.map((lines) => lines.join('\n')).filter((part) => part.trim().length > 0);
};

/** One `## ` section of a guide: what "On this page" and the topic browser list. */
export type DocHeading = {
  title: string;
  /** Stable within the guide: the `section` a link or the browser jumps to. */
  slug: string;
  /** The piece of `docSections` it opens. */
  index: number;
};

/** A heading's words without its markdown: `**x**`, `` `x` ``, `[x](…)`. */
const plain = (heading: string): string =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim();

/** "Qué es el TDEE?" → "que-es-el-tdee": accents folded, anything else a hyphen. */
export const headingSlug = (title: string): string =>
  fold(title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** A `#fragment` as written, `%`-escapes read back (a malformed one stays as it is). */
const decoded = (fragment: string): string => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

/**
 * The section a link or the browser names. The app's slugs fold accents and
 * collapse punctuation; metrifitness.com's (github-slugger) keep the accents and
 * drop the punctuation ("qué-es-el-tdee", "sets--reps"), so a fragment written
 * on the web is slugged the same way before it is looked up.
 */
export const findHeading = (
  outline: readonly DocHeading[],
  section: string,
): DocHeading | undefined => {
  const slug = headingSlug(decoded(section));
  return slug ? outline.find((heading) => heading.slug === slug) : undefined;
};

/** The guide's `## ` sections in order; a repeated title gets `-1`, `-2`… */
export const docOutline = (body: string): DocHeading[] => {
  const seen = new Map<string, number>();
  return docSections(body).flatMap((part, index) => {
    const [first] = part.split('\n');
    if (!first.startsWith('## ')) return [];
    const title = plain(first.slice(3));
    const base = headingSlug(title) || 'section';
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return [{ title, slug: count ? `${base}-${count}` : base, index }];
  });
};
