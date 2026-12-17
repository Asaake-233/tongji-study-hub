#!/usr/bin/env python3
"""study-hub MCP Server + MCP App host (v2 · Campus & Daily Study Edition).

Exposes the unified 5-tab daily study dashboard (`今日 | 校园 | 文件 | 工作流 | 维护`):
- Tongji 48+ customizable campus & academic bookmarks
- Live read-only Tongji queries (Canvas, 1系统, Library, Seats, Campus Card) via persistent local Chrome profile
- Incremental Canvas course & assignment sync into ~/Documents/10 课程 Courses/
- Documents 4-layer file manager, 00 收件箱 Inbox triage, Git snapshots, and WF-01~04 + NotebookLM / AI Studio bridge.

Zero third-party Python dependencies; speaks newline-delimited JSON-RPC 2.0 over stdio.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import traceback
import uuid
from typing import Any

PLUGIN_ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PLUGIN_ROOT / "bin"))

import tongji_campus as tj  # noqa: E402

APP_URI = "ui://study-hub/app.html"
PROTOCOL = "2025-06-18"

DOCS_ROOT = pathlib.Path(os.environ.get("STUDY_HUB_DOCS_ROOT", str(pathlib.Path.home() / "Documents"))).resolve()
PLUGIN_ROOT = pathlib.Path(__file__).resolve().parent.parent


def _resolve_workflows_dir() -> pathlib.Path:
    """AI Studio 模板与收件箱/快照脚本的位置。优先级：环境变量 > Documents 下自建目录 > 插件内置 workflows/。"""
    env = os.environ.get("STUDY_HUB_WORKFLOWS_DIR")
    if env:
        return pathlib.Path(env).expanduser().resolve()
    custom = DOCS_ROOT / "70 AI配置 Config" / "workflows"
    if custom.is_dir():
        return custom
    return PLUGIN_ROOT / "workflows"


def _open_path(target: str) -> None:
    """跨平台打开文件、目录或网址。"""
    if sys.platform == "darwin":
        subprocess.Popen(["open", target])
    elif sys.platform == "win32":
        os.startfile(target)  # type: ignore[attr-defined]
    else:
        subprocess.Popen(["xdg-open", target])


WORKFLOWS_DIR = _resolve_workflows_dir()
PROMPTS_DIR = WORKFLOWS_DIR / "ai_studio_prompts"
SCRIPTS_DIR = WORKFLOWS_DIR / "scripts"
INBOX_SCRIPT = SCRIPTS_DIR / "triage_inbox.py"
GIT_SCRIPT = SCRIPTS_DIR / "git_snapshot.py"

DIRECT_NB_EXTS = {".pdf", ".txt", ".md", ".mp3", ".wav", ".m4a"}
OFFICE_NB_EXTS = {".docx", ".pptx"}
CACHE_DIR_NAMES = {"_build", "_work", "_构建", "__pycache__"}
THREE_LAYERS = ("01 资料 Sources", "02 工作区 Workspace", "03 成品 Deliverables", "_build")
SOURCE_LAYERS = ("01 资料 Sources", "03 成品 Deliverables")
WEB_URLS = {
    "notebooklm": "https://notebooklm.google.com/",
    "aistudio": "https://aistudio.google.com/",
}
VALID_TABS = ("today", "campus", "files", "workflows", "maintenance")
CUSTOM_PROMPTS_FILE = tj.DATA_DIR / "custom_prompts.json"

DEFAULT_NB_PROMPTS = [
    {
        "id": "nb-audio",
        "title": "音频概览自定义聚焦（Audio Overview）",
        "text": "请聚焦本笔记本中“最新复习讲义”和对应教材章节，用中文做 10 分钟考前串讲：1) 先串联核心概念因果关系，不照念定义；2) 重点对比最易混淆的 3 组概念/公式；3) 结合真题或作业，点出 2 个最高频计算陷阱。",
    },
    {
        "id": "nb-qa",
        "title": "跨源溯源问答（作业卡壳时）",
        "text": "我在做 [某知识点/某题型] 时卡住了。请仅依据本笔记本中的教材与讲义：1) 给出最核心的定理条件与适用边界（附出处与页码）；2) 对比教材原话与课堂讲义的强调重点；3) 给我 3 道由浅入深的自测小题（先不给答案）。",
    },
    {
        "id": "nb-consistency",
        "title": "论文与 PPT 一致性核查（答辩前）",
        "text": "请交叉比对本笔记本中的“研究报告/学术重写稿”与“PPT讲稿/选题报告”，列出所有不一致之处：1) 实验参数、测量数值、不确定度或公式符号前后不统一的地方；2) PPT 出现但论文未充分论证的结论；3) 提出 5 个评委最可能追问的细节问题。",
    },
    {
        "id": "nb-exam",
        "title": "考前 48 小时速刷清单",
        "text": "请综合本笔记本中的全部复习讲义、错题本与真题，生成一份“考前 48 小时速刷清单”，按【必背公式/结论】【高频大题套路】【易错概念辨析】三栏整理，每条不超过 2 行并标注来源文件名。",
    },
]

DEFAULT_WF_BINDINGS = {
    "wf-01": {"promptKeys": ["01_"], "nbIds": ["nb-audio", "nb-qa", "nb-exam"]},
    "wf-02": {"promptKeys": ["02_", "03_", "04_"], "nbIds": ["nb-consistency", "nb-qa"]},
    "wf-03": {"promptKeys": ["05_", "06_"], "nbIds": ["nb-consistency", "nb-audio"]},
    "wf-04": {"promptKeys": [], "nbIds": ["nb-qa"]},
}


def _safe_resolve(rel_path: str) -> pathlib.Path:
    p = (DOCS_ROOT / rel_path).resolve()
    if p != DOCS_ROOT and not str(p).startswith(str(DOCS_ROOT) + os.sep):
        raise ValueError(f"Path outside Documents: {rel_path}")
    return p


def _count_files_and_mtime(path: pathlib.Path, skip_cache: bool = False) -> tuple[int, float, float]:
    if not path.is_dir():
        return 0, 0.0, 0.0
    cnt, total, latest_mtime = 0, 0, 0.0
    for r, ds, fs in os.walk(path):
        if skip_cache:
            ds[:] = [d for d in ds if not d.startswith(".") and d not in CACHE_DIR_NAMES]
        else:
            ds[:] = [d for d in ds if not d.startswith(".")]
        for f in fs:
            if f in (".DS_Store", ".localized") or f.startswith("~$"):
                continue
            cnt += 1
            fp = os.path.join(r, f)
            try:
                st = os.stat(fp)
                total += st.st_size
                if st.st_mtime > latest_mtime:
                    latest_mtime = st.st_mtime
            except OSError:
                pass
    return cnt, round(total / (1024 * 1024), 2), latest_mtime


def _count_files(path: pathlib.Path, skip_cache: bool = False) -> tuple[int, float]:
    cnt, mb, _ = _count_files_and_mtime(path, skip_cache=skip_cache)
    return cnt, mb


def _scan_notebooklm(unit_path: pathlib.Path) -> dict[str, Any]:
    direct, office, skipped_private = [], [], 0
    has_layered = any((unit_path / l).is_dir() for l in THREE_LAYERS)
    scan_roots = [unit_path / sub for sub in SOURCE_LAYERS if (unit_path / sub).is_dir()] if has_layered else [unit_path]
    for sp in scan_roots:
        for r, ds, fs in os.walk(sp, followlinks=True):
            kept_ds = []
            for d in sorted(ds):
                if d == "_private":
                    skipped_private += 1
                    continue
                if not d.startswith(".") and d not in CACHE_DIR_NAMES:
                    kept_ds.append(d)
            ds[:] = kept_ds
            for f in sorted(fs):
                if f.startswith(".") or f.startswith("~$"):
                    continue
                if "[local]" in f.lower():
                    skipped_private += 1
                    continue
                fp = pathlib.Path(r) / f
                if not fp.is_file():
                    continue
                ext = fp.suffix.lower()
                mb = round(fp.stat().st_size / (1024 * 1024), 2)
                rel = str(fp.relative_to(unit_path))
                if ext in DIRECT_NB_EXTS:
                    direct.append({"rel": rel, "name": f, "mb": mb, "path": str(fp)})
                elif ext in OFFICE_NB_EXTS:
                    office.append({"rel": rel, "name": f, "mb": mb, "path": str(fp)})
    total_mb = round(sum(x["mb"] for x in direct) + sum(x["mb"] for x in office), 1)
    return {
        "directCount": len(direct),
        "officeCount": len(office),
        "skippedPrivate": skipped_private,
        "totalMb": total_mb,
        "overLimit": (len(direct) + len(office)) > 50,
        "direct": direct[:40],
        "office": office[:20],
    }


def _build_unit_entry(rel: str, name: str, gdir: str, glabel: str, gtype: str, up: pathlib.Path) -> dict[str, Any]:
    has_layers = any((up / l).is_dir() for l in THREE_LAYERS)
    layers = {}
    if has_layers:
        for l in THREE_LAYERS:
            if (up / l).is_dir():
                c, mb = _count_files(up / l, skip_cache=(l != "_build"))
                layers[l] = {"count": c, "mb": mb}
    total_c, total_mb, latest_mtime = _count_files_and_mtime(up, skip_cache=True)
    if latest_mtime <= 0:
        try:
            latest_mtime = up.stat().st_mtime
        except OSError:
            latest_mtime = 0.0
    mtime_disp = ""
    if latest_mtime > 0:
        mtime_disp = dt.datetime.fromtimestamp(latest_mtime).strftime("%m-%d %H:%M")

    nb = _scan_notebooklm(up)
    handoff_path = up / "02 工作区 Workspace" / "HANDOFF.md"
    if not handoff_path.is_file():
        handoff_path = up / "HANDOFF.md"
    return {
        "id": rel,
        "name": name,
        "group": gdir,
        "groupLabel": glabel,
        "kind": gtype,
        "absPath": str(up),
        "hasFourLayers": has_layers,
        "layers": layers,
        "totalFiles": total_c,
        "totalMb": total_mb,
        "lastModifiedTs": latest_mtime,
        "lastModified": mtime_disp,
        "nbDirect": nb["directCount"],
        "nbOffice": nb["officeCount"],
        "nbOverLimit": nb["overLimit"],
        "hasHandoff": handoff_path.is_file(),
    }


def _scan_units() -> list[dict[str, Any]]:
    groups = [
        ("10 课程 Courses", "课程", "course"),
        ("20 书库与自学 Library", "书库与自学", "library"),
        ("30 竞赛 Competitions", "竞赛", "project"),
        ("40 科研 Research", "科研", "research"),
        ("50 校园与个人 Campus", "校园与个人", "campus"),
    ]
    out: list[dict[str, Any]] = []
    for gdir, glabel, gtype in groups:
        gp = DOCS_ROOT / gdir
        if not gp.is_dir():
            continue
        if gdir == "40 科研 Research":
            sub_units = [
                p for p in sorted(gp.iterdir(), key=lambda x: x.name.lower())
                if p.is_dir() and not p.name.startswith(".") and p.name not in THREE_LAYERS and p.name != "_private"
            ]
            if sub_units:
                for up in sub_units:
                    out.append(_build_unit_entry(f"{gdir}/{up.name}", up.name, gdir, glabel, gtype, up))
            else:
                out.append(_build_unit_entry(gdir, "科研课题根目录", gdir, glabel, gtype, gp))
            continue
        for name in sorted(os.listdir(gp)):
            if name.startswith("."):
                continue
            up = gp / name
            if not up.is_dir():
                continue
            out.append(_build_unit_entry(f"{gdir}/{name}", name, gdir, glabel, gtype, up))
    return out


def _get_unit_detail(rel_path: str) -> dict[str, Any]:
    up = _safe_resolve(rel_path)
    if not up.is_dir():
        raise FileNotFoundError(f"Directory not found: {rel_path}")

    has_layers = any((up / l).is_dir() for l in THREE_LAYERS)
    layer_files: dict[str, list[dict[str, Any]]] = {}
    if has_layers:
        for l in THREE_LAYERS:
            lp = up / l
            if not lp.is_dir():
                continue
            items = []
            for child in sorted(lp.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower())):
                if child.name.startswith(".") or child.name.startswith("~$"):
                    continue
                if child.is_dir():
                    c, mb = _count_files(child)
                    items.append({"name": child.name + "/", "isDir": True, "count": c, "mb": mb, "rel": str(child.relative_to(DOCS_ROOT))})
                else:
                    mb = round(child.stat().st_size / (1024 * 1024), 2)
                    items.append({"name": child.name, "isDir": False, "mb": mb, "rel": str(child.relative_to(DOCS_ROOT))})
            layer_files[l] = items[:60]
    else:
        items = []
        for child in sorted(up.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower())):
            if child.name.startswith(".") or child.name.startswith("~$"):
                continue
            if child.is_dir():
                c, mb = _count_files(child)
                items.append({"name": child.name + "/", "isDir": True, "count": c, "mb": mb, "rel": str(child.relative_to(DOCS_ROOT))})
            else:
                mb = round(child.stat().st_size / (1024 * 1024), 2)
                items.append({"name": child.name, "isDir": False, "mb": mb, "rel": str(child.relative_to(DOCS_ROOT))})
        layer_files["root"] = items[:60]

    handoff_text = ""
    for cand in (up / "02 工作区 Workspace" / "HANDOFF.md", up / "HANDOFF.md"):
        if cand.is_file():
            handoff_text = cand.read_text(encoding="utf-8", errors="replace")[:4000]
            break

    pack_dir = up / "_build" / "_notebooklm_pack"
    nb = _scan_notebooklm(up)
    return {
        "id": rel_path,
        "name": up.name,
        "absPath": str(up),
        "hasFourLayers": has_layers,
        "layerFiles": layer_files,
        "handoff": handoff_text,
        "notebooklm": nb,
        "packExists": pack_dir.is_dir(),
        "packRel": str(pack_dir.relative_to(DOCS_ROOT)) if pack_dir.is_dir() else "",
    }


def _load_builtin_ai_studio_prompts() -> list[dict[str, Any]]:
    results = []
    if not PROMPTS_DIR.is_dir():
        return results
    for fp in sorted(PROMPTS_DIR.glob("*.md")):
        raw = fp.read_text(encoding="utf-8", errors="replace")
        title_m = re.search(r"^#\s+(.+)$", raw, re.M)
        title = title_m.group(1).strip() if title_m else fp.stem
        scope_m = re.search(r"\*\*适用[^*]*\*\*[：:]\s*(.+)", raw)
        scope = scope_m.group(1).strip() if scope_m else ""
        setting_m = re.search(r"\*\*推荐设置\*\*[：:]\s*(.+)", raw)
        setting = setting_m.group(1).strip() if setting_m else ""
        code_m = re.search(r"```text\s*\n(.*?)```", raw, re.S)
        prompt_text = code_m.group(1).strip() if code_m else raw
        results.append({
            "id": fp.stem,
            "title": title,
            "scope": scope,
            "setting": setting,
            "prompt": prompt_text,
            "relPath": fp.name,
            "isBuiltin": True,
            "isCustom": False,
        })
    return results


def _default_wf_configs(builtin_ai: list[dict[str, Any]]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for wf_id, spec in DEFAULT_WF_BINDINGS.items():
        keys = spec["promptKeys"]
        ai_ids = [
            p["id"] for p in builtin_ai
            if any(p["id"].startswith(k) or k in p["title"] for k in keys)
        ]
        out[wf_id] = {
            "aiIds": ai_ids,
            "nbIds": list(spec["nbIds"]),
            "quickItems": [],
        }
    return out


def _load_custom_prompts_doc(builtin_ai: list[dict[str, Any]]) -> dict[str, Any]:
    doc = tj._read_json(CUSTOM_PROMPTS_FILE, None)
    if isinstance(doc, dict) and isinstance(doc.get("nbPrompts"), list) and isinstance(doc.get("wfConfigs"), dict):
        doc.setdefault("aiOverrides", {})
        doc.setdefault("aiHidden", [])
        doc.setdefault("aiCustom", [])
        for wf_id, def_cfg in _default_wf_configs(builtin_ai).items():
            cfg = doc["wfConfigs"].setdefault(wf_id, def_cfg)
            cfg.setdefault("aiIds", [])
            cfg.setdefault("nbIds", [])
            cfg.setdefault("quickItems", [])
        return doc

    new_doc = {
        "version": 1,
        "aiOverrides": {},
        "aiHidden": [],
        "aiCustom": [],
        "nbPrompts": [dict(x) for x in DEFAULT_NB_PROMPTS],
        "wfConfigs": _default_wf_configs(builtin_ai),
    }
    tj._atomic_write_json(CUSTOM_PROMPTS_FILE, new_doc)
    return new_doc


def _build_prompts_payload() -> dict[str, Any]:
    builtin_ai = _load_builtin_ai_studio_prompts()
    doc = _load_custom_prompts_doc(builtin_ai)
    hidden = set(doc.get("aiHidden") or [])
    overrides = doc.get("aiOverrides") or {}

    effective_ai: list[dict[str, Any]] = []
    for p in builtin_ai:
        pid = p["id"]
        if pid in hidden:
            continue
        ov = overrides.get(pid)
        if isinstance(ov, dict):
            effective_ai.append({
                **p,
                "title": str(ov.get("title") or p["title"]),
                "scope": str(ov.get("scope") if "scope" in ov else p["scope"]),
                "setting": str(ov.get("setting") if "setting" in ov else p["setting"]),
                "prompt": str(ov.get("prompt") or p["prompt"]),
            })
        else:
            effective_ai.append(p)

    for cp in doc.get("aiCustom") or []:
        if not isinstance(cp, dict) or not cp.get("id"):
            continue
        effective_ai.append({
            "id": str(cp["id"]),
            "title": str(cp.get("title") or "自定义模板"),
            "scope": str(cp.get("scope") or ""),
            "setting": str(cp.get("setting") or ""),
            "prompt": str(cp.get("prompt") or ""),
            "relPath": "",
            "isBuiltin": False,
            "isCustom": True,
        })

    effective_nb: list[dict[str, Any]] = []
    for np in doc.get("nbPrompts") or []:
        if not isinstance(np, dict) or not np.get("id"):
            continue
        effective_nb.append({
            "id": str(np["id"]),
            "title": str(np.get("title") or "提问模板"),
            "text": str(np.get("text") or ""),
        })

    ai_id_set = {p["id"] for p in effective_ai}
    nb_id_set = {n["id"] for n in effective_nb}
    wf_configs: dict[str, Any] = {}
    for wf_id, cfg in (doc.get("wfConfigs") or {}).items():
        if not isinstance(cfg, dict):
            continue
        wf_configs[wf_id] = {
            "aiIds": [x for x in (cfg.get("aiIds") or []) if x in ai_id_set],
            "nbIds": [x for x in (cfg.get("nbIds") or []) if x in nb_id_set],
            "quickItems": list(cfg.get("quickItems") or []),
        }

    return {
        "prompts": effective_ai,
        "nbPrompts": effective_nb,
        "wfConfigs": wf_configs,
    }


def _scan_caches() -> dict[str, Any]:
    items = []
    for gdir in ("10 课程 Courses", "30 竞赛 Competitions", "40 科研 Research", "50 校园与个人 Campus"):
        gp = DOCS_ROOT / gdir
        if not gp.is_dir():
            continue
        for r, ds, fs in os.walk(gp):
            matched = [d for d in ds if d in CACHE_DIR_NAMES]
            for d in matched:
                dp = pathlib.Path(r) / d
                cnt, mb = _count_files(dp)
                if cnt > 0:
                    items.append({
                        "rel": str(dp.relative_to(DOCS_ROOT)),
                        "count": cnt,
                        "mb": mb,
                    })
                ds.remove(d)
    items.sort(key=lambda x: -x["mb"])
    return {
        "items": items,
        "totalFiles": sum(x["count"] for x in items),
        "totalMb": round(sum(x["mb"] for x in items), 2),
    }


def _scan_inbox_preview() -> dict[str, Any]:
    if not INBOX_SCRIPT.is_file():
        return {"count": 0, "proposals": []}
    try:
        p = subprocess.run([sys.executable, str(INBOX_SCRIPT), "--json"], capture_output=True, text=True, timeout=15)
        if p.returncode == 0 and p.stdout.strip():
            return json.loads(p.stdout)
    except Exception:
        pass
    return {"count": 0, "proposals": []}


def _normalize_tab(raw_tab: str | None) -> tuple[str, str]:
    t = (raw_tab or "today").strip().lower()
    if t == "prompts":
        return "workflows", "prompts"
    if t in VALID_TABS:
        return t, "overview"
    return "today", "overview"


def _build_dashboard(initial_tab: str = "today", selected_unit: str = "", workflow_subtab: str = "overview") -> dict[str, Any]:
    units = _scan_units()
    if not selected_unit and units:
        selected_unit = units[0]["id"]
    detail = None
    if selected_unit:
        try:
            detail = _get_unit_detail(selected_unit)
        except Exception:
            detail = None

    recent_units = sorted(
        [u for u in units if u.get("kind") != "library"],
        key=lambda u: -(u.get("lastModifiedTs") or 0.0),
    )[:6]

    prompts_payload = _build_prompts_payload()

    return {
        "tab": initial_tab,
        "workflowSubtab": workflow_subtab,
        "selectedUnit": selected_unit,
        "units": units,
        "recentUnits": recent_units,
        "detail": detail,
        "prompts": prompts_payload["prompts"],
        "nbPrompts": prompts_payload["nbPrompts"],
        "wfConfigs": prompts_payload["wfConfigs"],
        "caches": _scan_caches(),
        "inbox": _scan_inbox_preview(),
        "campus": tj.load_campus_state(units),
        "uiPrefs": tj.load_ui_prefs(),
        "docsRoot": str(DOCS_ROOT),
    }


# ---------- Tool Handlers ----------

def _tool_open_study_hub(args: dict[str, Any]) -> dict[str, Any]:
    tab, wf_sub = _normalize_tab(args.get("tab"))
    unit_path = (args.get("unitPath") or "").strip()
    if unit_path and not args.get("tab"):
        tab = "files"
    data = _build_dashboard(initial_tab=tab, selected_unit=unit_path, workflow_subtab=wf_sub)
    return {
        "content": [
            {
                "type": "text",
                "text": f"已打开学习工作台（当前页签：{tab}，管理 {len(data['units'])} 个学习单元，共 {data['campus']['links']['totalCount']} 个校园与学习网址）。",
            }
        ],
        "structuredContent": data,
    }


def _tool_query_tongji_campus(args: dict[str, Any]) -> dict[str, Any]:
    action = (args.get("action") or "status").strip()
    if action == "status":
        res = tj.run_engine(["auth", "status"], timeout=20)
    elif action == "timetable":
        cmd = ["education", "timetable"]
        if args.get("week"):
            cmd.extend(["--week", str(args["week"])])
        if args.get("weekday"):
            cmd.extend(["--weekday", str(args["weekday"])])
        res = tj.run_engine(cmd, timeout=25)
    elif action == "notices":
        res = tj.run_engine(["education", "notices", "--limit", str(args.get("limit") or 15)], timeout=25)
    elif action == "canvas_courses":
        res = tj.run_engine(["canvas", "courses"], timeout=25)
    elif action == "canvas_upcoming":
        res = tj.run_engine(["canvas", "upcoming", "--days", str(args.get("days") or 14)], timeout=35)
    elif action == "library_search":
        q = (args.get("query") or "").strip()
        if not q:
            return {"isError": True, "content": [{"type": "text", "text": "馆藏检索需要提供 query 参数。"}]}
        res = tj.search_library(q, field=str(args.get("field") or "keyword"), limit=int(args.get("limit") or 10))
    elif action == "library_loans":
        res = tj.run_engine(["library", "loans"], timeout=25)
    elif action == "seats":
        res = tj.query_seats(
            campus=str(args.get("campus") or "嘉定"),
            floor=str(args.get("floor") or ""),
            category=str(args.get("category") or "normal"),
        )
    elif action == "card_balance":
        res = tj.query_card(include_transactions=bool(args.get("includeTransactions", False)))
    else:
        return {"isError": True, "content": [{"type": "text", "text": f"不支持的查询动作：{action}"}]}

    if not res.get("ok"):
        err = res.get("error") or {}
        msg = f"[{err.get('code', 'ERROR')}] {err.get('message', '查询失败')}"
        if err.get("hint"):
            msg += f"（提示：{err['hint']}）"
        return {"isError": True, "content": [{"type": "text", "text": msg}]}
    return {
        "content": [{"type": "text", "text": json.dumps(res.get("data"), ensure_ascii=False, indent=2)}],
        "structuredContent": {"result": res.get("data")},
    }


def _tool_app_refresh(args: dict[str, Any]) -> dict[str, Any]:
    unit_path = (args.get("unitPath") or "").strip()
    tab, wf_sub = _normalize_tab(args.get("tab"))
    data = _build_dashboard(initial_tab=tab, selected_unit=unit_path, workflow_subtab=wf_sub)
    return {"content": [{"type": "text", "text": "refreshed"}], "structuredContent": data}


def _tool_app_get_unit_detail(args: dict[str, Any]) -> dict[str, Any]:
    rel = (args.get("unitPath") or "").strip()
    detail = _get_unit_detail(rel)
    return {"content": [{"type": "text", "text": detail["name"]}], "structuredContent": {"detail": detail}}


def _tool_app_pack_notebooklm(args: dict[str, Any]) -> dict[str, Any]:
    rel = (args.get("unitPath") or "").strip()
    include_office = bool(args.get("includeOffice", False))
    up = _safe_resolve(rel)
    nb = _scan_notebooklm(up)
    pack_dir = up / "_build" / "_notebooklm_pack"
    if pack_dir.exists():
        shutil.rmtree(pack_dir)
    pack_dir.mkdir(parents=True, exist_ok=True)

    targets = list(nb["direct"]) + (list(nb["office"]) if include_office else [])
    used: set[str] = set()
    for item in targets:
        src = pathlib.Path(item["path"])
        base = src.name
        if base in used:
            base = f"{src.parent.name}__{base}"
        used.add(base)
        real_src = pathlib.Path(os.path.realpath(item["path"]))
        dst = pack_dir / base
        try:
            os.link(real_src, dst)
        except OSError:
            shutil.copy2(real_src, dst)

    detail = _get_unit_detail(rel)
    msg = f"已为 {up.name} 生成 NotebookLM 投喂包：{len(targets)} 个文件（位于 _build/_notebooklm_pack）"
    if not include_office and nb["officeCount"] > 0:
        msg += f"；另有 {nb['officeCount']} 个 .docx/.pptx 建议转 PDF 后上传"
    return {
        "content": [{"type": "text", "text": msg}],
        "structuredContent": {
            "message": msg,
            "count": len(targets),
            "packRel": str(pack_dir.relative_to(DOCS_ROOT)),
            "detail": detail,
        },
    }


def _tool_app_create_unit(args: dict[str, Any]) -> dict[str, Any]:
    kind = args.get("kind") or "course"
    name = (args.get("name") or "").strip()
    if not name or "/" in name or "\\" in name or name in (".", ".."):
        return {"isError": True, "content": [{"type": "text", "text": "名称不合法，请不要包含斜杠。"}]}
    parent_map = {
        "course": DOCS_ROOT / "10 课程 Courses",
        "project": DOCS_ROOT / "30 竞赛 Competitions",
        "research": DOCS_ROOT / "40 科研 Research",
        "campus": DOCS_ROOT / "50 校园与个人 Campus",
    }
    if kind not in parent_map:
        return {"isError": True, "content": [{"type": "text", "text": f"未知类型: {kind}"}]}
    target = parent_map[kind] / name
    if target.exists():
        return {"isError": True, "content": [{"type": "text", "text": f"目录已存在：{name}"}]}
    for sub in ("01 资料 Sources", "02 工作区 Workspace", "03 成品 Deliverables"):
        (target / sub).mkdir(parents=True, exist_ok=True)
    today = dt.date.today().isoformat()
    (target / "README.md").write_text(
        f"# {name}\n\n- 创建日期：{today}\n- 结构：`01 资料 Sources` / `02 工作区 Workspace` / `03 成品 Deliverables`（三层常驻，`_build` 按需创建）\n",
        encoding="utf-8",
    )
    rel = str(target.relative_to(DOCS_ROOT))
    data = _build_dashboard(initial_tab="files", selected_unit=rel)
    data["message"] = f"已创建 {rel}（含三层常驻目录，_build 按需创建）"
    return {"content": [{"type": "text", "text": data["message"]}], "structuredContent": data}


def _tool_app_open_in_finder(args: dict[str, Any]) -> dict[str, Any]:
    rel = (args.get("relPath") or "").strip()
    p = _safe_resolve(rel) if rel else DOCS_ROOT
    if not p.exists():
        return {"isError": True, "content": [{"type": "text", "text": f"路径不存在：{rel}"}]}
    _open_path(str(p))
    return {"content": [{"type": "text", "text": f"已在 Finder 打开 {rel or 'Documents'}"}], "structuredContent": {"ok": True}}


def _tool_app_clean_cache(args: dict[str, Any]) -> dict[str, Any]:
    rel = (args.get("cacheRel") or "").strip()
    p = _safe_resolve(rel)
    if p.name not in CACHE_DIR_NAMES or not p.is_dir():
        return {"isError": True, "content": [{"type": "text", "text": f"安全限制：不允许清理 {rel}"}]}
    cnt, mb = _count_files(p)
    for child in list(p.iterdir()):
        if child.is_dir():
            shutil.rmtree(child)
        else:
            child.unlink()
    caches = _scan_caches()
    msg = f"已清空 {rel}（释放 {cnt} 个文件 / {mb:.2f} MB）"
    return {"content": [{"type": "text", "text": msg}], "structuredContent": {"message": msg, "caches": caches}}


def _tool_app_triage_inbox(args: dict[str, Any]) -> dict[str, Any]:
    inbox = _scan_inbox_preview()
    return {
        "content": [{"type": "text", "text": f"扫描 00 收件箱 Inbox 完成：共 {inbox.get('count', 0)} 个待整理项（Dry-Run 未移动）。"}],
        "structuredContent": {"inbox": inbox},
    }


def _tool_app_apply_inbox_moves(args: dict[str, Any]) -> dict[str, Any]:
    moves = args.get("moves") or []
    if not isinstance(moves, list) or not moves:
        return {"isError": True, "content": [{"type": "text", "text": "未选中任何待移动文件。"}]}
    inbox_root = (DOCS_ROOT / "00 收件箱 Inbox").resolve()
    done, errors = [], []
    for m in moves:
        src_rel = (m.get("srcRel") or "").strip()
        dst_dir_rel = (m.get("dstDirRel") or "").strip()
        if not src_rel or not dst_dir_rel:
            continue
        src = _safe_resolve(src_rel)
        dst_dir = _safe_resolve(dst_dir_rel)
        if not str(src).startswith(str(inbox_root) + os.sep) or not src.exists():
            errors.append(f"{src_rel}: 非法或不存在")
            continue
        dst_dir.mkdir(parents=True, exist_ok=True)
        dst = dst_dir / src.name
        if dst.exists():
            stamp = dt.datetime.now().strftime("%Y%m%d_%H%M%S")
            dst = dst_dir / f"{src.stem}_{stamp}{src.suffix}"
        shutil.move(str(src), str(dst))
        done.append(f"{src.name} → {dst_dir_rel}")
    inbox = _scan_inbox_preview()
    msg = f"已按确认清单移动 {len(done)} 个文件" + (f"（跳过 {len(errors)} 个）" if errors else "")
    return {"content": [{"type": "text", "text": msg}], "structuredContent": {"message": msg, "done": done, "errors": errors, "inbox": inbox}}


def _tool_app_git_snapshot(args: dict[str, Any]) -> dict[str, Any]:
    rel = (args.get("unitPath") or "").strip()
    note = (args.get("message") or "").strip()
    if not rel or not GIT_SCRIPT.is_file():
        return {"isError": True, "content": [{"type": "text", "text": "缺少项目路径或快照脚本。"}]}
    p = subprocess.run([sys.executable, str(GIT_SCRIPT), rel, note, "--json"], capture_output=True, text=True, timeout=30)
    try:
        res = json.loads(p.stdout) if p.stdout.strip() else {"ok": False, "error": p.stderr.strip()}
    except Exception:
        res = {"ok": False, "error": p.stderr.strip() or p.stdout.strip()}
    if not res.get("ok"):
        return {"isError": True, "content": [{"type": "text", "text": res.get("error") or "快照失败"}]}
    return {"content": [{"type": "text", "text": res.get("message", "已存档")}], "structuredContent": res}


def _tool_app_open_web(args: dict[str, Any]) -> dict[str, Any]:
    url_arg = (args.get("url") or "").strip()
    target = (args.get("target") or "").strip().lower()
    url = url_arg if re.match(r"^https?://", url_arg, re.I) else WEB_URLS.get(target or "notebooklm")
    if not url:
        return {"isError": True, "content": [{"type": "text", "text": f"不支持的网页目标: {target or url_arg}"}]}
    _open_path(url)
    reveal_rel = (args.get("revealRel") or "").strip()
    if reveal_rel:
        rp = _safe_resolve(reveal_rel)
        if rp.exists():
            _open_path(str(rp))
    label = "NotebookLM" if target == "notebooklm" else ("Google AI Studio" if target == "aistudio" else url)
    msg = f"已在系统浏览器打开 {label}" + (" 并弹出投喂包文件夹，直接拖入即可" if reveal_rel else "")
    return {"content": [{"type": "text", "text": msg}], "structuredContent": {"ok": True, "message": msg}}


# ---------- Campus & Bookmark App-Only Handlers ----------

def _tool_app_bookmark_add(args: dict[str, Any]) -> dict[str, Any]:
    links = tj.add_bookmark(
        name=str(args.get("name") or ""),
        url=str(args.get("url") or ""),
        description=str(args.get("description") or ""),
        group=str(args.get("group") or ""),
        pin=bool(args.get("pin", True)),
    )
    return {
        "content": [{"type": "text", "text": "已添加书签"}],
        "structuredContent": {"links": links, "message": f"已添加「{args.get('name')}」"},
    }


def _tool_app_bookmark_update(args: dict[str, Any]) -> dict[str, Any]:
    pin_arg = args.get("pin")
    pin_val: bool | None = bool(pin_arg) if isinstance(pin_arg, bool) else None
    links = tj.update_bookmark(
        item_id=str(args.get("id") or ""),
        url=str(args.get("url") or ""),
        name=str(args.get("name") or ""),
        new_url=str(args.get("newUrl") or args.get("url") or ""),
        description=str(args.get("description") or ""),
        group=str(args.get("group") or ""),
        pin=pin_val,
    )
    return {
        "content": [{"type": "text", "text": "已更新网址"}],
        "structuredContent": {"links": links, "message": f"已更新「{args.get('name')}」"},
    }


def _tool_app_bookmark_category_manage(args: dict[str, Any]) -> dict[str, Any]:
    act = str(args.get("action") or "").strip()
    links = tj.manage_link_categories(
        action=act,
        title=str(args.get("title") or ""),
        new_title=str(args.get("newTitle") or ""),
        category_id=str(args.get("categoryId") or ""),
        target_group=str(args.get("targetGroup") or ""),
        direction=str(args.get("direction") or ""),
    )
    msg_map = {"add": "已新建分类", "rename": "已重命名分类", "delete": "已删除分类并迁移网址", "move": "已调整分类顺序"}
    msg = msg_map.get(act, "已更新分类")
    return {
        "content": [{"type": "text", "text": msg}],
        "structuredContent": {"links": links, "message": msg},
    }


def _tool_app_bookmark_remove(args: dict[str, Any]) -> dict[str, Any]:
    links = tj.remove_bookmark(
        url=str(args.get("url") or ""),
        item_id=str(args.get("id") or ""),
    )
    return {
        "content": [{"type": "text", "text": "已删除网址"}],
        "structuredContent": {"links": links, "message": "已删除该网址"},
    }


def _tool_app_bookmark_pin(args: dict[str, Any]) -> dict[str, Any]:
    links = tj.toggle_pin_bookmark(url=str(args.get("url") or ""))
    return {
        "content": [{"type": "text", "text": "已更新置顶状态"}],
        "structuredContent": {"links": links},
    }


def _tool_app_bookmark_reorder(args: dict[str, Any]) -> dict[str, Any]:
    scope = str(args.get("scope") or "").strip()
    ordered_urls = args.get("orderedUrls") or []
    group_title = str(args.get("groupTitle") or "").strip()
    if not isinstance(ordered_urls, list):
        ordered_urls = []
    links = tj.reorder_bookmarks(scope=scope, ordered_urls=[str(u) for u in ordered_urls], group_title=group_title)
    return {
        "content": [{"type": "text", "text": "已保存卡片顺序"}],
        "structuredContent": {"links": links},
    }


def _tool_app_campus_login(args: dict[str, Any]) -> dict[str, Any]:
    service = str(args.get("service") or "core").strip() or "core"
    timeout_sec = int(args.get("timeout") or 240)
    task = tj.start_campus_login_async(service=service, timeout_sec=timeout_sec)
    return {
        "content": [{"type": "text", "text": task.get("message") or "已拉起独立 Chrome 扫码窗口"}],
        "structuredContent": {"loginTask": task, "message": task.get("message") or "已拉起独立 Chrome 扫码窗口"},
    }


def _tool_app_campus_login_poll(args: dict[str, Any]) -> dict[str, Any]:
    task = tj.poll_campus_login_status()
    payload: dict[str, Any] = {"loginTask": task}
    if task.get("status") == "done":
        units = _scan_units()
        payload["campus"] = tj.load_campus_state(units)
    return {
        "content": [{"type": "text", "text": task.get("status") or "idle"}],
        "structuredContent": payload,
    }


def _tool_app_campus_login_cancel(args: dict[str, Any]) -> dict[str, Any]:
    task = tj.cancel_campus_login()
    return {
        "content": [{"type": "text", "text": "已取消扫码登录"}],
        "structuredContent": {"loginTask": task, "message": "已取消扫码登录并关闭临时窗口"},
    }


def _tool_app_campus_logout(args: dict[str, Any]) -> dict[str, Any]:
    tj.campus_logout()
    units = _scan_units()
    campus = tj.load_campus_state(units)
    return {
        "content": [{"type": "text", "text": "已清除本地校内登录态与独立浏览器 Profile"}],
        "structuredContent": {"campus": campus, "message": "已清除本地登录态与独立浏览器 Profile"},
    }


def _tool_app_campus_refresh(args: dict[str, Any]) -> dict[str, Any]:
    tj.refresh_fast_campus_data()
    units = _scan_units()
    campus = tj.load_campus_state(units)
    authed = bool((campus.get("auth") or {}).get("loggedIn"))
    errs = list((campus.get("errors") or {}).values())
    if authed and not errs:
        msg = "已静默刷新课表、Canvas 作业与借阅状态"
    elif authed and errs:
        msg = f"部分数据已刷新（提示：{errs[0]}）"
    elif errs and any("校园网" in e or "VPN" in e for e in errs):
        msg = errs[0]
    else:
        msg = "当前尚未登录或会话已过期，请先点击「扫码登录」"
    return {
        "content": [{"type": "text", "text": msg}],
        "structuredContent": {"campus": campus, "message": msg},
    }


def _tool_app_campus_seats(args: dict[str, Any]) -> dict[str, Any]:
    res = tj.query_seats(
        campus=str(args.get("campus") or "嘉定"),
        floor=str(args.get("floor") or ""),
        category=str(args.get("category") or "normal"),
    )
    if not res.get("ok"):
        err = res.get("error") or {}
        if err.get("code") == "LOGIN_REQUIRED":
            msg = err.get("message") or "座位预约需要先完成统一认证"
            return {"content": [{"type": "text", "text": msg}], "structuredContent": {"needsLogin": "space", "message": msg}}
        return {"isError": True, "content": [{"type": "text", "text": err.get("message") or "座位查询失败"}]}
    units = _scan_units()
    campus = tj.load_campus_state(units)
    sdata = res.get("data") or {}
    msg = f"{sdata.get('campus', '')}图书馆当前空位：{sdata.get('free', 0)} / {sdata.get('seats', 0)}"
    return {"content": [{"type": "text", "text": msg}], "structuredContent": {"campus": campus, "message": msg}}


def _tool_app_campus_card(args: dict[str, Any]) -> dict[str, Any]:
    res = tj.query_card(include_transactions=bool(args.get("includeTransactions", True)))
    if not res.get("ok"):
        err = res.get("error") or {}
        if err.get("code") == "LOGIN_REQUIRED":
            msg = err.get("message") or "一卡通需要先完成统一认证"
            return {"content": [{"type": "text", "text": msg}], "structuredContent": {"needsLogin": "card", "message": msg}}
        return {"isError": True, "content": [{"type": "text", "text": err.get("message") or "一卡通查询失败"}]}
    units = _scan_units()
    campus = tj.load_campus_state(units)
    total = (res.get("data") or {}).get("total")
    msg = f"一卡通余额：¥{total}" if total is not None else "已更新一卡通状态"
    return {"content": [{"type": "text", "text": msg}], "structuredContent": {"campus": campus, "message": msg}}


def _tool_app_library_search(args: dict[str, Any]) -> dict[str, Any]:
    q = str(args.get("query") or "").strip()
    if not q:
        return {"isError": True, "content": [{"type": "text", "text": "请输入馆藏检索词"}]}
    res = tj.search_library(q, field=str(args.get("field") or "keyword"), limit=int(args.get("limit") or 12))
    if not res.get("ok"):
        err = res.get("error") or {}
        return {"isError": True, "content": [{"type": "text", "text": err.get("message") or "检索失败"}]}
    return {"content": [{"type": "text", "text": "ok"}], "structuredContent": {"searchResult": res.get("data")}}


def _tool_app_library_holdings(args: dict[str, Any]) -> dict[str, Any]:
    rid = str(args.get("recordId") or "").strip()
    res = tj.get_library_holdings(rid)
    if not res.get("ok"):
        err = res.get("error") or {}
        return {"isError": True, "content": [{"type": "text", "text": err.get("message") or "馆藏单册查询失败"}]}
    return {
        "content": [{"type": "text", "text": "ok"}],
        "structuredContent": {"recordId": rid, "holdings": (res.get("data") or {}).get("holdings") or []},
    }


def _tool_app_canvas_preview_sync(args: dict[str, Any]) -> dict[str, Any]:
    raw_rels = args.get("targetUnitRels")
    rels: list[str] = [str(x).strip() for x in raw_rels if str(x).strip()] if isinstance(raw_rels, list) else []
    preview = tj.preview_canvas_sync(
        docs_root=DOCS_ROOT,
        course_id=args.get("courseId") or "",
        target_unit_rels=rels,
    )
    return {
        "content": [{"type": "text", "text": f"发现 {len(preview['newFiles'])} 份新课件、{len(preview['newAssignments'])} 份新作业"}],
        "structuredContent": {"preview": preview},
    }


def _tool_app_canvas_sync_course(args: dict[str, Any]) -> dict[str, Any]:
    raw_rels = args.get("targetUnitRels")
    rels: list[str] = [str(x).strip() for x in raw_rels if str(x).strip()] if isinstance(raw_rels, list) else []
    new_folder = str(args.get("newFolderName") or "").strip()
    if new_folder:
        rels.append(f"10 课程 Courses/{tj._sanitize_folder_name(new_folder)}")
    raw_file_routes = args.get("fileRoutes")
    file_routes = raw_file_routes if isinstance(raw_file_routes, dict) else None
    raw_asg_routes = args.get("assignmentRoutes")
    asg_routes = raw_asg_routes if isinstance(raw_asg_routes, dict) else None

    sync_res = tj.sync_canvas_course_to_docs(
        docs_root=DOCS_ROOT,
        course_id=args.get("courseId") or "",
        course_name=str(args.get("courseName") or ""),
        target_unit_rel=str(args.get("targetUnitRel") or ""),
        target_unit_rels=rels or None,
        download_files=bool(args.get("downloadFiles", True)),
        file_routes=file_routes,
        assignment_routes=asg_routes,
    )
    tab = str(args.get("stayOnTab") or "files")
    if tab not in VALID_TABS:
        tab = "files"
    data = _build_dashboard(initial_tab=tab, selected_unit=sync_res["unitRel"])
    data["message"] = sync_res["message"]
    data["syncSummary"] = sync_res
    return {"content": [{"type": "text", "text": sync_res["message"]}], "structuredContent": data}


def _tool_app_save_today_cards(args: dict[str, Any]) -> dict[str, Any]:
    cards = args.get("cards") if isinstance(args.get("cards"), list) else []
    prefs = tj.save_today_cards(cards)
    return {
        "content": [{"type": "text", "text": "已保存今日顶部卡片配置"}],
        "structuredContent": {"uiPrefs": prefs, "message": "已保存今日快捷卡片配置"},
    }


def _tool_app_fetch_favicons(args: dict[str, Any]) -> dict[str, Any]:
    links = tj.fetch_missing_favicons(force=bool(args.get("force", False)))
    return {
        "content": [{"type": "text", "text": "ok"}],
        "structuredContent": {"links": links},
    }


def _tool_app_canvas_set_course_links(args: dict[str, Any]) -> dict[str, Any]:
    raw_rels = args.get("targetUnitRels")
    rels: list[str] = [str(x).strip() for x in raw_rels if str(x).strip()] if isinstance(raw_rels, list) else []
    new_folder = str(args.get("newFolderName") or "").strip()
    create_missing = False
    if new_folder:
        rels.append(f"10 课程 Courses/{tj._sanitize_folder_name(new_folder)}")
        create_missing = True
    saved = tj.set_canvas_course_links(
        docs_root=DOCS_ROOT,
        course_id=args.get("courseId") or "",
        target_unit_rels=rels,
        create_missing=create_missing,
    )
    units = _scan_units()
    campus = tj.load_campus_state(units)
    msg = f"已关联 {len(saved)} 个本地课程目录" if saved else "已清空课程目录关联"
    payload: dict[str, Any] = {"campus": campus, "message": msg}
    if create_missing:
        payload["units"] = units
    return {"content": [{"type": "text", "text": msg}], "structuredContent": payload}


def _tool_app_prompt_save(args: dict[str, Any]) -> dict[str, Any]:
    kind = str(args.get("kind") or "ai").strip().lower()
    pid = str(args.get("id") or "").strip()
    title = str(args.get("title") or "").strip()
    if not title:
        return {"isError": True, "content": [{"type": "text", "text": "模板名称不能为空"}]}

    builtin_ai = _load_builtin_ai_studio_prompts()
    builtin_ids = {p["id"] for p in builtin_ai}
    doc = _load_custom_prompts_doc(builtin_ai)
    saved_id = pid

    if kind == "ai":
        prompt_body = str(args.get("prompt") or "").strip()
        scope = str(args.get("scope") or "").strip()
        setting = str(args.get("setting") or "").strip()
        if not prompt_body:
            return {"isError": True, "content": [{"type": "text", "text": "提示词正文不能为空"}]}
        if pid and pid in builtin_ids:
            doc["aiOverrides"][pid] = {"title": title, "scope": scope, "setting": setting, "prompt": prompt_body}
            doc["aiHidden"] = [x for x in (doc.get("aiHidden") or []) if x != pid]
        elif pid:
            found = False
            for item in doc.get("aiCustom") or []:
                if item.get("id") == pid:
                    item.update({"title": title, "scope": scope, "setting": setting, "prompt": prompt_body})
                    found = True
                    break
            if not found:
                doc.setdefault("aiCustom", []).append({"id": pid, "title": title, "scope": scope, "setting": setting, "prompt": prompt_body})
        else:
            saved_id = f"ai_custom_{uuid.uuid4().hex[:8]}"
            doc.setdefault("aiCustom", []).append({"id": saved_id, "title": title, "scope": scope, "setting": setting, "prompt": prompt_body})
        wf_id = str(args.get("wfId") or "").strip()
        if wf_id and wf_id in (doc.get("wfConfigs") or {}):
            ai_ids = doc["wfConfigs"][wf_id].setdefault("aiIds", [])
            if saved_id not in ai_ids:
                ai_ids.append(saved_id)
        msg = f"已保存 AI Studio 模板「{title}」"
    elif kind == "nb":
        text = str(args.get("text") or "").strip()
        if not text:
            return {"isError": True, "content": [{"type": "text", "text": "提问内容不能为空"}]}
        if pid:
            found = False
            for item in doc.get("nbPrompts") or []:
                if item.get("id") == pid:
                    item.update({"title": title, "text": text})
                    found = True
                    break
            if not found:
                doc.setdefault("nbPrompts", []).append({"id": pid, "title": title, "text": text})
        else:
            saved_id = f"nb_custom_{uuid.uuid4().hex[:8]}"
            doc.setdefault("nbPrompts", []).append({"id": saved_id, "title": title, "text": text})
        wf_id = str(args.get("wfId") or "").strip()
        if wf_id and wf_id in (doc.get("wfConfigs") or {}):
            nb_ids = doc["wfConfigs"][wf_id].setdefault("nbIds", [])
            if saved_id not in nb_ids:
                nb_ids.append(saved_id)
        msg = f"已保存 NotebookLM 提问模板「{title}」"
    else:
        return {"isError": True, "content": [{"type": "text", "text": f"不支持的模板类型：{kind}"}]}

    tj._atomic_write_json(CUSTOM_PROMPTS_FILE, doc)
    payload = _build_prompts_payload()
    payload["savedId"] = saved_id
    payload["message"] = msg
    return {"content": [{"type": "text", "text": msg}], "structuredContent": payload}


def _tool_app_prompt_delete(args: dict[str, Any]) -> dict[str, Any]:
    kind = str(args.get("kind") or "ai").strip().lower()
    pid = str(args.get("id") or "").strip()
    if not pid:
        return {"isError": True, "content": [{"type": "text", "text": "缺少模板 ID"}]}

    builtin_ai = _load_builtin_ai_studio_prompts()
    builtin_ids = {p["id"] for p in builtin_ai}
    doc = _load_custom_prompts_doc(builtin_ai)

    if kind == "ai":
        if pid in builtin_ids:
            hidden = doc.setdefault("aiHidden", [])
            if pid not in hidden:
                hidden.append(pid)
            (doc.get("aiOverrides") or {}).pop(pid, None)
        else:
            doc["aiCustom"] = [x for x in (doc.get("aiCustom") or []) if x.get("id") != pid]
        for cfg in (doc.get("wfConfigs") or {}).values():
            cfg["aiIds"] = [x for x in (cfg.get("aiIds") or []) if x != pid]
        msg = "已删除该 AI Studio 模板"
    elif kind == "nb":
        doc["nbPrompts"] = [x for x in (doc.get("nbPrompts") or []) if x.get("id") != pid]
        for cfg in (doc.get("wfConfigs") or {}).values():
            cfg["nbIds"] = [x for x in (cfg.get("nbIds") or []) if x != pid]
        msg = "已删除该 NotebookLM 提问模板"
    else:
        return {"isError": True, "content": [{"type": "text", "text": f"不支持的模板类型：{kind}"}]}

    tj._atomic_write_json(CUSTOM_PROMPTS_FILE, doc)
    payload = _build_prompts_payload()
    payload["message"] = msg
    return {"content": [{"type": "text", "text": msg}], "structuredContent": payload}


def _tool_app_wf_item_save(args: dict[str, Any]) -> dict[str, Any]:
    wf_id = str(args.get("wfId") or "").strip()
    mode = str(args.get("mode") or "").strip()
    if not wf_id:
        return {"isError": True, "content": [{"type": "text", "text": "缺少工作流 ID"}]}

    builtin_ai = _load_builtin_ai_studio_prompts()
    doc = _load_custom_prompts_doc(builtin_ai)
    wf_cfg = doc.setdefault("wfConfigs", {}).setdefault(wf_id, {"aiIds": [], "nbIds": [], "quickItems": []})

    if mode == "bind_ai":
        pid = str(args.get("promptId") or "").strip()
        if not pid:
            return {"isError": True, "content": [{"type": "text", "text": "请选择要关联的 AI Studio 模板"}]}
        ai_ids = wf_cfg.setdefault("aiIds", [])
        if pid not in ai_ids:
            ai_ids.append(pid)
        msg = "已关联 AI Studio 模板到当前工作流"
    elif mode == "bind_nb":
        pid = str(args.get("promptId") or "").strip()
        if not pid:
            return {"isError": True, "content": [{"type": "text", "text": "请选择要关联的 NotebookLM 提问模板"}]}
        nb_ids = wf_cfg.setdefault("nbIds", [])
        if pid not in nb_ids:
            nb_ids.append(pid)
        msg = "已关联 NotebookLM 提问到当前工作流"
    elif mode == "custom_prompt":
        title = str(args.get("title") or "").strip()
        desc = str(args.get("desc") or "").strip()
        text = str(args.get("text") or "").strip()
        if not title or not text:
            return {"isError": True, "content": [{"type": "text", "text": "请填写提示词名称与正文"}]}
        wf_cfg.setdefault("quickItems", []).append({
            "id": f"qf_{uuid.uuid4().hex[:8]}",
            "kind": "prompt",
            "title": title,
            "desc": desc,
            "text": text,
        })
        msg = f"已添加快捷提示词「{title}」"
    elif mode == "custom_link":
        title = str(args.get("title") or "").strip()
        desc = str(args.get("desc") or "").strip()
        url = str(args.get("url") or "").strip()
        if not title or not re.match(r"^https?://", url, re.I):
            return {"isError": True, "content": [{"type": "text", "text": "请填写名称与以 http(s):// 开头的网址"}]}
        wf_cfg.setdefault("quickItems", []).append({
            "id": f"qf_{uuid.uuid4().hex[:8]}",
            "kind": "link",
            "title": title,
            "desc": desc or url,
            "url": url,
        })
        msg = f"已添加快捷入口「{title}」"
    else:
        return {"isError": True, "content": [{"type": "text", "text": f"不支持的添加模式：{mode}"}]}

    tj._atomic_write_json(CUSTOM_PROMPTS_FILE, doc)
    payload = _build_prompts_payload()
    payload["message"] = msg
    return {"content": [{"type": "text", "text": msg}], "structuredContent": payload}


def _tool_app_wf_item_remove(args: dict[str, Any]) -> dict[str, Any]:
    wf_id = str(args.get("wfId") or "").strip()
    item_type = str(args.get("itemType") or "").strip()
    item_id = str(args.get("id") or "").strip()
    if not wf_id or not item_id:
        return {"isError": True, "content": [{"type": "text", "text": "缺少工作流或条目 ID"}]}

    builtin_ai = _load_builtin_ai_studio_prompts()
    doc = _load_custom_prompts_doc(builtin_ai)
    wf_cfg = (doc.get("wfConfigs") or {}).get(wf_id)
    if isinstance(wf_cfg, dict):
        if item_type == "ai":
            wf_cfg["aiIds"] = [x for x in (wf_cfg.get("aiIds") or []) if x != item_id]
        elif item_type == "nb":
            wf_cfg["nbIds"] = [x for x in (wf_cfg.get("nbIds") or []) if x != item_id]
        elif item_type == "quick":
            wf_cfg["quickItems"] = [x for x in (wf_cfg.get("quickItems") or []) if x.get("id") != item_id]
        tj._atomic_write_json(CUSTOM_PROMPTS_FILE, doc)

    payload = _build_prompts_payload()
    payload["message"] = "已从当前工作流移除"
    return {"content": [{"type": "text", "text": "已移除"}], "structuredContent": payload}


TOOLS = [
    {
        "name": "open_study_hub",
        "title": "学习工作台",
        "description": "打开「学习工作台」五栏侧边栏面板（今日 | 校园 | 文件 | 工作流 | 维护）：聚合今日课表与 Canvas DDL、48+ 同济校园与个人书签、校内只读查询、Canvas 课程同步及 Documents 四层文件管家。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "tab": {"type": "string", "enum": ["today", "campus", "files", "workflows", "maintenance", "prompts"]},
                "unitPath": {"type": "string", "description": "可选，默认选中的课程/项目相对路径"},
            },
        },
        "_meta": {
            "ui": {"resourceUri": APP_URI},
            "com.google.antigravity/ui": {
                "entrypoints": [
                    {"type": "global", "title": "学习工作台"},
                    {"type": "aux_pane", "title": "学习工作台"},
                ]
            },
        },
    },
    {
        "name": "query_tongji_campus",
        "title": "查询同济校园信息",
        "description": "只读查询同济校内实时信息：课表(timetable)、教务公告(notices)、Canvas课程(canvas_courses)与近期作业(canvas_upcoming)、图书馆公开检索(library_search)与借阅(library_loans)、座位空位(seats)、一卡通余额(card_balance)及登录态(status)。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {
                    "type": "string",
                    "enum": [
                        "status",
                        "timetable",
                        "notices",
                        "canvas_courses",
                        "canvas_upcoming",
                        "library_search",
                        "library_loans",
                        "seats",
                        "card_balance",
                    ],
                },
                "query": {"type": "string", "description": "library_search 时的检索词"},
                "field": {"type": "string", "enum": ["keyword", "title", "author", "isbn"]},
                "days": {"type": "integer", "description": "canvas_upcoming 天数，默认 14"},
                "week": {"type": "integer", "description": "timetable 指定教学周"},
                "weekday": {"type": "integer", "description": "timetable 指定星期 (1-7)"},
                "campus": {"type": "string", "description": "seats 校区：嘉定 / 四平 / 沪西 / 沪北"},
                "floor": {"type": "string", "description": "seats 楼层过滤，如 六楼"},
                "includeTransactions": {"type": "boolean"},
            },
            "required": ["action"],
        },
    },
    {
        "name": "app_refresh",
        "description": "刷新所有课程、项目、AI Studio 模板、收件箱与校园缓存状态。",
        "inputSchema": {"type": "object", "properties": {"tab": {"type": "string"}, "unitPath": {"type": "string"}}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_get_unit_detail",
        "description": "获取单个课程或项目的四层文件明细、HANDOFF 与 NotebookLM 就绪状态。",
        "inputSchema": {"type": "object", "properties": {"unitPath": {"type": "string"}}, "required": ["unitPath"]},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_pack_notebooklm",
        "description": "为指定课程或项目生成 NotebookLM 投喂包（硬链接至 _build/_notebooklm_pack）。",
        "inputSchema": {
            "type": "object",
            "properties": {"unitPath": {"type": "string"}, "includeOffice": {"type": "boolean"}},
            "required": ["unitPath"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_create_unit",
        "description": "按规范（三层常驻、_build 按需创建）一键新建课程、竞赛项目、科研课题或校园事务目录。",
        "inputSchema": {
            "type": "object",
            "properties": {"kind": {"type": "string", "enum": ["course", "project", "research", "campus"]}, "name": {"type": "string"}},
            "required": ["kind", "name"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_open_in_finder",
        "description": "在 macOS Finder 中打开指定目录或文件。",
        "inputSchema": {"type": "object", "properties": {"relPath": {"type": "string"}}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_clean_cache",
        "description": "清空指定的 _build/_work/_构建/__pycache__ 缓存目录。",
        "inputSchema": {"type": "object", "properties": {"cacheRel": {"type": "string"}}, "required": ["cacheRel"]},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_triage_inbox",
        "description": "只读扫描 00 收件箱 Inbox 并生成拟移动清单。",
        "inputSchema": {"type": "object", "properties": {}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_apply_inbox_moves",
        "description": "按用户确认后的清单执行 00 收件箱 Inbox 批量移动（绝不覆盖同名文件）。",
        "inputSchema": {
            "type": "object",
            "properties": {"moves": {"type": "array", "items": {"type": "object"}}},
            "required": ["moves"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_git_snapshot",
        "description": "为指定竞赛/工具项目创建本地 Git 自动快照。",
        "inputSchema": {
            "type": "object",
            "properties": {"unitPath": {"type": "string"}, "message": {"type": "string"}},
            "required": ["unitPath"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_open_web",
        "description": "在系统浏览器中打开指定 URL 或 NotebookLM / Google AI Studio，并可选弹出投喂包目录。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "target": {"type": "string"},
                "url": {"type": "string"},
                "revealRel": {"type": "string"},
            },
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_add",
        "description": "新增自定义书签网址并可选置顶。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "url": {"type": "string"},
                "description": {"type": "string"},
                "group": {"type": "string"},
                "pin": {"type": "boolean"},
            },
            "required": ["name", "url"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_update",
        "description": "修改书签的名称、链接、备注、分类或置顶状态。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "string"},
                "url": {"type": "string"},
                "newUrl": {"type": "string"},
                "name": {"type": "string"},
                "description": {"type": "string"},
                "group": {"type": "string"},
                "pin": {"type": "boolean"},
            },
            "required": ["name"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_category_manage",
        "description": "管理校园网页分类：新建、重命名、调整顺序或删除并迁移网址。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["add", "rename", "delete", "move"]},
                "title": {"type": "string"},
                "newTitle": {"type": "string"},
                "categoryId": {"type": "string"},
                "targetGroup": {"type": "string"},
                "direction": {"type": "string", "enum": ["up", "down"]},
            },
            "required": ["action"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_remove",
        "description": "删除指定网址。",
        "inputSchema": {
            "type": "object",
            "properties": {"url": {"type": "string"}, "id": {"type": "string"}},
            "required": ["url"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_pin",
        "description": "切换网址置顶状态。",
        "inputSchema": {"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"]},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_bookmark_reorder",
        "description": "保存校园快捷卡片（置顶常用或指定分类内）的自定义顺序。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "scope": {"type": "string", "enum": ["pinned", "group"]},
                "orderedUrls": {"type": "array", "items": {"type": "string"}},
                "groupTitle": {"type": "string"},
            },
            "required": ["scope", "orderedUrls"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_login",
        "description": "后台异步拉起独立持久化 Chrome Profile 进行同济统一认证扫码登录（立即返回，不阻塞面板）。",
        "inputSchema": {
            "type": "object",
            "properties": {"service": {"type": "string"}, "timeout": {"type": "integer"}},
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_login_poll",
        "description": "轮询后台统一认证扫码登录进度与最新校内数据。",
        "inputSchema": {"type": "object", "properties": {}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_login_cancel",
        "description": "取消正在进行的扫码登录并关闭临时登录窗口。",
        "inputSchema": {"type": "object", "properties": {}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_logout",
        "description": "清除本地校内登录态与独立浏览器 Profile。",
        "inputSchema": {"type": "object", "properties": {}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_refresh",
        "description": "静默刷新课表、教务公告、Canvas 课程/作业与图书馆借阅数据。",
        "inputSchema": {"type": "object", "properties": {}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_seats",
        "description": "查询同济图书馆空闲座位与研习室。",
        "inputSchema": {
            "type": "object",
            "properties": {"campus": {"type": "string"}, "floor": {"type": "string"}, "category": {"type": "string"}},
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_campus_card",
        "description": "查询同济一卡通余额与最近流水。",
        "inputSchema": {"type": "object", "properties": {"includeTransactions": {"type": "boolean"}}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_library_search",
        "description": "图书馆馆藏公开检索（无需登录）。",
        "inputSchema": {
            "type": "object",
            "properties": {"query": {"type": "string"}, "field": {"type": "string"}, "limit": {"type": "integer"}},
            "required": ["query"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_library_holdings",
        "description": "查询单本书目的馆藏单册与在架状态（无需登录）。",
        "inputSchema": {"type": "object", "properties": {"recordId": {"type": "string"}}, "required": ["recordId"]},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_canvas_preview_sync",
        "description": "预览指定 Canvas 课程尚未同步到本地目标目录的新课件与新作业清单。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "courseId": {"type": ["integer", "string"]},
                "targetUnitRels": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["courseId"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_canvas_sync_course",
        "description": "将 Canvas 课程按三层目录建课并增量同步作业说明与新课件（支持多目标目录与按文件分流，不覆盖任何已有文件）。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "courseId": {"type": ["integer", "string"]},
                "courseName": {"type": "string"},
                "targetUnitRel": {"type": "string"},
                "targetUnitRels": {"type": "array", "items": {"type": "string"}},
                "newFolderName": {"type": "string"},
                "downloadFiles": {"type": "boolean"},
                "fileRoutes": {"type": "object"},
                "assignmentRoutes": {"type": "object"},
                "stayOnTab": {"type": "string"},
            },
            "required": ["courseId"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_save_today_cards",
        "description": "保存「今日」页顶部快捷卡片自定义配置。",
        "inputSchema": {
            "type": "object",
            "properties": {"cards": {"type": "array", "items": {"type": "object"}}},
            "required": ["cards"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_fetch_favicons",
        "description": "后台抓取并本地缓存校园网址的真实 favicon 图标。",
        "inputSchema": {"type": "object", "properties": {"force": {"type": "boolean"}}},
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_canvas_set_course_links",
        "description": "设置 Canvas 课程与本地 10 课程 Courses 目录的 1 对多映射。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "courseId": {"type": ["integer", "string"]},
                "targetUnitRels": {"type": "array", "items": {"type": "string"}},
                "newFolderName": {"type": "string"},
            },
            "required": ["courseId"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_prompt_save",
        "description": "新增或修改 AI Studio 角色模板或 NotebookLM 提问模板。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "kind": {"type": "string", "enum": ["ai", "nb"]},
                "id": {"type": "string"},
                "title": {"type": "string"},
                "scope": {"type": "string"},
                "setting": {"type": "string"},
                "prompt": {"type": "string"},
                "text": {"type": "string"},
                "wfId": {"type": "string"},
            },
            "required": ["kind", "title"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_prompt_delete",
        "description": "删除或隐藏指定的 AI Studio 角色模板或 NotebookLM 提问模板。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "kind": {"type": "string", "enum": ["ai", "nb"]},
                "id": {"type": "string"},
            },
            "required": ["kind", "id"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_wf_item_save",
        "description": "在指定工作流的「配套提示词与快捷入口」中关联已有模板或新增自定义提示词/快捷网址。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "wfId": {"type": "string"},
                "mode": {"type": "string", "enum": ["bind_ai", "bind_nb", "custom_prompt", "custom_link"]},
                "promptId": {"type": "string"},
                "title": {"type": "string"},
                "desc": {"type": "string"},
                "text": {"type": "string"},
                "url": {"type": "string"},
            },
            "required": ["wfId", "mode"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
    {
        "name": "app_wf_item_remove",
        "description": "从指定工作流的「配套提示词与快捷入口」移除绑定模板或自定义条目。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "wfId": {"type": "string"},
                "itemType": {"type": "string", "enum": ["ai", "nb", "quick"]},
                "id": {"type": "string"},
            },
            "required": ["wfId", "itemType", "id"],
        },
        "_meta": {"ui": {"visibility": ["app"]}},
    },
]

TOOL_HANDLERS = {
    "open_study_hub": _tool_open_study_hub,
    "query_tongji_campus": _tool_query_tongji_campus,
    "app_refresh": _tool_app_refresh,
    "app_get_unit_detail": _tool_app_get_unit_detail,
    "app_pack_notebooklm": _tool_app_pack_notebooklm,
    "app_create_unit": _tool_app_create_unit,
    "app_open_in_finder": _tool_app_open_in_finder,
    "app_clean_cache": _tool_app_clean_cache,
    "app_triage_inbox": _tool_app_triage_inbox,
    "app_apply_inbox_moves": _tool_app_apply_inbox_moves,
    "app_git_snapshot": _tool_app_git_snapshot,
    "app_open_web": _tool_app_open_web,
    "app_bookmark_add": _tool_app_bookmark_add,
    "app_bookmark_update": _tool_app_bookmark_update,
    "app_bookmark_category_manage": _tool_app_bookmark_category_manage,
    "app_bookmark_remove": _tool_app_bookmark_remove,
    "app_bookmark_pin": _tool_app_bookmark_pin,
    "app_bookmark_reorder": _tool_app_bookmark_reorder,
    "app_campus_login": _tool_app_campus_login,
    "app_campus_login_poll": _tool_app_campus_login_poll,
    "app_campus_login_cancel": _tool_app_campus_login_cancel,
    "app_campus_logout": _tool_app_campus_logout,
    "app_campus_refresh": _tool_app_campus_refresh,
    "app_campus_seats": _tool_app_campus_seats,
    "app_campus_card": _tool_app_campus_card,
    "app_library_search": _tool_app_library_search,
    "app_library_holdings": _tool_app_library_holdings,
    "app_canvas_preview_sync": _tool_app_canvas_preview_sync,
    "app_canvas_sync_course": _tool_app_canvas_sync_course,
    "app_canvas_set_course_links": _tool_app_canvas_set_course_links,
    "app_save_today_cards": _tool_app_save_today_cards,
    "app_fetch_favicons": _tool_app_fetch_favicons,
    "app_prompt_save": _tool_app_prompt_save,
    "app_prompt_delete": _tool_app_prompt_delete,
    "app_wf_item_save": _tool_app_wf_item_save,
    "app_wf_item_remove": _tool_app_wf_item_remove,
}


def _read_app_html() -> str:
    path = PLUGIN_ROOT / "ui" / "app.html"
    if path.is_file():
        return path.read_text(encoding="utf-8")
    return "<!doctype html><html><body><p>ui/app.html not built yet.</p></body></html>"


def handle(req: dict[str, Any]) -> dict[str, Any] | None:
    method = req.get("method")
    rid = req.get("id")
    params = req.get("params") or {}

    if method == "initialize":
        client_proto = params.get("protocolVersion") or PROTOCOL
        return {
            "jsonrpc": "2.0",
            "id": rid,
            "result": {
                "protocolVersion": client_proto,
                "capabilities": {"tools": {}, "resources": {}},
                "serverInfo": {"name": "study-hub", "version": "2.0.0"},
            },
        }
    if method == "notifications/initialized":
        return None
    if method == "ping":
        return {"jsonrpc": "2.0", "id": rid, "result": {}}
    if method == "resources/list":
        return {
            "jsonrpc": "2.0",
            "id": rid,
            "result": {
                "resources": [
                    {
                        "uri": APP_URI,
                        "name": "学习工作台",
                        "description": "同济校园日常 + Documents 文件管家 + 工作流总控面板",
                        "mimeType": "text/html;profile=mcp-app",
                        "_meta": {"ui": {"prefersBorder": False}},
                    }
                ]
            },
        }
    if method == "resources/read":
        uri = params.get("uri")
        if uri != APP_URI:
            return {"jsonrpc": "2.0", "id": rid, "error": {"code": -32602, "message": f"Unknown resource: {uri}"}}
        return {
            "jsonrpc": "2.0",
            "id": rid,
            "result": {
                "contents": [
                    {
                        "uri": APP_URI,
                        "mimeType": "text/html;profile=mcp-app",
                        "text": _read_app_html(),
                        "_meta": {"ui": {"prefersBorder": False}},
                    }
                ]
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": rid, "result": {"tools": TOOLS}}
    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        fn = TOOL_HANDLERS.get(name)
        if not fn:
            return {"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Unknown tool: {name}"}}
        try:
            res = fn(args)
            return {"jsonrpc": "2.0", "id": rid, "result": res}
        except Exception as e:
            traceback.print_exc(file=sys.stderr)
            return {
                "jsonrpc": "2.0",
                "id": rid,
                "result": {"isError": True, "content": [{"type": "text", "text": f"执行失败：{e}"}]},
            }
    if rid is not None:
        return {"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Method not found: {method}"}}
    return None


def main() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError:
            continue
        resp = handle(req)
        if resp is not None:
            sys.stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
