import Image from "next/image";
import Link from "next/link";
import type { ChapterRef } from "@/lib/posts";

interface BlogCardProps {
  title: string;
  excerpt: string;
  date: string;
  slug: string;
  /** Publication slug; post URLs nest under it: /blog/<publication>/<slug>. */
  publication: string;
  category: string;
  /** "row" for index lists, "compact" for related reading. */
  variant?: "row" | "compact";
  /** Preformatted date, e.g. "October 26, 2026". Falls back to `date`. */
  dateLabel?: string;
  readingTime?: number;
  chapter?: ChapterRef | null;
}

export default function BlogCard({
  title,
  excerpt,
  date,
  slug,
  publication,
  variant = "row",
  dateLabel,
  readingTime,
  chapter,
}: BlogCardProps) {
  const when = dateLabel || date;
  const meta = readingTime ? `${when} · ${readingTime} min read` : when;
  const href = `/blog/${publication}/${slug}`;

  const isOcPack = publication === "oc-pack";

  if (variant === "compact") {
    return (
      <Link href={href} className={isOcPack ? "b-compact b-compact--ocp" : "b-compact"}>
        {chapter ? (
          <span className="b-compact__ch">Chapter {chapter.number}</span>
        ) : isOcPack ? (
          <span className="b-compact__ch">The OC Pack</span>
        ) : null}
        <span className="b-compact__title">{title}</span>
        <span className="b-compact__meta">{meta}</span>
      </Link>
    );
  }

  return (
    <Link href={href} className={isOcPack ? "b-row b-row--ocp" : "b-row"}>
      <span className="b-row__ch">
        {isOcPack ? (
          <Image
            src="/blog/oc-pack/monogram.jpg"
            alt=""
            width={48}
            height={48}
            className="b-row__thumb"
          />
        ) : chapter ? (
          `CH ${chapter.number}`
        ) : (
          ""
        )}
      </span>
      <span className="b-row__main">
        <span className="b-row__title">{title}</span>
        <span className="b-row__excerpt">{excerpt}</span>
        <span className="b-row__meta">{meta}</span>
      </span>
      <span className="b-row__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
