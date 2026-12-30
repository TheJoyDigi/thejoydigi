import { getPostSummaries, postUrl } from "@/lib/posts";

// Google News sitemap for The OC Pack. News sitemaps may only carry
// articles from the last 48 hours, so the window is computed from each
// post's real frontmatter date on every request; nothing is hardcoded
// and the file ages out on its own between publishes.
export const dynamic = "force-dynamic";

const PUBLICATION_NAME = "The OC Pack";
const WINDOW_MS = 48 * 60 * 60 * 1000;

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const now = Date.now();
  const posts = (await getPostSummaries("oc-pack")).filter((post) => {
    const published = new Date(post.date).getTime();
    return (
      !Number.isNaN(published) &&
      published <= now &&
      now - published <= WINDOW_MS
    );
  });

  const items = posts
    .map((post) => {
      const publicationDate = new Date(post.date).toISOString();
      return [
        "  <url>",
        `    <loc>${xmlEscape(postUrl(post.publication, post.slug))}</loc>`,
        "    <news:news>",
        "      <news:publication>",
        `        <news:name>${xmlEscape(PUBLICATION_NAME)}</news:name>`,
        "        <news:language>en</news:language>",
        "      </news:publication>",
        `      <news:publication_date>${publicationDate}</news:publication_date>`,
        `      <news:title>${xmlEscape(post.title)}</news:title>`,
        "    </news:news>",
        "  </url>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    items,
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=900, s-maxage=900",
    },
  });
}
