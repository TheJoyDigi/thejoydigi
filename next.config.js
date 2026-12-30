const withMDX = require("@next/mdx")({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

// Marketing posts removed in the 2026 portfolio relaunch; keep their old URLs resolving.
const removedPosts = require("./removed-blog-posts.json");

// Blog posts moved under their publication section on 2026-10-26 (posts now
// live at /blog/<publication>/<slug>); keep the original flat URLs resolving
// permanently. Slug -> publication.
const movedPosts = {
  "what-is-value-creation-for-founders": "value-created",
  "how-to-get-first-paying-customers": "value-created",
  "how-to-price-my-services": "value-created",
  "how-to-make-my-business-run-without-me": "value-created",
};

// Hosted builders moved from /havenhostkit/<slug> to /app/<slug> on
// 2026-12-08 (owner decision: drop the havenhostkit directory entirely).
// Old path -> new path (destination always carries the trailing slash).
const builderMoves = {
  "/havenhostkit/app": "/app/airbnb-welcome-book/",
  "/havenhostkit/wedding-stationery": "/app/wedding-stationery/",
  "/havenhostkit/realtor-book": "/app/realtor-welcome-book/",
  "/havenhostkit/tenant-book": "/app/tenant-welcome-packet/",
  "/havenhostkit/memorial-program": "/app/memorial-program/",
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  // PostHog via a first-party path so ad blockers don't drop events; see src/lib/analytics.ts.
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
      // Old next-sitemap URL, possibly still submitted in Search Console; serves the sitemap from src/app/sitemap.ts.
      { source: "/sitemap-0.xml", destination: "/sitemap.xml" },
    ];
  },
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: "/case-studies/ruh-roh-retreat",
        destination: "/case-studies/the-blue-sock",
        permanent: true,
      },
      { source: "/services", destination: "/", permanent: true },
      // TheJoyDigi Journal launch (2026-12-23): the photo scanning post
      // moved from Value, Created to the shop's own publication.
      {
        source: "/blog/value-created/how-to-scan-old-family-photos-with-your-phone",
        destination: "/blog/journal/how-to-scan-old-family-photos-with-your-phone",
        permanent: true,
      },
      { source: "/services/:path*", destination: "/", permanent: true },
      ...Object.entries(movedPosts).map(([slug, publication]) => ({
        source: `/blog/${slug}`,
        destination: `/blog/${publication}/${slug}`,
        permanent: true,
      })),
      // Builder moves (2026-12-08): both slash forms of each old
      // /havenhostkit path redirect permanently to the new /app URL
      // (skipTrailingSlashRedirect is on, so the forms are distinct).
      // The new URLs serve at BOTH slash forms directly: the builders
      // reference all assets with root-absolute /app/... paths, so
      // relative-path resolution no longer depends on the trailing
      // slash. (A no-slash -> slash redirect here would loop: Next.js
      // matches redirect sources ignoring the trailing slash.)
      ...Object.entries(builderMoves).flatMap(([oldPath, newPath]) => [
        { source: oldPath, destination: newPath, permanent: true },
        { source: `${oldPath}/`, destination: newPath, permanent: true },
      ]),
      // Shared builder assets (gate, fonts, jspdf) moved with the builders.
      {
        source: "/havenhostkit/shared/:path*",
        destination: "/app/shared/:path*",
        permanent: true,
      },
      ...removedPosts.map((slug) => ({ source: `/blog/${slug}`, destination: "/blog", permanent: true })),
    ];
  },
  // Share cards are prerendered; keep podcast audio out of the route's function bundle (Vercel 250 MB cap).
  outputFileTracingExcludes: { "/og/**/*": ["public/**/*.mp3", "public/**/*.wav", "public/**/*.m4a"] },
  // The news sitemap route reads post frontmatter from posts/ at request time.
  outputFileTracingIncludes: { "/news-sitemap.xml": ["./posts/**"] },
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  images: {
    formats: ["image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [{ hostname: "localhost" }],
  },
};

module.exports = withMDX(nextConfig);
