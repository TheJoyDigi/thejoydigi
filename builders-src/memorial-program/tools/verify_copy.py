#!/usr/bin/env python3
"""Verify the listing copy constraints: each title 140 characters or
fewer, exactly 13 tags per listing, each tag 20 characters or fewer,
and no em or en dashes anywhere in the file."""
import re, sys

path = sys.argv[1]
text = open(path, encoding="utf-8").read()
fails = []
if "—" in text or "–" in text:
    fails.append("em/en dash found in copy")

sections = re.split(r"^## ", text, flags=re.M)[1:]
for sec in sections:
    name = sec.splitlines()[0].strip()
    tm = re.search(r"### Title\s*\n\s*\n(.+)", sec)
    if tm:
        title = tm.group(1).strip()
        print(f"[{name}] title: {len(title)} chars -> {title}")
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
