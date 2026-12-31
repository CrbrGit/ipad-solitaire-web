#!/usr/bin/env python3
"""Lists every site file in sw.js with a fingerprint of its content, and a version made from all of them. Run after each change; --check only verifies."""
import hashlib, json, pathlib, re, sys

site = pathlib.Path(__file__).resolve().parent.parent / "site"
worker = site / "sw.js"
files = sorted(p for p in site.rglob("*") if p.is_file() and p != worker and not p.name.startswith("."))
source = worker.read_text()
digest = hashlib.sha256()
names = {}
for path in files:
    name, content = path.relative_to(site).as_posix(), hashlib.sha256(path.read_bytes())
    digest.update(name.encode() + b"\0" + content.digest())
    names["./" if name == "index.html" else name] = content.hexdigest()[:12]
digest.update(re.sub(r"(?m)^const (VERSION|FILES) = .*;$", "", source).encode())
stamped = re.sub(r'(?m)^const VERSION = .*;$', f'const VERSION = "{digest.hexdigest()[:12]}";', source)
stamped = re.sub(r"(?m)^const FILES = .*;$", lambda _: f"const FILES = {json.dumps(names)};", stamped)
if "--check" in sys.argv:
    sys.exit(0 if stamped == source else "sw.js is out of date: run scripts/stamp.py")
worker.write_text(stamped)
print(f"{len(names)} files, version {digest.hexdigest()[:12]}")
