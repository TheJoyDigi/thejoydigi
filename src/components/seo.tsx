import { NextSeo } from "next-seo";
import Head from "next/head";
import { useRouter } from "next/router";

interface DefaultSEOProps {
  title?: string;
  description?: string;
  image?: string;
  noindex?: boolean;
}

const SITE_URL = "https://www.thejoydigi.com";

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "The Joy Digi",
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
    },
    {
      "@type": "WebSite",
      name: "The Joy Digi",
      url: SITE_URL,
      publisher: { "@type": "Organization", name: "The Joy Digi" },
    },
  ],
};

export const DefaultSEO: React.FC<DefaultSEOProps> = ({
  title = "The Joy Digi: Podcasts by Long La",
  description = "The Joy Digi is Long La's independent podcast studio: Value, Created, Money, Mastered, Incentives, Decoded, The OC Pack, and the Anthropic Blogcast. Every episode free.",
  image = "/og/site/home.png",
  noindex = false,
}) => {
  const { asPath } = useRouter();
  const url = `${SITE_URL}${asPath.split(/[?#]/)[0]}`;
  const imageUrl = image.startsWith("/") ? `${SITE_URL}${image}` : image;
  return (
    <>
      <NextSeo
        title={title}
        description={description}
        canonical={url}
        noindex={noindex}
        openGraph={{
          type: "website",
          url,
          title,
          description,
          images: [
            {
              url: imageUrl,
              width: 1200,
              height: 630,
              alt: title,
            },
          ],
          siteName: "TheJoyDigi",
        }}
        twitter={{
          handle: "@thejoydigi",
          site: "@thejoydigi",
          cardType: "summary_large_image",
        }}
        additionalMetaTags={[
          {
            name: "keywords",
            content:
              "Long La, The Joy Digi, podcasts, podcast studio, Value Created, Money Mastered, Incentives Decoded, The OC Pack, Anthropic Blogcast",
          },
          {
            name: "author",
            content: "TheJoyDigi",
          },
          {
            name: "copyright",
            content: "© 2026 TheJoyDigi. All rights reserved.",
          },
        ]}
      />
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </Head>
    </>
  );
};

interface BlogPostSEOProps {
  title: string;
  description: string;
  date: string;
  author: string;
  slug: string;
  hasCoverImage: boolean;
  /** The post's own frontmatter category (its publication lane). */
  category?: string;
  /** The book chapter the post is grounded in, when it has one. */
  chapterTitle?: string;
  /** Canonical page path. Post pages pass `/blog/<publication>/<slug>` explicitly
   *  (posts nest under their publication section); the `/blog/<slug>` default is
   *  only a fallback for legacy callers like /seo-plan. */
  path?: string;
}

/** Publication blog names for the JSON-LD isPartOf, keyed by URL segment. */
const BLOG_NAMES: Record<string, string> = {
  "value-created": "Value, Created",
  "oc-pack": "The OC Pack",
  "money-mastered": "Money, Mastered",
  "anthropic-blogcast": "Anthropic Blogcast",
};

export const BlogPostSEO: React.FC<BlogPostSEOProps> = ({
  title,
  description,
  date,
  author,
  slug,
  hasCoverImage,
  category,
  chapterTitle,
  path,
}) => {
  const pagePath = path ?? `/blog/${slug}`;
  const pageUrl = `https://www.thejoydigi.com${pagePath}`;
  const imageUrl = hasCoverImage
    ? `${SITE_URL}/og/blog/${slug}.png`
    : `${SITE_URL}/og/site/home.png`;

  const fullTitle = `${title} - TheJoyDigi Blog`;
  const formattedDate = new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // The blog this post belongs to, from its /blog/<publication>/<slug> path.
  const publicationSlug = pagePath.split("/")[2] ?? "value-created";
  const blogName = BLOG_NAMES[publicationSlug] ?? "Value, Created";
  const blogUrl = `${SITE_URL}/blog/${publicationSlug}`;
  // The post's own topic: its chapter when it has one, else its category.
  const topicTags = [category, chapterTitle].filter(Boolean) as string[];

  // The OC Pack is a news desk: its articles carry NewsArticle markup
  // under The OC Pack byline, with The OC Pack as author and publisher.
  const isOcPack = publicationSlug === "oc-pack";
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": isOcPack ? "NewsArticle" : "BlogPosting",
    headline: title,
    description,
    datePublished: date,
    dateModified: date,
    author: isOcPack
      ? {
          "@type": "Organization",
          name: "The OC Pack",
          url: `${SITE_URL}/blog/oc-pack/author`,
        }
      : { "@type": "Organization", name: "The Joy Digi", url: "https://www.thejoydigi.com" },
    publisher: isOcPack
      ? {
          "@type": "Organization",
          name: "The OC Pack",
          url: blogUrl,
          logo: {
            "@type": "ImageObject",
            url: `${SITE_URL}/blog/oc-pack/monogram.jpg`,
          },
        }
      : { "@type": "Organization", name: "The Joy Digi", url: "https://www.thejoydigi.com" },
    mainEntityOfPage: pageUrl,
    image: imageUrl,
    isPartOf: { "@type": "Blog", name: blogName, url: blogUrl },
  };

  return (
    <>
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
    </Head>
    <NextSeo
      title={fullTitle}
      description={description}
      canonical={pageUrl}
      openGraph={{
        type: "article",
        url: pageUrl,
        title: fullTitle,
        description,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
        article: {
          publishedTime: date,
          authors: [author],
          section: category ?? blogName,
          tags: topicTags.length ? topicTags : [blogName],
        },
        siteName: "TheJoyDigi",
      }}
      twitter={{
        handle: "@thejoydigi",
        site: "@thejoydigi",
        cardType: "summary_large_image",
      }}
      additionalMetaTags={[
        {
          name: "keywords",
          content: [...topicTags, title.toLowerCase()].join(", "),
        },
        {
          name: "robots",
          content: "index, follow",
        },
      ]}
    />
    </>
  );
};
