import Head from "next/head";
import Link from "next/link";
import { OcPackMasthead, OcPackEndBand } from "@/components/blog/oc-pack-chrome";
import { OC_FONT } from "@/components/podcast/oc-pack-brand";
import BlogLayout from "../_layout";

const SITE_URL = "https://www.thejoydigi.com";

const authorJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Organization",
    name: "The OC Pack",
    url: `${SITE_URL}/blog/oc-pack`,
    logo: `${SITE_URL}/blog/oc-pack/monogram.jpg`,
    email: "hello@thejoydigi.com",
    description:
      "The OC Pack is a weekly podcast and blog for Orange County pet parents, published by The Joy Digi.",
  },
};

/**
 * Author page for The OC Pack byline: /blog/oc-pack/author.
 * Every article in this publication is published under this byline.
 */
export default function OcPackAuthor() {
  return (
    <BlogLayout
      publication="oc-pack"
      seo={{
        title: "The OC Pack, Author | The Joy Digi",
        description:
          "The OC Pack is the byline for this publication's articles: a weekly podcast and blog for Orange County pet parents, published by The Joy Digi.",
      }}
    >
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(authorJsonLd) }}
        />
      </Head>
      <div className={"blog-light pub-oc-pack " + OC_FONT.vars}>
        <header className="b-head">
          <Link href="/blog/oc-pack" className="b-back">
            ← All articles in The OC Pack
          </Link>
          <OcPackMasthead category="Author" />
          <p className="b-kicker b-kicker--ocp">Author</p>
          <h1 className="b-title">The OC Pack</h1>
        </header>
        <div className="b-grid">
          <div className="b-grid__main">
            <div className="post-prose">
              <p>
                The OC Pack is the byline for this publication&apos;s
                articles. The OC Pack is a weekly podcast and blog for
                Orange County pet parents, published by The Joy Digi, and
                its articles are written for the people who live with dogs
                in Orange County.
              </p>
              <p>
                Every article is checked against the source before it is
                published: the park&apos;s own rules, the clinic&apos;s
                published prices, the city&apos;s posted hours.
              </p>
              <h2>Read and listen</h2>
              <ul>
                <li>
                  <Link href="/blog/oc-pack">The latest articles</Link>
                </li>
                <li>
                  <Link href="/podcasts/oc-pack">The OC Pack podcast</Link>
                </li>
                <li>
                  <Link href="/blog/oc-pack/about">
                    About the publication
                  </Link>
                </li>
              </ul>
              <h2>Contact the author</h2>
              <p>
                <a href="mailto:hello@thejoydigi.com">
                  hello@thejoydigi.com
                </a>{" "}
                · <Link href="/blog/oc-pack/contact">Contact page</Link>
              </p>
            </div>
            <OcPackEndBand />
          </div>
        </div>
      </div>
    </BlogLayout>
  );
}
