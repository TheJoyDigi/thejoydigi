#!/usr/bin/env python3
"""Create the wedding-stationery branch and upload hosted/ files.
Uses the stored custom.github credential via the connector helper.
Prints only paths, SHAs and statuses, never any credential."""
import base64, json, sys, urllib.request
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_response_body, ensure_allowed_url

API = "https://api.github.com"
REPO = "/repos/TheJoyDigi/thejoydigi"
ALLOWED = ("api.github.com",)
HOSTED = Path.home() / "workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch/hosted"
DEST = "public/havenhostkit/wedding-stationery"
BRANCH = "havenhostkit-wedding-stationery-hosted"

def call(method, path, body=None):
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
            return resp.status, json.loads(read_response_body(resp) or b"{}")
    except urllib.error.HTTPError as e:
        raw = read_response_body(e)
        print(f"HTTP {e.code} on {method} {path}: {raw.decode('utf-8', 'replace')[:400]}", file=sys.stderr)
        raise SystemExit(1)

# 1. base SHA
_, ref = call("GET", f"{REPO}/git/ref/heads/main")
base_sha = ref["object"]["sha"]
print("main sha:", base_sha)

# 2. branch (tolerate already-exists from a partial earlier run)
try:
    status, _ = call("POST", f"{REPO}/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": base_sha})
    print("branch created:", status)
except SystemExit:
    _, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
    print("branch already exists at:", bref["object"]["sha"])

# 3. upload every file, byte-exact
files = sorted(p for p in HOSTED.rglob("*") if p.is_file())
print(f"{len(files)} files to upload")
for p in files:
    rel = p.relative_to(HOSTED).as_posix()
    body = {
        "message": f"HavenHostKit wedding stationery hosted: add {rel}",
        "content": base64.b64encode(p.read_bytes()).decode(),
        "branch": BRANCH,
    }
    status, resp = call("PUT", f"{REPO}/contents/{DEST}/{rel}", body)
    print(f"  {status} {rel} -> commit {resp['commit']['sha'][:10]}")

# 4. branch tip
_, bref = call("GET", f"{REPO}/git/ref/heads/{BRANCH}")
print("branch head sha:", bref["object"]["sha"])
