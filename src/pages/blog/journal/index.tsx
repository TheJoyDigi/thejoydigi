import { GetStaticProps } from "next";
import Link from "next/link";
import { getPostSummaries, type PostSummary } from "@/lib/posts";
import { getPublication, type Publication } from "@/lib/publications";
import BlogCard from "@/components/blog/blog-card";
import BlogLayout from "../_layout";

interface SectionProps {
  publication: Publication;
  posts: PostSummary[];
}

/**
 * Section index for TheJoyDigi Journal, the shop's own publication.
 * Post URLs nest under the section at /blog/journal/<slug>; this page is
 * the publication's home and SEO lane.
 */
export default function JournalSection({ publication, posts }: SectionProps) {
  return (
    <BlogLayout
      seo={{ title: `${publication.name} | The Joy Digi`, description: publication.description }}
    >
      <div className="blog-light">
        <div className="b-wrap">
          <header className="b-mast">
            <Link href="/blog" className="b-back">
              ← All articles
            </Link>
            <p className="xp-label" style={{ marginTop: 32 }}>
              Publication
            </p>
            <h1 className="b-h1">{publication.name}</h1>
            <p className="b-lead">{publication.tagline}</p>
            <p className="b-lead" style={{ marginTop: 16 }}>
              This is the shop&apos;s own notebook. It collects what the
              work itself teaches: how to scan and restore the photos in
              the family shoebox, how a keepsake gets made properly, and
              the small tools we build for hosts and families.
            </p>
            <p className="b-meta">
              {posts.length} article{posts.length === 1 ? "" : "s"} · New
              notes as the work teaches them
            </p>
          </header>

          <section className="b-section" aria-label="TheJoyDigi Journal articles">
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
        </div>
      </div>
    </BlogLayout>
  );
}

export const getStaticProps: GetStaticProps<SectionProps> = async () => {
  const publication = getPublication("journal");
  if (!publication) throw new Error("journal publication missing");
  const posts = await getPostSummaries("journal");
  return { props: { publication, posts } };
};
