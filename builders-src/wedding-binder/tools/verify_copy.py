#!/usr/bin/env python3
"""Verify the listing copy constraints (forked from the Memorial Program
Builder): each title 140 characters or fewer, exactly 13 tags per listing,
each tag 20 characters or fewer, no duplicate tags, no em or en dashes
anywhere in the file, and (new) the builder title front-loads a head term
from the brief's list within its first 40 characters."""
import re, sys

path = sys.argv[1]
text = open(path, encoding="utf-8").read()
fails = []
if "\u2014" in text or "\u2013" in text:
    fails.append("em/en dash found in copy")

sections = re.split(r"^## ", text, flags=re.M)[1:]
for sec in sections:
    name = sec.splitlines()[0].strip()
    tm = re.search(r"### Title\s*\n\s*\n(.+)", sec)
    if tm:
        title = tm.group(1).strip()
        print(f"[{name}] title: {len(title)} chars -> {title}")
        heads = ["wedding planner", "wedding day binder", "wedding day of binder", "wedding itinerary", "wedding timeline",
                 "wedding seating chart", "wedding budget planner", "wedding checklist", "digital wedding planner", "day of coordinator"]
        if not any(h in title.lower()[:40] for h in heads):
            fails.append(f"{name}: no head term in the first 40 characters")
        if len(title) > 140:
            fails.append(f"{name}: title over 140 ({len(title)})")
    gm = re.search(r"### Tags\s*\n\s*\n(.+)", sec)
    if gm:
        tags = [t.strip() for t in gm.group(1).split(",")]
        print(f"[{name}] tags: {len(tags)}")
        for t in tags:
            print(f"    {len(t):2d}  {t}")
            if len(t) > 20:
                fails.append(f"{name}: tag over 20 chars: {t!r} ({len(t)})")
        if len(tags) != 13:
            fails.append(f"{name}: expected 13 tags, got {len(tags)}")
        if len(set(tags)) != len(tags):
            fails.append(f"{name}: duplicate tags")

print("FAILURES:", fails if fails else "none")
sys.exit(1 if fails else 0)
