#!/bin/bash
cd "$(dirname "$0")"
python3 - <<'PY'
import os, base64, json

dev = os.getcwd()
assets_dir = os.path.join(dev, "assets")
out_js = os.path.join(dev, "config/offline-assets.js")

MIME = {
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".gif": "image/gif", ".webp": "image/webp", ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg", ".wav": "audio/wav", ".fnt": "text/plain",
    ".xml": "text/xml", ".txt": "text/plain", ".scn": "application/octet-stream",
    ".json": "application/json",
}

bundle = {}
for root, dirs, files in os.walk(assets_dir):
    for fn in sorted(files):
        if fn.startswith("."): continue
        abs_p = os.path.join(root, fn)
        rel_p = os.path.relpath(abs_p, dev).replace(os.sep, "/")
        ext = os.path.splitext(fn)[1].lower()
        mime = MIME.get(ext, "application/octet-stream")
        with open(abs_p, "rb") as f:
            raw = f.read()
        bundle[rel_p] = f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"

with open(out_js, "w") as f:
    f.write("window.__FILE_ASSETS__ = ")
    json.dump(bundle, f, separators=(",", ":"))
    f.write(";\n")

print(f"Updated config/offline-assets.js ({len(bundle)} assets). You can now double-click index.html!")
PY
