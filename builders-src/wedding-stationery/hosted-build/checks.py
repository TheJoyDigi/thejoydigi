#!/usr/bin/env python3
"""Local checks for the hosted Wedding Stationery Builder copy (BUILD-BRIEF step 4)."""
import difflib, filecmp, http.server, os, subprocess, sys, threading, urllib.request, functools

BASE = os.path.expanduser("~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch")
APP, HOSTED = os.path.join(BASE, "app"), os.path.join(BASE, "hosted")
EDITED = ["gate-config.js", "index.html", "style.css", "app.js"]
ok_all = True

def files(root):
    out = []
    for d, _, fs in os.walk(root):
        for f in fs:
            out.append(os.path.relpath(os.path.join(d, f), root))
    return sorted(out)

print("== node --check ==")
for f in files(HOSTED):
    if f.endswith(".js"):
        r = subprocess.run(["node", "--check", os.path.join(HOSTED, f)], capture_output=True, text=True)
        print(("OK   " if r.returncode == 0 else "FAIL ") + f, r.stderr.strip()[:200])
        ok_all &= r.returncode == 0

print("== dash sweep (U+2014, U+2013) over created/edited files ==")
extra = [os.path.join(BASE, "hosted-build", x) for x in sys.argv[1:]]
for p in [os.path.join(HOSTED, f) for f in EDITED] + extra:
    t = open(p, encoding="utf-8").read()
    n = t.count(chr(0x2014)) + t.count(chr(0x2013))
    print(f"{n} hits  {os.path.relpath(p, BASE)}")
    ok_all &= n == 0

print("== diff hosted/ vs app/ ==")
fa, fh = files(APP), files(HOSTED)
only_app = sorted(set(fa) - set(fh)); only_h = sorted(set(fh) - set(fa))
print("only in app/:", only_app or "none")
print("only in hosted/:", only_h or "none")
changed = [f for f in sorted(set(fa) & set(fh)) if not filecmp.cmp(os.path.join(APP, f), os.path.join(HOSTED, f), shallow=False)]
same = len(set(fa) & set(fh)) - len(changed)
print(f"byte-identical: {same} files; changed: {changed}")
for f in changed:
    a = open(os.path.join(APP, f), encoding="utf-8").read().splitlines()
    h = open(os.path.join(HOSTED, f), encoding="utf-8").read().splitlines()
    d = list(difflib.unified_diff(a, h, lineterm="", n=0))
    add = sum(1 for l in d if l.startswith("+") and not l.startswith("+++"))
    rem = sum(1 for l in d if l.startswith("-") and not l.startswith("---"))
    print(f"  {f}: +{add} / -{rem} lines")
expect_changed = {"index.html", "style.css", "app.js"}
diff_ok = only_app == [] and only_h == ["gate-config.js"] and set(changed) == expect_changed
print("diff scope as expected:", diff_ok)
ok_all &= diff_ok
# style.css must be a pure append
sa = open(os.path.join(APP, "style.css"), "rb").read(); sh = open(os.path.join(HOSTED, "style.css"), "rb").read()
print("style.css is pure append:", sh.startswith(sa)); ok_all &= sh.startswith(sa)

print("== local serve + fetch every file ==")
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=HOSTED)
Handler.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
paths = [""] + fh
for f in paths:
    url = f"http://127.0.0.1:{port}/{f}"
    try:
        with urllib.request.urlopen(url) as r:
            body = r.read(); code = r.status
        match = True if f == "" else body == open(os.path.join(HOSTED, f), "rb").read()
    except Exception as e:
        code, match = str(e), False
    print(f"{code} {'bytes-match' if match else 'MISMATCH'}  /{f}")
    ok_all &= code == 200 and match
srv.shutdown()
print("ALL CHECKS PASS" if ok_all else "SOME CHECKS FAILED")
sys.exit(0 if ok_all else 1)
