import Link from "next/link";
import { OcPackMasthead, OcPackEndBand } from "@/components/blog/oc-pack-chrome";
import { OC_FONT } from "@/components/podcast/oc-pack-brand";
import BlogLayout from "../_layout";

/**
 * Contact page for The OC Pack publication: /blog/oc-pack/contact.
 * The one public contact address, the same hello@thejoydigi.com the
 * site uses everywhere.
 */
export default function OcPackContact() {
  return (
    <BlogLayout
      publication="oc-pack"
      seo={{
        title: "Contact The OC Pack | The Joy Digi",
        description:
          "Contact The OC Pack, the weekly podcast and blog for Orange County pet parents: hello@thejoydigi.com.",
      }}
    >
      <div className={"blog-light pub-oc-pack " + OC_FONT.vars}>
        <header className="b-head">
          <Link href="/blog/oc-pack" className="b-back">
            ← All articles in The OC Pack
          </Link>
          <OcPackMasthead category="Contact" />
          <p className="b-kicker b-kicker--ocp">Contact</p>
          <h1 className="b-title">Contact The OC Pack</h1>
        </header>
        <div className="b-grid">
          <div className="b-grid__main">
            <div className="post-prose">
              <p>
                Email is the way to reach The OC Pack:
              </p>
              <p>
                <a href="mailto:hello@thejoydigi.com">
                  hello@thejoydigi.com
                </a>
              </p>
              <h2>What to write about</h2>
              <ul>
                <li>
                  A question about life with a dog in Orange County. The
                  podcast answers listener questions in its Ask the Pack
                  segment.
                </li>
                <li>
                  A correction. If something here looks wrong, say what and
                  where; it gets checked against the source.
                </li>
                <li>
                  A local tip: a place, a price change, or an event other
                  Orange County pet parents should know about.
                </li>
              </ul>
              <p>
                The OC Pack is published by The Joy Digi. Read more{" "}
                <Link href="/blog/oc-pack/about">about the publication</Link>
                .
              </p>
            </div>
            <OcPackEndBand />
          </div>
        </div>
      </div>
    </BlogLayout>
  );
}
