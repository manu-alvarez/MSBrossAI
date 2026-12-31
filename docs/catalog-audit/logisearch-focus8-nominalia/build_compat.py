#!/usr/bin/env python3
"""Offline Nominalia MIME adaptation of the exact LogiSearch Focus8 source.
No network, deployment, secrets, or modification of the source tree."""
import argparse, hashlib, json, zipfile
from pathlib import Path

FILES = (
    "container-check.mjs", "grounding.mjs", "auto-text-router.mjs",
    "route-evidence.mjs", "index-logisearch-premium.js", "history-store.mjs",
    "sana-image.mjs", "volumetric-weight.mjs", "saved.mjs", "tracking-sources.mjs",
    "logisearch-gateway-client.js", "cbm-planner.mjs", "image-prompt.mjs",
)
MAPPING = {name: name.rsplit(".", 1)[0] + ".focus8.js" for name in FILES}
PREFIX = "app/logisearch/"
def digest(data):
    return hashlib.sha256(data).hexdigest()

def build(source, manifest):
    expected = json.loads(manifest.read_text())
    output = {}
    for original, filename in MAPPING.items():
        data = (source / "release-v3" / original).read_text(encoding="utf-8")
        for old, new in MAPPING.items():
            data = data.replace("./" + old, "./" + new)
        output[PREFIX + "release-v3/" + filename] = data.encode("utf-8")
    page = (source / "index.html").read_text(encoding="utf-8")
    old = './release-v3/index-logisearch-premium.js?v=20261231.focus8'
    new = './release-v3/index-logisearch-premium.focus8.js?v=20261231.focus8fix'
    assert page.count(old) == 1, "unexpected HTML source"
    output[PREFIX + "index.html"] = page.replace(old, new).encode("utf-8")
    assert len(output) == 14 and set(output) == set(expected), "wrong manifest paths"
    for path, data in output.items():
        assert digest(data) == expected[path], f"source or transformation mismatch: {path}"
    return output

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Local apps/logisearch directory from exact original commit")
    parser.add_argument("zip", type=Path, help="Output ZIP (must not exist)")
    parser.add_argument("--manifest", type=Path, default=Path(__file__).with_name("manifest.json"))
    args = parser.parse_args()
    output = build(args.source, args.manifest)
    with zipfile.ZipFile(args.zip, "x", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(output, key=lambda p: p.endswith("/index.html")):
            archive.writestr(path, output[path])
    print("14/14 content hashes verified; app HTML written last. No deployment performed.")
