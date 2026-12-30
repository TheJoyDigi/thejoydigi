import { GetStaticProps } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPostSummaries, type PostSummary } from "@/lib/posts";
import { getPublication, type Publication } from "@/lib/publications";
import BlogCard from "@/components/blog/blog-card";
import { OcPackEndBand } from "@/components/blog/oc-pack-chrome";
import { OC_FONT } from "@/components/podcast/oc-pack-brand";
import BlogLayout from "../_layout";

interface SectionProps {
  publication: Publication;
  posts: PostSummary[];
}

/**
 * Section index for The OC Pack publication: the blog's own home at
 * /blog/oc-pack, launched once the publication had its first posts ready
 * (launch rule: the first 3 posts ready; see podcast/blog-seo/PROGRAM.md).
 * Post URLs nest under the section at /blog/oc-pack/<slug>.
 */
export default function OcPackSection({ publication, posts }: SectionProps) {
  return (
    <BlogLayout
      publication="oc-pack"
      seo={{
        title: `${publication.name} | The Joy Digi`,
        description: publication.description,
      }}
    >
      <div className={"blog-light pub-oc-pack " + OC_FONT.vars}>
        <div className="b-wrap">
          <header className="b-mast">
            <Link href="/blog" className="b-back">
              ← All articles
            </Link>
            <div className="ocp-mast" style={{ marginTop: 32 }}>
              <Image
                src="/blog/oc-pack/monogram.jpg"
                alt="The OC Pack logo: a golden retriever and an orange tabby peeking over big orange OC letters"
                width={72}
                height={72}
                className="ocp-mast__logo"
              />
              <div className="ocp-mast__text">
                <h1 className="ocp-mast__name" style={{ margin: 0 }}>
                  {publication.name}
                </h1>
                <span className="ocp-mast__tag">{publication.tagline}</span>
              </div>
            </div>
            <p className="b-lead">
              Practical answers for Orange County pet parents: the places
              worth the drive, what care actually costs, and the everyday
              craft of a good life with a dog, checked against the source
              before anything is published.
            </p>
            <p className="b-meta">
              {posts.length} article{posts.length === 1 ? "" : "s"} · New
              articles every day ·{" "}
              <Link href="/podcasts/oc-pack" className="b-inline-link">
                Hear the podcast
              </Link>{" "}
              ·{" "}
              <Link href="/oc-pack-weekend" className="b-inline-link">
                This weekend&apos;s guide
              </Link>{" "}
              ·{" "}
              <Link href="/blog/oc-pack/author" className="b-inline-link">
                The author
              </Link>
            </p>
          </header>

          <section className="b-section" aria-label="The OC Pack articles">
            <div>
              {posts.map((post) => (
                <BlogCard
                  key={`${post.publication}/${post.slug}`}
                  title={post.title}
                  excerpt={post.excerpt}
                  date={post.date}
                  dateLabel={post.dateLabel}
                  slug={post.slug}
                  publication={post.publication}
                  category={post.category}
                  readingTime={post.readingTime}
                  chapter={post.chapter}
                />
              ))}
            </div>
          </section>

          <OcPackEndBand />
        </div>
      </div>
    </BlogLayout>
  );
}

export const getStaticProps: GetStaticProps<SectionProps> = async () => {
  const publication = getPublication("oc-pack");
  if (!publication) throw new Error("oc-pack publication missing");
  const posts = await getPostSummaries("oc-pack");
  return { props: { publication, posts } };
};
