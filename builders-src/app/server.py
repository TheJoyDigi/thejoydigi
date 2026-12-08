#!/usr/bin/env python3
"""HavenHostKit web filler — local dev server (stdlib only).

Run:  python3 server.py [port]        (default 8765)
Then: http://localhost:8765

Serves the client-side app in client/ (the same files deployed to
thejoydigi.com). The app itself is fully client-side: form data never
leaves the browser. This server also exposes /api/generate (Python
engine) purely as a local reference implementation for parity testing.
"""
import json, os, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(APP_DIR, "client")
FONTS_DIR = "/home/hatch/workspace/.fonts"
FONT_OK = {"fraunces-v38-latin-regular.ttf", "fraunces-v38-latin-700.ttf",
           "fraunces-v38-latin-italic.ttf", "inter-v20-latin-regular.ttf",
           "inter-v20-latin-500.ttf", "inter-v20-latin-600.ttf",
           "inter-v20-latin-700.ttf"}
CT = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
      ".ttf": "font/ttf", ".json": "application/json", ".png": "image/png"}

sys.path.insert(0, APP_DIR)
from fields import STEPS, PICKS, PICK_SUBFIELDS
import generate


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/fields":
            payload = {"steps": STEPS, "picks": PICKS, "pick_subfields": PICK_SUBFIELDS}
            return self._send(200, json.dumps(payload), "application/json")
        if path.startswith("/fonts/"):
            name = os.path.basename(path)
            fp = os.path.join(FONTS_DIR, name)
            if name in FONT_OK and os.path.exists(fp):
                return self._send(200, open(fp, "rb").read(), "font/ttf")
            return self._send(404, "not found", "text/plain")
        if path == "/":
            path = "/index.html"
        fp = os.path.join(STATIC, path.lstrip("/"))
        if os.path.isfile(fp):
            ext = os.path.splitext(fp)[1]
            return self._send(200, open(fp, "rb").read(), CT.get(ext, "text/plain"))
        return self._send(404, "not found", "text/plain")

    def do_POST(self):
        if self.path != "/api/generate":
            return self._send(404, "not found", "text/plain")
        try:
            n = int(self.headers.get("Content-Length", 0))
            values = json.loads(self.rfile.read(n) or b"{}")
        except Exception as e:
            return self._send(400, json.dumps({"error": f"bad request: {e}"}), "application/json")
        out = os.path.join(APP_DIR, "sample", "_last_generated.pdf")
        try:
            res = generate.generate_pdf(values, out)
        except Exception as e:
            return self._send(500, json.dumps({"error": f"generation failed: {e}"}), "application/json")
        data = open(out, "rb").read()
        self.send_response(200)
        self.send_header("Content-Type", "application/pdf")
        self.send_header("Content-Disposition", 'attachment; filename="my-welcome-book.pdf"')
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    print(f"HavenHostKit filler running at http://localhost:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
