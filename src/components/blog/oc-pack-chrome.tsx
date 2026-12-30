import Image from "next/image";
import Link from "next/link";
import { OcPackEmailForm } from "@/components/podcast/oc-pack-email-form";

const MONOGRAM = "/blog/oc-pack/monogram.jpg";
const MONOGRAM_ALT =
  "The OC Pack logo: a golden retriever and an orange tabby peeking over big orange OC letters";

/** Top-of-post band: monogram, publication name, tagline. */
export function OcPackMasthead({ category: _category }: { category: string }) {
  return (
    <div className="ocp-mast">
      <Image
        src={MONOGRAM}
        alt={MONOGRAM_ALT}
        width={72}
        height={72}
        className="ocp-mast__logo"
      />
      <div className="ocp-mast__text">
        <span className="ocp-mast__name">The OC Pack</span>
        <span className="ocp-mast__tag">Life with dogs in Orange County.</span>
        <nav className="ocp-mast__nav" aria-label="About The OC Pack">
          <Link href="/blog/oc-pack/about">About</Link>
          <Link href="/blog/oc-pack/author">Author</Link>
          <Link href="/blog/oc-pack/contact">Contact</Link>
        </nav>
      </div>
    </div>
  );
}

/** End-of-post subscribe band. */
export function OcPackEndBand() {
  return (
    <section className="ocp-endband" aria-label="Join the pack">
      <div className="ocp-endband__head">
        <Image
          src={MONOGRAM}
          alt=""
          width={56}
          height={56}
          className="ocp-endband__logo"
        />
        <h2 className="ocp-endband__title">Join the pack</h2>
      </div>
      <p className="ocp-endband__text">
        One email every Friday: the weekend&apos;s best dog plans in Orange
        County, plus new articles and episodes.
      </p>
      <OcPackEmailForm />
      <p className="ocp-endband__links">
        <Link href="/podcasts/oc-pack">Listen to the podcast</Link>
        <Link href="/oc-pack-weekend">This weekend&apos;s guide</Link>
        <Link href="/blog/oc-pack/about">About The OC Pack</Link>
        <Link href="/blog/oc-pack/contact">Contact</Link>
      </p>
    </section>
  );
}
