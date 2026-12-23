#!/usr/bin/env python3
"""Structural and privacy checks for the public workbench. Stdlib only."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Private markers must never appear in publishable content. Security docs may
# mention generic credential names without containing any actual secret.
PRIVATE_TERMS = [
    "taqu", "他趣", "飞书", "lark-cli", "MaxCompute", "DataWorks",
    "黄博峰", "huangbofeng", "open_id", "私信", "牵线", "鸿蒙", "闪糖",
    "关系专项", "ODPS",
]
SECRET_PATTERNS = [
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"https://[^\s]+(?:token|secret|webhook)[^\s]*", re.I),
    re.compile(r"(?:password|access[_-]?token|api[_-]?key)\s*[:=]\s*['\"][^'\"]+", re.I),
]


def read_js(name: str, variable: str) -> object:
    text = (ROOT / name).read_text(encoding="utf-8")
    match = re.match(rf"window\.{re.escape(variable)}\s*=\s*(.*?);\s*$", text, re.S)
    assert match, f"Missing {variable} in {name}"
    return json.loads(match.group(1))


def main() -> int:
    subprocess.run([sys.executable, str(ROOT / "scripts/build.py")], check=True, capture_output=True)
    data = read_js("data.js", "WORKBENCH_DATA")
    ai_text = (ROOT / "ai-data.js").read_text(encoding="utf-8")
    ai = json.loads(re.search(r"window.AI_CONTENT = (.*?);\nwindow.AI_COMPETITIONS", ai_text, re.S).group(1))
    topics = json.loads(re.search(r"window.AI_COMPETITIONS = (.*?);\s*$", ai_text, re.S).group(1))

    assert data["weekly"]["confirmations"]
    assert len(data["projects"]) == 4
    assert len(topics) == 9
    assert len(ai["dataAgent"]["evaluation"]) == 6
    doc_ids = [doc["id"] for doc in data["documents"]]
    assert len(doc_ids) == len(set(doc_ids)), "Document IDs must be unique"

    for path in ROOT.rglob("*"):
        if not path.is_file() or ".git" in path.parts or path.name == "check.py":
            continue
        if path.suffix not in {".html", ".css", ".js", ".py", ".md", ".json", ".yml", ".txt"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        found = [term for term in PRIVATE_TERMS if re.search(re.escape(term), text, re.I)]
        assert not found, f"Private markers in {path.relative_to(ROOT)}: {found}"
        for pattern in SECRET_PATTERNS:
            assert not pattern.search(text), f"Potential secret in {path.relative_to(ROOT)}"

    for filename in ("app.js", "ai.js"):
        result = subprocess.run(["node", "--check", str(ROOT / filename)], capture_output=True, text=True)
        assert result.returncode == 0, result.stderr

    print("PUBLIC_WORKBENCH_CHECK_PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
