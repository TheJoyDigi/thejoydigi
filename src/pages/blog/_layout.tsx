import { BlogPostSEO, DefaultSEO } from "@/components/seo";
import { SiteFooter } from "@/components/marketing/site-chrome";
import { fontVars } from "@/components/marketing/fonts";
import BlogHeader from "@/components/blog/blog-header";
import {
  DEFAULT_PUBLICATION,
  getPublication,
} from "@/lib/publications";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

type BlogLayoutProps = {
  children: React.ReactNode;
  postData?: {
    slug: string;
    publication: string;
    title: string;
    date: string;
    coverImage: string;
    category: string;
    excerpt: string;
    chapter?: { number: number; title: string; url: string } | null;
  };
  /** Title/description for hub and publication section pages. */
  seo?: {
    title: string;
    description: string;
  };
  /**
   * Publication whose brand leads the page header. Post pages take it from
   * postData; section pages pass their own slug. Defaults to the default
   * publication (the /blog hub is the Value, Created field guide).
   */
  publication?: string;
};

const BlogLayout: React.FC<BlogLayoutProps> = ({
  children,
  postData,
  seo,
  publication: publicationSlug,
}) => {
  const router = useRouter();
  const [currentPostData, setCurrentPostData] = useState(postData);

  useEffect(() => {
    setCurrentPostData(postData);
  }, [postData]);


  return (
    <>
      {router.pathname === "/blog/[publication]/[slug]" && currentPostData ? (
        <BlogPostSEO
          title={currentPostData.title}
          description={currentPostData.excerpt}
          date={currentPostData.date}
          author={
            currentPostData.publication === "oc-pack"
              ? "The OC Pack"
              : "Long La"
          }
          slug={currentPostData.slug}
          path={`/blog/${currentPostData.publication}/${currentPostData.slug}`}
          hasCoverImage={!!currentPostData.coverImage}
          category={currentPostData.category}
          chapterTitle={currentPostData.chapter?.title}
        />
      ) : (
        <DefaultSEO
          image="/og/site/blog.png"
          title={seo?.title || "Value Creation for Founders | The Joy Digi"}
          description={
            seo?.description ||
            "Plain-language answers on how value is created, proven, and priced, for people building a first real business."
          }
        />
      )}
      <div
        className={`${fontVars} min-h-screen bg-[#FDF6EC] text-[#1B140D] [font-family:var(--font-body),system-ui,sans-serif]`}
      >
        <BlogHeader
          publication={
            getPublication(
              publicationSlug || postData?.publication || DEFAULT_PUBLICATION
            ) ?? getPublication(DEFAULT_PUBLICATION)!
          }
        />
        <main>{children}</main>
        <SiteFooter />
      </div>
    </>
  );
};

export default BlogLayout;
