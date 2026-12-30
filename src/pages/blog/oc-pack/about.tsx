import Link from "next/link";
import { OcPackMasthead, OcPackEndBand } from "@/components/blog/oc-pack-chrome";
import { OC_FONT } from "@/components/podcast/oc-pack-brand";
import BlogLayout from "../_layout";

/**
 * About page for The OC Pack publication, nested under its blog section
 * alongside the article index: /blog/oc-pack/about.
 */
export default function OcPackAbout() {
  return (
    <BlogLayout
      publication="oc-pack"
      seo={{
        title: "About The OC Pack | The Joy Digi",
        description:
          "The OC Pack is a weekly podcast and blog for Orange County pet parents, published by The Joy Digi: local places, care costs, and the everyday craft of a good life with a dog.",
      }}
    >
      <div className={"blog-light pub-oc-pack " + OC_FONT.vars}>
        <header className="b-head">
          <Link href="/blog/oc-pack" className="b-back">
            ← All articles in The OC Pack
          </Link>
          <OcPackMasthead category="About" />
          <p className="b-kicker b-kicker--ocp">About</p>
          <h1 className="b-title">About The OC Pack</h1>
        </header>
        <div className="b-grid">
          <div className="b-grid__main">
            <div className="post-prose">
              <p>
                The OC Pack is a weekly podcast and blog for Orange County
                pet parents, published by The Joy Digi. Its tagline is the
                whole brief: life with dogs in Orange County.
              </p>
              <h2>What the blog covers</h2>
              <p>
                Practical answers for people who live with dogs in Orange
                County: the places worth the drive, what care actually
                costs, health and safety that is specific to this coast,
                training that works, and the local pet community. Facts are
                checked against the source before anything is published.
              </p>
              <h2>The podcast</h2>
              <p>
                The OC Pack is also a weekly podcast for Orange County pet
                parents.{" "}
                <Link href="/podcasts/oc-pack">Listen to the podcast</Link>{" "}
                or start with{" "}
                <Link href="/oc-pack-weekend">
                  this weekend&apos;s guide
                </Link>
                .
              </p>
              <h2>Who writes it</h2>
              <p>
                Articles here are published under{" "}
                <Link href="/blog/oc-pack/author">The OC Pack</Link> byline.
                Questions, corrections, and local tips are welcome: see the{" "}
                <Link href="/blog/oc-pack/contact">contact page</Link>.
              </p>
            </div>
            <OcPackEndBand />
          </div>
        </div>
      </div>
    </BlogLayout>
  );
}
