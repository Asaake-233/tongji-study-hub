#!/usr/bin/env python3
"""Scan ~/Documents/00 收件箱 Inbox/ and propose 归类 moves (Dry-Run by default).

Never moves or deletes files unless --apply is explicitly passed.
Always skips _private/ and files containing [LOCAL].
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import pathlib
import shutil
import sys
from typing import Any

DOCS_ROOT = pathlib.Path(os.environ.get("STUDY_HUB_DOCS_ROOT", str(pathlib.Path.home() / "Documents"))).resolve()
INBOX_DIR = DOCS_ROOT / "00 收件箱 Inbox"

KEYWORD_RULES: list[tuple[list[str], str, str]] = [
    (["math", "高数", "高等数学", "线代", "线性代数", "微积分", "矩阵"], "10 课程 Courses/数学基础", "命中数学课程关键词"),
    (["physics", "物理", "力学", "热学", "实验报告", "大物实验"], "10 课程 Courses/大学物理", "命中物理课程关键词"),
    (["python", "py", "机器学习", "数据分析", "ml", "程序设计"], "10 课程 Courses/编程与数据分析", "命中编程与数据分析关键词"),
    (["english", "cet", "四级", "六级", "英语"], "10 课程 Courses/大学英语", "命中大学英语关键词"),
    (["排期", "课表", "考试规划", "复习"], "10 课程 Courses/学期课程与考试规划", "命中课程/考试规划关键词"),
    (["数模", "mcm", "icm", "美赛", "建模", "竞赛"], "30 竞赛 Competitions/学科竞赛示例", "命中竞赛/建模关键词"),
    (["科研", "paper", "arxiv", "文献"], "40 科研 Research", "命中科研/文献关键词"),
    (["奖学金", "评优", "综测", "团", "党", "通知", "班会", "学工"], "50 校园与个人 Campus/校园与奖学金事务", "命中校园事务关键词"),
]

WORKSPACE_EXTS = {".py", ".ipynb", ".tex", ".csv", ".xlsx", ".xls", ".m", ".c", ".cpp", ".json"}
DELIVERABLE_HINTS = ("终稿", "final", "提交", "报告", "论文", "答辩", "ppt")
LAYERED_ROOTS = {"10 课程 Courses", "30 竞赛 Competitions", "40 科研 Research", "50 校园与个人 Campus"}


def _is_private(path: pathlib.Path) -> bool:
    if "[LOCAL]" in path.name or "[local]" in path.name.lower():
        return True
    return "_private" in path.parts


def _choose_layer(name: str, ext: str, unit_rel: str) -> str:
    top = unit_rel.split("/", 1)[0]
    if top not in LAYERED_ROOTS:
        return ""
    lower = name.lower()
    if any(k in lower for k in DELIVERABLE_HINTS):
        return "03 成品 Deliverables"
    if ext in WORKSPACE_EXTS:
        return "02 工作区 Workspace"
    return "01 资料 Sources"


def scan_inbox() -> list[dict[str, Any]]:
    if not INBOX_DIR.is_dir():
        return []
    proposals: list[dict[str, Any]] = []
    for child in sorted(INBOX_DIR.iterdir(), key=lambda p: p.name.lower()):
        if child.name.startswith(".") or child.name in ("README.md", "_private"):
            continue
        if _is_private(child):
            continue
        lower = child.name.lower()
        ext = child.suffix.lower() if child.is_file() else ""
        matched_unit = ""
        reason = "未匹配到明确关键词，建议人工指定目标目录"
        for kws, unit_rel, r in KEYWORD_RULES:
            if any(k in lower for k in kws):
                if (DOCS_ROOT / unit_rel).is_dir():
                    matched_unit = unit_rel
                    reason = r
                    break
        if matched_unit:
            layer = _choose_layer(child.name, ext, matched_unit)
            dst_rel = f"{matched_unit}/{layer}" if layer else matched_unit
        else:
            dst_rel = ""
        size_mb = round(child.stat().st_size / (1024 * 1024), 2) if child.is_file() else 0.0
        proposals.append({
            "name": child.name,
            "isDir": child.is_dir(),
            "srcRel": str(child.relative_to(DOCS_ROOT)),
            "dstDirRel": dst_rel,
            "reason": reason,
            "mb": size_mb,
        })
    return proposals


def apply_moves(moves: list[dict[str, str]]) -> list[dict[str, Any]]:
    results = []
    for m in moves:
        src = (DOCS_ROOT / m["srcRel"]).resolve()
        dst_dir = (DOCS_ROOT / m["dstDirRel"]).resolve()
        if not str(src).startswith(str(INBOX_DIR) + os.sep):
            results.append({"ok": False, "srcRel": m["srcRel"], "error": "仅允许移动 00 收件箱 Inbox 内文件"})
            continue
        if not str(dst_dir).startswith(str(DOCS_ROOT) + os.sep):
            results.append({"ok": False, "srcRel": m["srcRel"], "error": "目标目录超出 Documents 范围"})
            continue
        if not src.exists():
            results.append({"ok": False, "srcRel": m["srcRel"], "error": "源文件不存在"})
            continue
        dst_dir.mkdir(parents=True, exist_ok=True)
        dst = dst_dir / src.name
        if dst.exists():
            stamp = dt.datetime.now().strftime("%Y%m%d_%H%M%S")
            dst = dst_dir / f"{src.stem}_{stamp}{src.suffix}"
        shutil.move(str(src), str(dst))
        results.append({
            "ok": True,
            "srcRel": m["srcRel"],
            "dstRel": str(dst.relative_to(DOCS_ROOT)),
        })
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="扫描 00 收件箱 Inbox 并生成拟移动清单（默认只读 Dry-Run）")
    parser.add_argument("--json", action="store_true", help="输出 JSON 格式")
    parser.add_argument("--apply", action="store_true", help="执行所有已匹配项的移动（仅在用户确认后使用）")
    args = parser.parse_args()

    proposals = scan_inbox()
    if args.apply:
        valid = [p for p in proposals if p["dstDirRel"]]
        res = apply_moves([{"srcRel": p["srcRel"], "dstDirRel": p["dstDirRel"]} for p in valid])
        if args.json:
            print(json.dumps({"applied": res}, ensure_ascii=False, indent=2))
        else:
            for r in res:
                if r["ok"]:
                    print(f"[已移动] {r['srcRel']} -> {r['dstRel']}")
                else:
                    print(f"[跳过] {r['srcRel']}: {r['error']}")
        return 0

    if args.json:
        print(json.dumps({"count": len(proposals), "proposals": proposals}, ensure_ascii=False, indent=2))
        return 0

    if not proposals:
        print("00 收件箱 Inbox/ 当前为空，无需整理。")
        return 0

    print(f"共扫描到 {len(proposals)} 个待整理项（Dry-Run 预览，未移动任何文件）：\n")
    print("| 原文件 | 建议目标目录 | 理由 |")
    print("|---|---|---|")
    for p in proposals:
        dst = p["dstDirRel"] or "（需人工指定）"
        print(f"| `{p['name']}` | `{dst}` | {p['reason']} |")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
