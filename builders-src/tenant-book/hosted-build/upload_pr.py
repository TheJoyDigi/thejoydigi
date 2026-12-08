#!/usr/bin/env python3
"""Create the tenant-book branch, upload hosted/ files, verify tree, open PR.
Uses the stored custom.github credential via the connector helper.
Prints only paths, SHAs and statuses, never any credential."""
import base64, json, sys, urllib.request, urllib.error
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_response_body, ensure_allowed_url

API = "https://api.github.com"
REPO = "/repos/TheJoyDigi/thejoydigi"
ALLOWED = ("api.github.com",)
HOSTED = Path.home() / "workspace/goals/10-a-day-in-new-revenue/files/landlord-builder-launch/hosted"
DEST = "public/havenhostkit/tenant-book"
BRANCH = "havenhostkit-tenant-book-hosted"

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
        msg = raw.decode("utf-8", "replace")[:600]
        print(f"HTTP {e.code} on {method} {path}: {msg}", file=sys.stderr)
        if allow_error:
            return e.code, {}
        raise SystemExit(1)

# 1. Confirm repo and layout
status, repo = call("GET", REPO)
print("repo check:", status, repo.get("full_name"))
status, ws = call("GET", f"{REPO}/contents/public/havenhostkit/wedding-stationery?ref=main")
print("wedding-stationery on main:", status, len(ws) if isinstance(ws, list) else type(ws))
if status != 200:
    print("Layout differs from expectations, stopping", file=sys.stderr)
    raise SystemExit(1)

# 2. Base SHA and branch
_, ref = call("GET", f"{REPO}/git/ref/heads/main")
base_sha = ref["object"]["sha"]
print("main sha:", base_sha)
status, _ = call("POST", f"{REPO}/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": base_sha}, allow_error=True)
if status in (201, 200):
    print("branch created:", status)
else:
    _, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
    print("branch already exists at:", bref["object"]["sha"])

# 3. Upload every file byte-exact
files = sorted(p for p in HOSTED.rglob("*") if p.is_file())
print(f"{len(files)} files to upload")
for p in files:
    rel = p.relative_to(HOSTED).as_posix()
    # If file already exists on branch, include its sha for update
    body = {
        "message": f"HavenHostKit tenant book hosted: add {rel}",
        "content": base64.b64encode(p.read_bytes()).decode(),
        "branch": BRANCH,
    }
    est, existing = call("GET", f"{REPO}/contents/{DEST}/{rel}?ref={BRANCH}", allow_error=True)
    if est == 200 and isinstance(existing, dict) and existing.get("sha"):
        body["sha"] = existing["sha"]
        body["message"] = f"HavenHostKit tenant book hosted: update {rel}"
    status, resp = call("PUT", f"{REPO}/contents/{DEST}/{rel}", body)
    print(f"  {status} {rel} -> commit {resp['commit']['sha'][:10]}")

# 4. Verify branch tree
_, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
head_sha = bref["object"]["sha"]
print("branch head sha:", head_sha)
_, tree_resp = call("GET", f"{REPO}/git/trees/{head_sha}?recursive=1")
tree_paths = [item["path"] for item in tree_resp.get("tree", []) if item.get("type") == "blob"]
tenant_paths = sorted(p for p in tree_paths if p.startswith(DEST + "/"))
expected = sorted(f"{DEST}/{p.relative_to(HOSTED).as_posix()}" for p in files)
print("tenant-book files in tree:", len(tenant_paths))
for p in tenant_paths:
    print("  tree:", p)
if tenant_paths != expected:
    print("TREE MISMATCH", file=sys.stderr)
    print("expected:", expected, file=sys.stderr)
    print("got:", tenant_paths, file=sys.stderr)
    raise SystemExit(1)
print("tree matches hosted exactly: YES")
# Confirm no file outside DEST was touched on this branch relative to main is checked by PR files later

# 5. Create PR (do not merge)
pr_body = (
    "Hosted copy of the Tenant Welcome Book Builder at /havenhostkit/tenant-book/, "
    "download gated by the same Supabase validate-code system as the Airbnb and wedding builders. "
    "Trying the builder is free through the finished book; only the final download asks for the personal access code emailed after purchase. "
    "Packaged ZIP unchanged and gate-free. No other paths touched."
)
status, pr = call("POST", f"{REPO}/pulls", {
    "title": "HavenHostKit: hosted Tenant Welcome Book Builder with access-code gate",
    "head": BRANCH,
    "base": "main",
    "body": pr_body,
}, allow_error=True)
if status in (201, 200):
    print("PR created:", pr.get("number"), pr.get("html_url"))
    print("PR head sha:", pr.get("head", {}).get("sha"))
else:
    # PR may already exist; list it
    _, prs = call("GET", f"{REPO}/pulls?head=TheJoyDigi:{BRANCH}&state=open")
    if prs:
        print("PR already exists:", prs[0].get("number"), prs[0].get("html_url"))
        print("PR head sha:", prs[0].get("head", {}).get("sha"))
    else:
        print("PR creation failed and no existing PR found", file=sys.stderr)
        raise SystemExit(1)
