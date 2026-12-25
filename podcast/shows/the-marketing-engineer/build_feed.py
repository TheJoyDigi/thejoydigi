#!/usr/bin/env python3
"""Build the RSS feed for The Marketing Engineer, mirroring the Incentives, Decoded pattern.

Copies podcast/episodes/the-marketing-engineer-chapter-NN.mp3 into the deploy dir as
the-marketing-engineer-chapter-{n}.mp3, measures real byte size and duration, and writes
feed.xml with titles "The Marketing Engineer — Chapter N: [Title]".

Usage: python3 build_feed.py <deploy_dir> [--date 2026-12-24]
"""
import argparse, datetime as dt, json, shutil, subprocess
from html import escape
from pathlib import Path

SLUG = "the-marketing-engineer"
SITE = "https://www.thejoydigi.com"
HERE = Path(__file__).resolve().parent
EPISODES = HERE.parent / "episodes"
TITLES = [
    "What a Marketing Engineer Is", "The Decision Is the Unit of Work",
    "A Brief History: From Mad Men to Math Men to Machines",
    "Value, Willingness to Pay and the Value Equation", "Jobs, Needs and the Spec Sheet",
    "Models Are Lies That Help You Decide", "Segmentation as Optimization",
    "Choice Models and Conjoint", "The Two Minds in Every Buyer", "Seven Honest Levers",
    "How Brands Actually Grow", "Positioning as a Testable Claim", "Start Where They Are",
    "Pricing Is a Design, Not a Number", "CLV Done Honestly",
    "Retention and Cohorts: The Master Diagnostic", "The A/B Test, Properly",
    "Correlation Is Cheap, Causation Is the Product", "Attribution, MMM and the Triangulation Stack",
    "Uplift, Bandits and the Value of Information", "Growth Loops vs. Funnels",
    "Instrumentation: The Tracking Plan Is the Product", "Budget Allocation as Optimization",
    "Search, Social and the Auction Economy", "Creative Is the Targeting",
    "Lifecycle, CRM and Owned Channels", "The Stack and the Dashboard",
    "SI in the Marketing Stack: Where It Works", "Evaluating Generative Marketing",
    "Goodhart's Law and the Ethics of Optimization",
    "The Marketing Engineering Team and Operating Rhythm", "Value, Engineered: The Capstone",
]
PACIFIC = dt.timezone(dt.timedelta(hours=-8))  # December: PST


def duration(mp3: Path) -> int:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
        check=True, capture_output=True, text=True)
    return round(float(out.stdout.strip()))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("deploy_dir", type=Path)
    ap.add_argument("--date", default="2026-12-24")
    args = ap.parse_args()
    out_dir = args.deploy_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    copy = json.loads((HERE / "descriptions.json").read_text())
    day = dt.datetime.fromisoformat(args.date).replace(hour=9, tzinfo=PACIFIC)
    items = []
    for n, title in enumerate(TITLES, 1):
        src = EPISODES / f"the-marketing-engineer-chapter-{n:02d}.mp3"
        if not src.exists():
            raise SystemExit(f"missing episode MP3: {src}")
        dest = out_dir / f"{SLUG}-chapter-{n}.mp3"
        shutil.copyfile(src, dest)
        secs = duration(dest)
        pub = (day + dt.timedelta(minutes=n)).strftime("%a, %d %b %Y %H:%M:%S %z")
        items.append(f"""<item>
<title>{escape(f"The Marketing Engineer — Chapter {n}: {title}")}</title>
<description>{escape(copy["chapters"][str(n)])}</description>
<pubDate>{pub}</pubDate>
<enclosure url="{SITE}/podcasts/{SLUG}/{dest.name}" length="{dest.stat().st_size}" type="audio/mpeg"/>
<guid isPermaLink="false">tme-ch{n}-{args.date}</guid>
<itunes:author>Long La</itunes:author>
<itunes:episode>{n}</itunes:episode>
<itunes:duration>{secs // 3600}:{secs // 60 % 60:02d}:{secs % 60:02d}</itunes:duration>
<itunes:episodeType>full</itunes:episodeType>
</item>""")
    show = escape(copy["show"])
    feed = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>The Marketing Engineer</title>
<link>{SITE}/podcasts/{SLUG}</link>
<language>en-us</language>
<description>{show}</description>
<itunes:author>Long La</itunes:author>
<itunes:summary>{show}</itunes:summary>
<itunes:owner>
<itunes:name>Long La</itunes:name>
<itunes:email>baolonguit@gmail.com</itunes:email>
</itunes:owner>
<itunes:image href="{SITE}/podcasts/{SLUG}/cover.jpg"/>
<itunes:category text="Business">
<itunes:category text="Marketing"/>
</itunes:category>
<itunes:explicit>false</itunes:explicit>
<itunes:type>serial</itunes:type>
<managingEditor>baolonguit@gmail.com (Long La)</managingEditor>
<atom:link href="{SITE}/podcasts/{SLUG}/feed.xml" rel="self" type="application/rss+xml"/>

""" + "\n\n".join(items) + "\n\n</channel>\n</rss>\n"
    (out_dir / "feed.xml").write_text(feed, encoding="utf-8")
    print(f"Wrote {len(items)} chapters to {out_dir / 'feed.xml'}")


if __name__ == "__main__":
    main()
