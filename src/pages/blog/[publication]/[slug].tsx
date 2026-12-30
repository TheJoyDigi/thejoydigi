import { GetStaticPaths, GetStaticProps } from "next";
import { MDXRemote } from "next-mdx-remote";
import Image from "next/image";
import Link from "next/link";
import {
  getPostByPublicationAndSlug,
  getPostSummaries,
  getRelatedPosts,
  type Post,
  type PostSummary,
} from "@/lib/posts";
import { getPublication } from "@/lib/publications";
import { mdxComponents, OcPackImg } from "@/components/blog/mdx-components";
import { OcPackMasthead } from "@/components/blog/oc-pack-chrome";
import { OC_FONT } from "@/components/podcast/oc-pack-brand";
import ReadingProgress from "@/components/blog/reading-progress";
import Toc from "@/components/blog/toc";
import PostEnd from "@/components/blog/post-end";
import BlogLayout from "../_layout";

interface BlogPostProps {
  post: Post;
  relatedPosts: PostSummary[];
}

export default function BlogPost({ post, relatedPosts }: BlogPostProps) {
  if (!post) return null;

  const publication = getPublication(post.publication);
  const isOcPack = post.publication === "oc-pack";
  const showToc = post.headings.length >= 3 && post.wordCount >= 700;

  return (
    <BlogLayout postData={post}>
      <div
        className={
          isOcPack ? "blog-light pub-oc-pack " + OC_FONT.vars : "blog-light"
        }
      >
        <ReadingProgress targetId="post-body" />
        <header className="b-head">
          <Link href={`/blog/${post.publication}`} className="b-back">
            ← All articles in {publication ? publication.name : "this publication"}
          </Link>
          {isOcPack ? <OcPackMasthead category={post.category} /> : null}
          <p className={isOcPack ? "b-kicker b-kicker--ocp" : "b-kicker"}>
            {isOcPack
              ? post.category
              : publication
                ? publication.name
                : post.category}
            {!isOcPack && post.chapter ? (
              <span className="b-kicker__bug">Chapter {post.chapter.number}</span>
            ) : null}
          </p>
          <h1 className="b-title">{post.title}</h1>
          <div className="b-byline">
            <span className="b-byline__name">
              {isOcPack ? (
                <Link href="/blog/oc-pack/author">The OC Pack</Link>
              ) : (
                "Long La"
              )}
            </span>
            <span>
              <time dateTime={post.date}>{post.dateLabel}</time>
            </span>
            <span>{post.readingTime} min read</span>
          </div>
          {isOcPack ? (
            <div className="ocp-hero">
              <Image
                src={post.coverImage}
                alt={post.title}
                width={1600}
                height={900}
                sizes="(max-width: 768px) 100vw, 720px"
                style={{ height: "auto" }}
                priority
              />
            </div>
          ) : null}
        </header>

        <div className="b-grid">
          <aside className="b-grid__toc">
            {showToc ? <Toc headings={post.headings} variant="rail" /> : null}
          </aside>
          <article className="b-grid__main">
            {showToc ? (
              <div className="b-toc-m-wrap">
                <Toc headings={post.headings} variant="mobile" />
              </div>
            ) : null}
            <div id="post-body" className="post-prose">
              <MDXRemote
                {...post.content}
                components={
                  isOcPack
                    ? { ...mdxComponents, img: OcPackImg }
                    : mdxComponents
                }
              />
            </div>
            <PostEnd post={post} related={relatedPosts} />
          </article>
          <div className="b-grid__gutter" aria-hidden="true" />
        </div>
      </div>
    </BlogLayout>
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getPostSummaries();
  const paths = posts.map((post) => ({
    params: { publication: post.publication, slug: post.slug },
  }));

  return {
    paths,
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<BlogPostProps> = async ({
  params,
}) => {
  const publication = params?.publication as string;
  const slug = params?.slug as string;

  // Unknown publication: clean 404, never a half-resolved post page.
  if (!getPublication(publication)) {
    return { notFound: true };
  }

  const post = await getPostByPublicationAndSlug(publication, slug);

  if (!post) {
    return { notFound: true };
  }

  const relatedPosts = await getRelatedPosts(post);

  return {
    props: {
      post,
      relatedPosts,
    },
  };
};
