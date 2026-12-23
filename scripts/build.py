#!/usr/bin/env python3
"""Build the standalone workbench demo data. Python standard library only."""
from __future__ import annotations

import argparse
import html
import json
import re
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"


def plain(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return re.sub(r"\s+", " ", re.sub(r"[`*_>#|]", "", text)).strip()


def inline_md(text: str) -> str:
    text = html.escape(text.strip(), quote=False)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    return re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" target="_blank" rel="noreferrer">\1</a>', text)


def markdown_to_html(text: str) -> str:
    """Render headings, paragraphs, lists, quotes, tables and fenced code."""
    lines = text.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    paragraph: list[str] = []
    list_tag: str | None = None
    in_code = False
    code_lines: list[str] = []
    i = 0

    def flush() -> None:
        nonlocal list_tag
        if paragraph:
            out.append("<p>" + inline_md(" ".join(paragraph)) + "</p>")
            paragraph.clear()
        if list_tag:
            out.append(f"</{list_tag}>"); list_tag = None

    while i < len(lines):
        line = lines[i]; stripped = line.strip()
        if stripped.startswith("```"):
            flush()
            if in_code:
                out.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
                code_lines.clear(); in_code = False
            else:
                in_code = True
            i += 1; continue
        if in_code:
            code_lines.append(line); i += 1; continue
        if not stripped:
            flush(); i += 1; continue
        if re.fullmatch(r"[-–—_\s]{3,}", stripped):
            flush(); out.append("<hr>"); i += 1; continue
        heading = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if heading:
            flush(); level = len(heading.group(1))
            out.append(f"<h{level}>{inline_md(heading.group(2))}</h{level}>")
            i += 1; continue
        if stripped.startswith(">"):
            flush(); quotes = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quotes.append(lines[i].strip()[1:].strip()); i += 1
            out.append("<blockquote><p>" + inline_md(" ".join(filter(None, quotes))) + "</p></blockquote>")
            continue
        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\s*\|?\s*:?-+", lines[i + 1]):
            flush(); headers = [c.strip() for c in stripped.strip("|").split("|")]; i += 2
            rows = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")]); i += 1
            table = ["<table><thead><tr>"] + [f"<th>{inline_md(c)}</th>" for c in headers] + ["</tr></thead><tbody>"]
            for row in rows:
                table.append("<tr>" + "".join(f"<td>{inline_md(c)}</td>" for c in row) + "</tr>")
            out.append("".join(table) + "</tbody></table>"); continue
        item = re.match(r"^[-*]\s+(?:\[[ xX]\]\s+)?(.+)$", stripped)
        ordered = re.match(r"^\d+[.)]\s+(.+)$", stripped)
        if item or ordered:
            if not paragraph: flush()
            tag = "ol" if ordered else "ul"
            if list_tag != tag:
                flush(); out.append(f"<{tag}>"); list_tag = tag
            out.append("<li>" + inline_md((item or ordered).group(1)) + "</li>"); i += 1; continue
        paragraph.append(stripped); i += 1
    flush()
    if in_code:
        out.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
    return "\n".join(out)


def document(path: str, kind: str, description: str) -> dict:
    text = (ROOT / path).read_text(encoding="utf-8")
    title_match = re.search(r"^#\s+(.+)$", text, re.M)
    return {
        "id": path.replace("/", "__").replace(".", "-"),
        "path": path,
        "kind": kind,
        "title": title_match.group(1).strip() if title_match else Path(path).stem,
        "description": description,
        "date": "演示",
        "text": text,
        "plain": plain(text)[:24000],
        "html": markdown_to_html(text),
    }


def build() -> None:
    notes = json.loads((CONTENT / "notes.json").read_text(encoding="utf-8"))
    ai = json.loads((CONTENT / "ai.json").read_text(encoding="utf-8"))
    topics = json.loads((CONTENT / "topics.json").read_text(encoding="utf-8"))
    demo = document("content/demo.md", "演示文档", "用于展示文档阅读、搜索、项目证据和复盘结构的中性内容")
    weekly = notes["weekly"]
    external_doc_id = demo["id"]
    cards = [dict(card, docId=external_doc_id, headingIndex=0) for card in notes["externalCards"]]
    data = {
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "root": "本地演示内容",
        "weekly": weekly,
        "projects": notes["projects"],
        "insights": {
            "cards": cards,
            "externalDocs": [{"id": demo["id"], "title": "外部洞察阅读说明", "date": "演示", "path": demo["path"]}],
            "topicDocs": [],
        },
        "rhythms": {
            "weekly": {"label": "本周", "title": "项目推进审核 · 示例周", "description": "只关注近期进展、阻塞和下一步，不制造宏观选题。", "docId": demo["id"], "points": [a["text"] for a in weekly["actions"]]},
            "monthly": {"label": "本月", "title": "月末形成认知复盘", "description": "记录新证据、旧判断修正和下一研究命题。", "docId": demo["id"], "points": ["本月新增了什么认知", "哪些旧判断需要修正", "哪些问题值得继续验证"]},
            "quarterly": {"label": "本季", "title": "季末重构工作主线", "description": "把多个事项放进统一的认知与业务框架。", "docId": demo["id"], "points": ["认知如何演进", "哪些框架需要合并或放弃", "下一季度如何承接"]},
        },
        "routines": notes["routines"],
        "library": [demo],
        "documents": [demo],
    }
    (ROOT / "data.js").write_text("window.WORKBENCH_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    (ROOT / "ai-data.js").write_text(
        "window.AI_CONTENT = " + json.dumps(ai, ensure_ascii=False, separators=(",", ":")) + ";\n"
        + "window.AI_COMPETITIONS = " + json.dumps(topics, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"Built demo data: {len(data['projects'])} projects, {len(topics)} AI+ topics")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.parse_args()
    build()


if __name__ == "__main__":
    main()
