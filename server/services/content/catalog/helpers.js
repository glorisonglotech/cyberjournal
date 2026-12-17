import { COVER_IMAGES } from "./covers.js";

/**
 * Catalogue helpers.
 *
 * Entries are declared as tuples to keep ~50 content definitions readable and
 * consistent. Every row maps to a full Article document in the seeder.
 */

/* slug, title, excerpt, difficulty, category, tags, tools, skills, publishedAt, os, featured */
export function buildTutorials(rows) {
  return rows.map(
    ([slug, title, excerpt, difficulty, categorySlug, tags, tools, skills, publishedAt, os = "Web", featured]) => ({
      slug,
      title,
      excerpt,
      file: `${slug}.md`,
      categorySlug,
      articleType: "tutorial",
      platform: "",
      difficulty,
      operatingSystem: os,
      skills,
      tags,
      toolsUsed: tools,
      coverImage: COVER_IMAGES[slug] || `/covers/${slug}.jpg`,
      featured: Boolean(featured),
      publishedAt: `${publishedAt}T09:00:00.000Z`,
      seoTitle: title.slice(0, 70),
      seoDescription: excerpt.slice(0, 170),
      isSample: false,
    }),
  );
}

/* slug, title, excerpt, platform, difficulty, os, category, skills, tags, tools, publishedAt, isSample */
export function buildWriteups(rows) {
  return rows.map(
    ([
      slug,
      title,
      excerpt,
      platform,
      difficulty,
      os,
      categorySlug,
      skills,
      tags,
      tools,
      publishedAt,
      isSample = true,
    ]) => ({
      slug,
      title,
      excerpt,
      file: `${slug}.md`,
      categorySlug,
      articleType: "ctf-writeup",
      platform,
      difficulty,
      operatingSystem: os,
      skills,
      tags,
      toolsUsed: tools,
      coverImage: COVER_IMAGES[slug] || `/covers/${slug}.jpg`,
      featured: false,
      publishedAt: `${publishedAt}T08:00:00.000Z`,
      seoTitle: title.slice(0, 70),
      seoDescription: excerpt.slice(0, 170),
      // Platform write-ups default to demonstration records with redacted
      // values; a fully reproduced series can opt out with the final flag.
      isSample,
    }),
  );
}
