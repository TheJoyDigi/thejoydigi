import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useState } from "react";
import { CREAM } from "../landing-art/primitives";
import { EMAIL } from "../marketing/site-chrome";
import { OC_FONT } from "../podcast/oc-pack-brand";
import type { Publication } from "@/lib/publications";

const NAV = [
  { href: "/#shows", label: "Shows" },
  { href: "/podcasts", label: "Podcasts" },
  { href: "/books", label: "Books" },
  { href: "/#about", label: "About" },
];

const MONOGRAM = "/blog/oc-pack/monogram.jpg";
const MONOGRAM_ALT =
  "The OC Pack logo: a golden retriever and an orange tabby peeking over big orange OC letters";

/**
 * Blog header: same chrome as the site header, but the main logo is the
 * publication's own brand, not The Joy Digi's. Each blog is its own home:
 * the lockup links to that publication's section at /blog/<slug>. The OC
 * Pack gets its monogram plus Titan One wordmark; publications without a
 * logo asset carry their name as the wordmark.
 */
export default function BlogHeader({
  publication,
}: {
  publication: Publication;
}) {
  const [open, setOpen] = useState(false);
  const { pathname } = useRouter();
  const isOcPack = publication.slug === "oc-pack";
  const hubHref = `/blog/${publication.slug}`;
  const isActive = (href: string) =>
    href === "/#work"
      ? pathname.startsWith("/case-studies")
      : !href.includes("#") && pathname.startsWith(href);

  return (
    <header
      className={`sticky top-0 z-50 bg-[#0B0B0C] ${isOcPack ? OC_FONT.vars : ""}`}
    >
      <div className="container mx-auto flex h-[72px] items-center justify-between px-4">
        <Link
          href={hubHref}
          className="-ml-2 inline-flex shrink-0 items-center gap-3 no-underline hover:no-underline"
          aria-label={`${publication.name} home`}
        >
          {isOcPack ? (
            <>
              <Image
                src={MONOGRAM}
                alt={MONOGRAM_ALT}
                width={48}
                height={48}
                priority
                className="block h-12 w-12 rounded-full border-2 border-[#FEBB55] object-cover"
              />
              <span
                className="text-[26px] leading-none text-[#FFF4DA]"
                style={{ fontFamily: OC_FONT.display }}
              >
                The OC Pack
              </span>
            </>
          ) : (
            <span className="font-bungee text-[22px] leading-none text-[#FDF6EC]">
              {publication.name}
            </span>
          )}
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative text-[15px] font-medium no-underline hover:no-underline transition-colors after:absolute after:-bottom-1 after:left-0 after:h-[2px] after:bg-[#FFC94A] after:transition-all after:duration-300 hover:text-[#FDF6EC] ${
                isActive(item.href)
                  ? "text-[#FDF6EC] after:w-full"
                  : "text-[#FDF6EC]/75 after:w-0 hover:after:w-full"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={`mailto:${EMAIL}`}
            className="btn-joy rounded-full bg-[#FFC94A] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#FFD86B] no-underline hover:no-underline"
          >
            Say hi 👋
          </a>
        </nav>
        <button
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-full border border-[#FDF6EC]/20 md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke={CREAM}
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden
          >
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 8h16M4 16h16" />
            )}
          </svg>
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#FDF6EC]/10 md:hidden"
            aria-label="Mobile"
          >
            <div className="container mx-auto flex flex-col px-4 py-3">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`border-b border-[#FDF6EC]/10 py-3 font-bungee text-2xl no-underline hover:no-underline ${
                    isActive(item.href) ? "text-[#FFC94A]" : "text-[#FDF6EC]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <a
                href={`mailto:${EMAIL}`}
                onClick={() => setOpen(false)}
                className="mt-4 mb-2 rounded-full bg-[#FFC94A] py-3.5 text-center font-semibold text-[#0B0B0C] no-underline hover:no-underline"
              >
                Say hi 👋
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <motion.div
        aria-hidden
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="h-[3px] origin-left bg-spectrum"
      />
    </header>
  );
}
