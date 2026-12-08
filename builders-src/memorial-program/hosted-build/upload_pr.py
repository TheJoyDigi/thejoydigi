#!/usr/bin/env python3
"""Create the memorial-program branch, upload hosted/ files, and open a PR.
Uses the stored custom.github credential via dynamic_credentials.
Prints only paths, SHAs and statuses, never any credential.
Does NOT merge the PR; a separate verify pass does that."""
import base64, json, sys, urllib.request, urllib.error
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_response_body, ensure_allowed_url

API = "https://api.github.com"
REPO = "/repos/TheJoyDigi/thejoydigi"
ALLOWED = ("api.github.com",)
HOSTED = Path.home() / "workspace/goals/10-a-day-in-new-revenue/files/memorial-builder-launch/hosted"
DEST = "public/havenhostkit/memorial-program"
BRANCH = "havenhostkit-memorial-program-hosted"

def call(method, path, body=None, allow_404=False):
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
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = read_response_body(e)
        if allow_404 and e.code == 404:
            return 404, {}
        print(f"HTTP {e.code} on {method} {path}: {raw.decode('utf-8', 'replace')[:400]}", file=sys.stderr)
        raise SystemExit(1)

# 0. layout confirmation
status, repo = call("GET", REPO)
print("repo ok:", repo.get("full_name"), status)
status, sib = call("GET", f"{REPO}/contents/public/havenhostkit/wedding-stationery?ref=main")
names = sorted(x["name"] for x in sib) if isinstance(sib, list) else []
print("wedding-stationery sibling on main:", status, names)
if status != 200 or "gate-config.js" not in names:
    print("Layout differs from expectations. Stopping.", file=sys.stderr)
    raise SystemExit(2)
status, existing = call("GET", f"{REPO}/contents/{DEST}?ref=main", allow_404=True)
print("memorial-program on main status (404 expected):", status)

# 1. base SHA
_, ref = call("GET", f"{REPO}/git/ref/heads/main")
base_sha = ref["object"]["sha"]
print("main sha:", base_sha)

# 2. branch (tolerate already-exists from a partial earlier run)
st, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}", allow_404=True)
if st == 404:
    status, _ = call("POST", f"{REPO}/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": base_sha})
    print("branch created:", status)
else:
    print("branch already exists at:", bref["object"]["sha"])

# 3. upload every file, byte-exact (update in place if a partial run left one)
files = sorted(p for p in HOSTED.rglob("*") if p.is_file())
print(f"{len(files)} files to upload")
for p in files:
    rel = p.relative_to(HOSTED).as_posix()
    body = {
        "message": f"HavenHostKit memorial program hosted: add {rel}",
        "content": base64.b64encode(p.read_bytes()).decode(),
        "branch": BRANCH,
    }
    st, cur = call("GET", f"{REPO}/contents/{DEST}/{rel}?ref={BRANCH}", allow_404=True)
    if st == 200:
        body["sha"] = cur["sha"]
    status, resp = call("PUT", f"{REPO}/contents/{DEST}/{rel}", body)
    print(f"  {status} {rel} -> commit {resp['commit']['sha'][:10]}")

# 4. branch tip + tree confirmation
_, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
head_sha = bref["object"]["sha"]
print("branch head sha:", head_sha)
_, tree = call("GET", f"{REPO}/git/trees/{head_sha}?recursive=1")
paths = sorted(x["path"] for x in tree.get("tree", []) if x["type"] == "blob")
mem_paths = sorted(x[len(DEST) + 1:] for x in paths if x.startswith(DEST + "/"))
local = sorted(p.relative_to(HOSTED).as_posix() for p in files)
print("tree memorial files match hosted/:", mem_paths == local)
if mem_paths != local:
    print("local:", local); print("tree:", mem_paths); raise SystemExit(3)
_, base_tree = call("GET", f"{REPO}/git/trees/{base_sha}?recursive=1")
base_paths = sorted(x["path"] for x in base_tree.get("tree", []) if x["type"] == "blob")
changed_outside = [x for x in paths if x not in base_paths and not x.startswith(DEST + "/")]
print("files outside DEST added:", changed_outside)

# 5. create PR (or reuse an open one from a partial run)
status, prs = call("GET", f"{REPO}/pulls?head=TheJoyDigi:{BRANCH}&state=open")
if prs:
    pr = prs[0]
    print("PR already open:", pr["number"], pr["html_url"])
else:
    body_text = (
        "Hosted copy of the Memorial Program Builder at /havenhostkit/memorial-program/. "
        "Trying the builder is free end to end, including the sample program; downloading the finished program "
        "is gated by the same Supabase validate-code system as the Airbnb and wedding builders "
        "(personal access code emailed to the buyer after purchase, unlock stored under this app's own key). "
        "The packaged ZIP (memorial-program-builder.zip) is unchanged and gate-free. "
        "No paths outside public/havenhostkit/memorial-program/ were touched."
    )
    status, pr = call("POST", f"{REPO}/pulls", {
        "title": "HavenHostKit: hosted Memorial Program Builder with access-code gate",
        "head": BRANCH,
        "base": "main",
        "body": body_text,
    })
    print("PR created:", status)
print("PR number:", pr["number"])
print("PR URL:", pr["html_url"])
print("PR head sha:", pr["head"]["sha"])
