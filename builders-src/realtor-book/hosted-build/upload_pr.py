#!/usr/bin/env python3
"""Create the realtor-book branch, upload hosted/ files, verify the tree,
and open the pull request (never merge it).
Uses the stored custom.github credential via the connector helper.
Prints only paths, SHAs and statuses, never any credential."""
import base64, json, sys, urllib.request, urllib.error
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_response_body, ensure_allowed_url

API = "https://api.github.com"
REPO = "/repos/TheJoyDigi/thejoydigi"
ALLOWED = ("api.github.com",)
HOSTED = Path.home() / "workspace/goals/10-a-day-in-new-revenue/files/realtor-builder-launch/hosted"
DEST = "public/havenhostkit/realtor-book"
BRANCH = "havenhostkit-realtor-book-hosted"

def call(method, path, body=None, allow_error=False):
    url = API + path
    ensure_allowed_url(url, ALLOWED)
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("X-GitHub-Api-Version", "2022-11-28")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    add_surrogate_to_request(req, "custom.github", entry_name="access_token", allowed_hosts=ALLOWED)
    try:
        with urllib.request.urlopen(req) as resp:
            raw = read_response_body(resp)
            return resp.status, json.loads(raw or b"{}")
    except urllib.error.HTTPError as e:
        raw = read_response_body(e)
        print(f"HTTP {e.code} on {method} {path}: {raw.decode('utf-8', 'replace')[:500]}", file=sys.stderr)
        if allow_error:
            return e.code, {}
        raise SystemExit(1)

# 1. confirm repo and layout
_, repo = call("GET", REPO)
print("repo ok:", repo.get("full_name"))
status, listing = call("GET", f"{REPO}/contents/public/havenhostkit/wedding-stationery?ref=main", allow_error=True)
if status != 200:
    print("LAYOUT MISMATCH: public/havenhostkit/wedding-stationery not found on main", file=sys.stderr)
    raise SystemExit(2)
names = sorted(item["name"] for item in listing) if isinstance(listing, list) else []
print("wedding-stationery on main contains gate-config.js:", "gate-config.js" in names)
if "gate-config.js" not in names:
    print("LAYOUT MISMATCH: wedding-stationery has no gate-config.js", file=sys.stderr)
    raise SystemExit(2)

# 2. base SHA and branch
_, ref = call("GET", f"{REPO}/git/ref/heads/main")
base_sha = ref["object"]["sha"]
print("main sha:", base_sha)
status, _ = call("POST", f"{REPO}/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": base_sha}, allow_error=True)
if status in (201,):
    print("branch created")
else:
    _, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
    print("branch already exists at:", bref["object"]["sha"])

# 3. upload every file, byte-exact
files = sorted(p for p in HOSTED.rglob("*") if p.is_file())
print(f"{len(files)} files to upload")
for p in files:
    rel = p.relative_to(HOSTED).as_posix()
    # if the file already exists on the branch (partial earlier run), pass its sha
    body = {
        "message": f"HavenHostKit realtor book hosted: add {rel}",
        "content": base64.b64encode(p.read_bytes()).decode(),
        "branch": BRANCH,
    }
    st, existing = call("GET", f"{REPO}/contents/{DEST}/{rel}?ref={BRANCH}", allow_error=True)
    if st == 200 and isinstance(existing, dict) and existing.get("sha"):
        body["sha"] = existing["sha"]
        body["message"] = f"HavenHostKit realtor book hosted: update {rel}"
    status, resp = call("PUT", f"{REPO}/contents/{DEST}/{rel}", body)
    print(f"  {status} {rel} -> commit {resp['commit']['sha'][:10]}")

# 4. verify branch tree vs main tree
_, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
head_sha = bref["object"]["sha"]
print("branch head sha:", head_sha)
_, btree = call("GET", f"{REPO}/git/trees/{head_sha}?recursive=1")
_, mtree = call("GET", f"{REPO}/git/trees/{base_sha}?recursive=1")
bpaths = {i["path"]: i.get("sha") for i in btree.get("tree", []) if i["type"] == "blob"}
mpaths = {i["path"]: i.get("sha") for i in mtree.get("tree", []) if i["type"] == "blob"}
expected = sorted(f"{DEST}/{p.relative_to(HOSTED).as_posix()}" for p in files)
actual_dest = sorted(p for p in bpaths if p.startswith(DEST + "/"))
changed = sorted(p for p in set(bpaths) | set(mpaths) if bpaths.get(p) != mpaths.get(p))
outside = [p for p in changed if not p.startswith(DEST + "/")]
print("realtor-book files on branch match hosted/:", actual_dest == expected)
print("files changed vs main:", len(changed), "outside DEST:", outside)
if actual_dest != expected or outside:
    print("TREE MISMATCH, not creating PR", file=sys.stderr)
    print("expected:", expected, file=sys.stderr)
    print("actual:", actual_dest, file=sys.stderr)
    raise SystemExit(3)

# 5. create the PR (do not merge)
pr_body = (
    "Hosted copy of the Realtor Book Builder at /havenhostkit/realtor-book/, "
    "download gated by the same Supabase validate-code system as the Airbnb and wedding builders. "
    "The packaged ZIP is unchanged and gate-free. No other paths were touched."
)
status, pr = call("POST", f"{REPO}/pulls", {
    "title": "HavenHostKit: hosted Realtor Book Builder with access-code gate",
    "head": BRANCH,
    "base": "main",
    "body": pr_body,
}, allow_error=True)
if status == 201:
    print("PR number:", pr["number"])
    print("PR url:", pr["html_url"])
else:
    _, prs = call("GET", f"{REPO}/pulls?head=TheJoyDigi:{BRANCH}&state=open")
    if prs:
        print("PR already exists, number:", prs[0]["number"])
        print("PR url:", prs[0]["html_url"])
    else:
        raise SystemExit(4)
print("head sha:", head_sha)
