#!/usr/bin/env python3
"""Tongji Campus & Bookmark integration helper for study-hub.

All state, cookies, browser profile, cache, and custom bookmarks live strictly under
~/.gemini/antigravity/plugin_data/study-hub/ (mode 0700 / 0600), outside ~/Documents.
"""
from __future__ import annotations

import base64
import concurrent.futures
import datetime as dt
import json
import os
import pathlib
import re
import shutil
import ssl
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import uuid
from typing import Any

PLUGIN_ROOT = pathlib.Path(__file__).resolve().parent.parent
LINKS_BASELINE_FILE = PLUGIN_ROOT / "assets" / "tongji-campus-links.json"
ENGINE_SCRIPT = PLUGIN_ROOT / "bin" / "tongji-engine" / "scripts" / "run.mjs"

DATA_DIR = pathlib.Path.home() / ".gemini" / "antigravity" / "plugin_data" / "study-hub"
TONGJI_STATE_DIR = DATA_DIR / "tongji"
BOOKMARKS_FILE = DATA_DIR / "bookmarks.json"
CAMPUS_CACHE_FILE = DATA_DIR / "campus_cache.json"
COURSE_LINKS_FILE = DATA_DIR / "course_links.json"
LOGIN_STATUS_FILE = DATA_DIR / "login_status.json"
FAVICONS_FILE = DATA_DIR / "favicons.json"
UI_PREFS_FILE = DATA_DIR / "ui_prefs.json"

DEFAULT_TODAY_CARDS = [
    {"id": "seats", "kind": "builtin"},
    {"id": "card", "kind": "builtin"},
    {"id": "edu", "kind": "builtin"},
    {"id": "canvas", "kind": "builtin"},
]

SAFE_CANVAS_EXTS = {
    ".pdf", ".ppt", ".pptx", ".doc", ".docx", ".xls", ".xlsx",
    ".txt", ".md", ".csv", ".zip", ".rar", ".7z",
    ".py", ".ipynb", ".c", ".cpp", ".h", ".java", ".m", ".tex",
    ".png", ".jpg", ".jpeg", ".svg", ".mp3", ".wav", ".m4a",
}

DEFAULT_PINNED_URLS = [
    "https://canvas.tongji.edu.cn",
    "https://1.tongji.edu.cn",
    "https://www.lib.tongji.edu.cn",
    "https://space.tongji.edu.cn/h5/#/home",
    "https://yikatong.tongji.edu.cn/",
    "https://look.tongji.edu.cn",
]

THIRD_PARTY_DOMAINS = ("yourtj.de", "f1justin.com", "xialing.icu", "lab.tongji.sh")

OLD_GROUP_MAP = {
    "教务与校内课": "校内课程",
    "在线课程平台": "校外课程",
    "考试与语言": "考试网站",
    "校园服务": "校园服务",
    "缴费与生活": "校园服务",
    "升学与就业": "校园服务",
    "学术资源": "学术资源",
    "选课与规划": "第三方工具",
    "个人收藏": "校园服务",
    "统一认证与直连入口": "校园服务",
}

FALLBACK_CATEGORIES = [
    {"id": "campus", "title": "校园服务", "note": "在浏览器中打开", "thirdParty": False},
    {"id": "intra_course", "title": "校内课程", "note": "在浏览器中打开", "thirdParty": False},
    {"id": "extra_course", "title": "校外课程", "note": "校外平台，账号多为学校统一导入", "thirdParty": False},
    {"id": "exam", "title": "考试网站", "note": "报名与成绩查询入口", "thirdParty": False},
    {"id": "competition", "title": "赛事网站", "note": "在浏览器中打开", "thirdParty": False},
    {"id": "academic", "title": "学术资源", "note": "在浏览器中打开", "thirdParty": False},
    {"id": "third_party", "title": "第三方工具", "note": "第三方站点，请勿在此输入统一认证密码", "thirdParty": True},
]

INTRANET_HOSTS = {
    "goudian.tongji.edu.cn",
    "tjhq.tongji.edu.cn",
    "cxcy.tongji.edu.cn",
    "mphylab.tongji.edu.cn",
    "yunpan.tongji.edu.cn",
    "paycwc.tongji.edu.cn",
    "www.cnki.net",
    "www.webofscience.com",
    "www.wanfangdata.com.cn",
}


def _ensure_data_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    TONGJI_STATE_DIR.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(DATA_DIR, 0o700)
        os.chmod(TONGJI_STATE_DIR, 0o700)
    except OSError:
        pass


def _find_node() -> str:
    for cand in (os.environ.get("STUDY_HUB_NODE", ""), shutil.which("node") or "", "/usr/local/bin/node", "/opt/homebrew/bin/node"):
        if cand and os.path.isfile(cand) and os.access(cand, os.X_OK):
            return cand
    return "node"


def _atomic_write_json(path: pathlib.Path, data: Any) -> None:
    _ensure_data_dir()
    tmp = path.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    try:
        os.chmod(tmp, 0o600)
    except OSError:
        pass
    tmp.replace(path)


def _read_json(path: pathlib.Path, default: Any) -> Any:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _pid_alive(pid: int) -> bool:
    if not isinstance(pid, int) or pid <= 0:
        return False
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False


def _clear_dead_lock() -> None:
    lock_file = TONGJI_STATE_DIR / "operation.lock"
    if not lock_file.is_file():
        return
    try:
        doc = json.loads(lock_file.read_text(encoding="utf-8"))
        pid = int(doc.get("pid") or 0)
        if not _pid_alive(pid):
            lock_file.unlink(missing_ok=True)
    except Exception:
        try:
            lock_file.unlink(missing_ok=True)
        except OSError:
            pass


def run_engine(args: list[str], timeout: int = 45) -> dict[str, Any]:
    """Invoke standalone tongji-engine CLI and parse its single-line JSON output."""
    _ensure_data_dir()
    _clear_dead_lock()
    if not ENGINE_SCRIPT.is_file():
        return {"ok": False, "error": {"code": "ENGINE_MISSING", "message": f"未找到取数引擎：{ENGINE_SCRIPT}"}}
    env = os.environ.copy()
    env["TONGJI_ONLINE_HOME"] = str(TONGJI_STATE_DIR)
    env["TONGJI_ONLINE_CHROME_SANDBOX"] = "0"
    cmd = [_find_node(), str(ENGINE_SCRIPT), *args]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=env)
    except subprocess.TimeoutExpired:
        return {
            "ok": False,
            "error": {"code": "TIMEOUT", "message": f"操作超时（>{timeout}s）", "hint": "如在扫码登录，请在弹出窗口中尽快完成微信扫码"},
        }
    except Exception as exc:
        return {"ok": False, "error": {"code": "EXEC_ERROR", "message": str(exc)}}

    stdout = (proc.stdout or "").strip()
    if stdout:
        last_line = stdout.splitlines()[-1].strip()
        try:
            return json.loads(last_line)
        except json.JSONDecodeError:
            pass
    stderr = (proc.stderr or "").strip()
    return {
        "ok": False,
        "error": {"code": "BAD_OUTPUT", "message": stderr or stdout or f"引擎退出码 {proc.returncode}"},
    }


def _is_third_party_url(url: str) -> bool:
    u = url.lower()
    return any(dom in u for dom in THIRD_PARTY_DOMAINS)


def _is_intranet_url(url: str) -> bool:
    u = url.lower()
    return any(host in u for host in INTRANET_HOSTS)


# ---------- Links & Unified Bookmarks ----------

def _default_categories_from_baseline() -> list[dict[str, Any]]:
    baseline = _read_json(LINKS_BASELINE_FILE, {})
    cats: list[dict[str, Any]] = []
    seen_titles: set[str] = set()
    for cat in baseline.get("categories") or []:
        title = (cat.get("title") or "").strip()
        if not title or title in seen_titles:
            continue
        seen_titles.add(title)
        cats.append({
            "id": (cat.get("id") or f"cat_{uuid.uuid4().hex[:8]}").strip(),
            "title": title,
            "note": (cat.get("note") or "").strip(),
            "thirdParty": bool(cat.get("thirdParty")),
        })
    return cats or [dict(c) for c in FALLBACK_CATEGORIES]


def _baseline_url_group_map() -> dict[str, str]:
    baseline = _read_json(LINKS_BASELINE_FILE, {})
    url_map: dict[str, str] = {}
    for cat in baseline.get("categories") or []:
        ctitle = (cat.get("title") or "").strip()
        if not ctitle:
            continue
        for it in cat.get("items") or []:
            u = (it.get("url") or "").strip()
            if u:
                url_map[u] = ctitle
    return url_map


def _build_initial_links_from_baseline() -> list[dict[str, Any]]:
    baseline = _read_json(LINKS_BASELINE_FILE, {})
    items: list[dict[str, Any]] = []
    seen_urls: set[str] = set()

    for cat in baseline.get("categories") or []:
        ctitle = cat.get("title") or "校园服务"
        third_party = bool(cat.get("thirdParty"))
        for it in cat.get("items") or []:
            url = (it.get("url") or "").strip()
            if not url or url in seen_urls:
                continue
            seen_urls.add(url)
            items.append({
                "id": f"lk_{uuid.uuid4().hex[:10]}",
                "name": it.get("name") or "",
                "description": it.get("description") or "",
                "url": url,
                "keywords": it.get("keywords") or "",
                "group": ctitle,
                "thirdParty": third_party or _is_third_party_url(url),
                "intranet": _is_intranet_url(url),
            })

    for ex in baseline.get("extraLinks") or []:
        url = (ex.get("url") or "").strip()
        if not url or url in seen_urls:
            continue
        seen_urls.add(url)
        is_template = "{id}" in url
        items.append({
            "id": f"lk_{uuid.uuid4().hex[:10]}",
            "name": ex.get("name") or "",
            "description": ex.get("note") or "",
            "url": url,
            "openUrl": "https://1.tongji.edu.cn" if is_template else url,
            "isTemplate": is_template,
            "keywords": "统一认证 登录 直连 oauth webpac 一卡通 智慧树",
            "group": "校园服务",
            "thirdParty": _is_third_party_url(url),
            "intranet": _is_intranet_url(url),
        })
    return items


def _normalize_categories(raw_cats: Any) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    if isinstance(raw_cats, list):
        for c in raw_cats:
            if not isinstance(c, dict):
                continue
            title = (c.get("title") or "").strip()
            if not title or title in seen:
                continue
            seen.add(title)
            out.append({
                "id": (c.get("id") or f"cat_{uuid.uuid4().hex[:8]}").strip(),
                "title": title,
                "note": (c.get("note") or "").strip(),
                "thirdParty": bool(c.get("thirdParty")),
            })
    return out


def _ensure_category_in_doc(bm: dict[str, Any], title: str) -> None:
    title = title.strip()
    if not title:
        return
    cats = bm.setdefault("categories", [])
    if any((c.get("title") or "").strip() == title for c in cats):
        return
    cats.append({
        "id": f"cat_{uuid.uuid4().hex[:8]}",
        "title": title,
        "note": "",
        "thirdParty": False,
    })


def _load_bookmarks_doc() -> dict[str, Any]:
    doc = _read_json(BOOKMARKS_FILE, None)
    if isinstance(doc, dict) and doc.get("version") == 3 and isinstance(doc.get("links"), list):
        cats = _normalize_categories(doc.get("categories")) or _default_categories_from_baseline()
        return {
            "version": 3,
            "categories": cats,
            "pinnedUrls": list(doc.get("pinnedUrls") or []),
            "links": list(doc.get("links") or []),
        }

    default_cats = _default_categories_from_baseline()
    default_titles = {c["title"] for c in default_cats}
    url_group_map = _baseline_url_group_map()

    if isinstance(doc, dict) and isinstance(doc.get("links"), list):
        # Migrate v2 -> v3 preserving all user links, pinned URLs, and custom groups
        pinned_urls = list(doc.get("pinnedUrls") or DEFAULT_PINNED_URLS)
        cats = [dict(c) for c in default_cats]
        cat_titles = set(default_titles)
        migrated_links: list[dict[str, Any]] = []
        for raw in doc.get("links") or []:
            if not isinstance(raw, dict):
                continue
            url = (raw.get("url") or "").strip()
            if not url:
                continue
            old_grp = (raw.get("group") or "").strip()
            if url in url_group_map:
                new_grp = url_group_map[url]
            elif old_grp in default_titles:
                new_grp = old_grp
            elif old_grp in OLD_GROUP_MAP:
                new_grp = OLD_GROUP_MAP[old_grp]
            elif old_grp:
                new_grp = old_grp
            else:
                new_grp = default_cats[0]["title"]
            if new_grp not in cat_titles:
                cats.append({"id": f"cat_{uuid.uuid4().hex[:8]}", "title": new_grp, "note": "", "thirdParty": False})
                cat_titles.add(new_grp)
            migrated_links.append({
                **raw,
                "url": url,
                "group": new_grp,
                "thirdParty": bool(raw.get("thirdParty")) or _is_third_party_url(url) or (new_grp == "第三方工具"),
                "intranet": bool(raw.get("intranet")) or _is_intranet_url(url),
            })
        new_doc = {"version": 3, "categories": cats, "pinnedUrls": pinned_urls, "links": migrated_links}
        _atomic_write_json(BOOKMARKS_FILE, new_doc)
        return new_doc

    # Migrate v1 (hiddenUrls + customLinks) or initialize from baseline
    base_links = _build_initial_links_from_baseline()
    cats = [dict(c) for c in default_cats]
    cat_titles = set(default_titles)
    if isinstance(doc, dict):
        hidden_set = set(doc.get("hiddenUrls") or [])
        pinned_urls = list(doc.get("pinnedUrls") or DEFAULT_PINNED_URLS)
        custom_links = []
        for x in (doc.get("customLinks") or []):
            u = (x.get("url") or "").strip()
            if not u:
                continue
            old_grp = (x.get("group") or "").strip()
            new_grp = url_group_map.get(u) or OLD_GROUP_MAP.get(old_grp, old_grp or default_cats[0]["title"])
            if new_grp not in cat_titles:
                cats.append({"id": f"cat_{uuid.uuid4().hex[:8]}", "title": new_grp, "note": "", "thirdParty": False})
                cat_titles.add(new_grp)
            custom_links.append({
                "id": x.get("id") or f"lk_{uuid.uuid4().hex[:10]}",
                "name": x.get("name") or "",
                "description": x.get("description") or "个人常用网址",
                "url": u,
                "keywords": x.get("keywords") or "",
                "group": new_grp,
                "thirdParty": bool(x.get("thirdParty")) or _is_third_party_url(u),
                "intranet": bool(x.get("intranet")) or _is_intranet_url(u),
            })
        merged = custom_links + [x for x in base_links if x["url"] not in hidden_set]
    else:
        pinned_urls = list(DEFAULT_PINNED_URLS)
        merged = base_links

    new_doc = {"version": 3, "categories": cats, "pinnedUrls": pinned_urls, "links": merged}
    _atomic_write_json(BOOKMARKS_FILE, new_doc)
    return new_doc


def _url_host(url: str) -> str:
    try:
        return (urllib.parse.urlparse(url).hostname or "").lower()
    except Exception:
        return ""


def _load_favicons_cache() -> dict[str, Any]:
    doc = _read_json(FAVICONS_FILE, {})
    return doc if isinstance(doc, dict) else {}


def _detect_image_mime(data: bytes, header_ct: str = "") -> str:
    if len(data) < 16 or len(data) > 96 * 1024:
        return ""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith((b"\x00\x00\x01\x00", b"\x00\x00\x02\x00")):
        return "image/x-icon"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return "image/gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return "image/webp"
    head = data[:256].lstrip().lower()
    if head.startswith(b"<svg") or (head.startswith(b"<?xml") and b"<svg" in head):
        return "image/svg+xml"
    ct = (header_ct or "").split(";")[0].strip().lower()
    if ct.startswith("image/"):
        return ct
    return ""


def _fetch_single_favicon(url: str) -> tuple[str, str]:
    host = _url_host(url)
    if not host:
        return "", ""
    parsed = urllib.parse.urlparse(url)
    scheme = parsed.scheme if parsed.scheme in ("http", "https") else "https"
    origin = f"{scheme}://{parsed.netloc}"
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    headers = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}

    def _try_get(target_url: str, timeout: float = 2.5) -> tuple[bytes, str]:
        req = urllib.request.Request(target_url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            ct = resp.headers.get("Content-Type", "")
            raw = resp.read(100 * 1024)
            return raw, ct

    candidates = [f"{origin}/favicon.ico"]
    # Try favicon.ico first
    for cand in candidates:
        try:
            raw, ct = _try_get(cand, 2.5)
            mime = _detect_image_mime(raw, ct)
            if mime:
                b64 = base64.b64encode(raw).decode("ascii")
                return host, f"data:{mime};base64,{b64}"
        except Exception:
            pass

    # Fallback: inspect HTML <link rel="...icon..."> on root page
    try:
        html_bytes, _ = _try_get(origin + "/", 2.5)
        html_txt = html_bytes[:40000].decode("utf-8", errors="ignore")
        for m in re.finditer(r"<link\b[^>]*>", html_txt, re.I):
            tag = m.group(0)
            if not re.search(r'rel=["\'][^"\']*icon', tag, re.I):
                continue
            hm = re.search(r'href=["\']([^"\']+)["\']', tag, re.I)
            if not hm:
                continue
            icon_url = urllib.parse.urljoin(origin + "/", hm.group(1).strip())
            try:
                raw, ct = _try_get(icon_url, 2.5)
                mime = _detect_image_mime(raw, ct)
                if mime:
                    b64 = base64.b64encode(raw).decode("ascii")
                    return host, f"data:{mime};base64,{b64}"
            except Exception:
                continue
    except Exception:
        pass

    return host, ""


def fetch_missing_favicons(force: bool = False) -> dict[str, Any]:
    """Fetch and locally cache real website favicons as base64 data URIs."""
    bm = _load_bookmarks_doc()
    cache = _load_favicons_cache()
    now_ts = int(time.time())
    to_fetch: dict[str, str] = {}

    for raw in bm.get("links") or []:
        u = (raw.get("url") or "").strip()
        host = _url_host(u)
        if not host or host in to_fetch:
            continue
        prev = cache.get(host)
        if not force and isinstance(prev, dict):
            if prev.get("dataUri"):
                continue
            if now_ts - int(prev.get("checkedAt") or 0) < 3 * 86400:
                continue
        to_fetch[host] = u

    if to_fetch:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            futs = [ex.submit(_fetch_single_favicon, u) for u in to_fetch.values()]
            for fut in concurrent.futures.as_completed(futs):
                try:
                    host, data_uri = fut.result()
                    if host:
                        cache[host] = {"dataUri": data_uri, "checkedAt": now_ts}
                except Exception:
                    pass
        _atomic_write_json(FAVICONS_FILE, cache)

    return get_links_view()


def load_ui_prefs() -> dict[str, Any]:
    doc = _read_json(UI_PREFS_FILE, None)
    if isinstance(doc, dict) and isinstance(doc.get("todayCards"), list) and len(doc["todayCards"]) > 0:
        return {"todayCards": doc["todayCards"]}
    return {"todayCards": [dict(c) for c in DEFAULT_TODAY_CARDS]}


def save_today_cards(cards: list[dict[str, Any]]) -> dict[str, Any]:
    cleaned: list[dict[str, Any]] = []
    seen: set[str] = set()
    allowed_builtins = {"seats", "card", "edu", "canvas", "loans", "courses", "inbox"}
    for c in cards or []:
        if not isinstance(c, dict):
            continue
        kind = str(c.get("kind") or "builtin").strip()
        cid = str(c.get("id") or "").strip()
        if kind == "builtin":
            if cid not in allowed_builtins or cid in seen:
                continue
            seen.add(cid)
            cleaned.append({"id": cid, "kind": "builtin"})
        elif kind == "url":
            url = str(c.get("url") or "").strip()
            title = str(c.get("title") or "").strip()
            if not title or not re.match(r"^https?://", url, re.I):
                continue
            key = cid or f"url_{uuid.uuid4().hex[:8]}"
            if key in seen:
                continue
            seen.add(key)
            cleaned.append({
                "id": key,
                "kind": "url",
                "title": title,
                "url": url,
                "sub": str(c.get("sub") or "").strip(),
            })
    if not cleaned:
        cleaned = [dict(c) for c in DEFAULT_TODAY_CARDS]
    doc = {"version": 1, "todayCards": cleaned}
    _atomic_write_json(UI_PREFS_FILE, doc)
    return {"todayCards": cleaned}


def get_links_view() -> dict[str, Any]:
    """Return unified, equal-status bookmarks grouped by user-editable categories."""
    baseline = _read_json(LINKS_BASELINE_FILE, {})
    bm = _load_bookmarks_doc()
    pinned_set = set(bm["pinnedUrls"])
    fav_cache = _load_favicons_cache()

    cat_meta: dict[str, dict[str, Any]] = {}
    group_order: list[str] = []
    for c in bm["categories"]:
        ctitle = (c.get("title") or "").strip()
        if not ctitle or ctitle in cat_meta:
            continue
        cat_meta[ctitle] = {
            "id": c.get("id") or f"cat_{ctitle}",
            "title": ctitle,
            "note": c.get("note") or "",
            "thirdParty": bool(c.get("thirdParty")),
        }
        group_order.append(ctitle)

    grouped: dict[str, list[dict[str, Any]]] = {}
    all_by_url: dict[str, dict[str, Any]] = {}
    default_grp = group_order[0] if group_order else "校园服务"

    for raw in bm["links"]:
        url = (raw.get("url") or "").strip()
        if not url:
            continue
        grp = (raw.get("group") or default_grp).strip() or default_grp
        if grp not in cat_meta:
            cat_meta[grp] = {"id": f"cat_{grp}", "title": grp, "note": "", "thirdParty": False}
            group_order.append(grp)
        meta = cat_meta[grp]
        host = _url_host(url)
        fav_entry = fav_cache.get(host) if host else None
        fav_uri = fav_entry.get("dataUri", "") if isinstance(fav_entry, dict) else ""
        entry = {
            "id": raw.get("id") or f"lk_{url}",
            "name": raw.get("name") or "",
            "description": raw.get("description") or "",
            "url": url,
            "openUrl": raw.get("openUrl") or url,
            "isTemplate": bool(raw.get("isTemplate")),
            "keywords": raw.get("keywords") or "",
            "pinned": url in pinned_set,
            "thirdParty": bool(raw.get("thirdParty")) or bool(meta.get("thirdParty")) or _is_third_party_url(url),
            "intranet": bool(raw.get("intranet")) or _is_intranet_url(url),
            "groupTitle": grp,
            "favicon": fav_uri,
        }
        grouped.setdefault(grp, []).append(entry)
        all_by_url[url] = entry

    categories_out: list[dict[str, Any]] = []
    all_categories_out: list[dict[str, Any]] = []
    for grp in group_order:
        items = grouped.get(grp) or []
        meta = cat_meta[grp]
        all_categories_out.append({
            "id": meta["id"],
            "title": grp,
            "note": meta["note"],
            "thirdParty": meta["thirdParty"],
            "count": len(items),
        })
        if items or meta["id"].startswith("cat_"):
            categories_out.append({
                "id": meta["id"],
                "title": grp,
                "note": meta["note"],
                "thirdParty": meta["thirdParty"],
                "items": items,
            })

    pinned_items = [all_by_url[u] for u in bm["pinnedUrls"] if u in all_by_url]

    return {
        "authEntry": baseline.get("auth") or {"name": "同济大学统一认证", "url": "https://iam.tongji.edu.cn"},
        "totalCount": len(all_by_url),
        "pinned": pinned_items,
        "categories": categories_out,
        "allCategories": all_categories_out,
    }


def add_bookmark(name: str, url: str, description: str = "", group: str = "", pin: bool = True) -> dict[str, Any]:
    name = name.strip()
    url = url.strip()
    if not name:
        raise ValueError("网址名称不能为空")
    if not re.match(r"^https?://", url, re.I):
        raise ValueError("网址需以 http:// 或 https:// 开头")
    bm = _load_bookmarks_doc()
    if any((x.get("url") or "").strip() == url for x in bm["links"]):
        raise ValueError("该网址已存在")
    default_grp = bm["categories"][0]["title"] if bm.get("categories") else "校园服务"
    target_grp = group.strip() or default_grp
    _ensure_category_in_doc(bm, target_grp)
    item = {
        "id": f"lk_{uuid.uuid4().hex[:10]}",
        "name": name,
        "url": url,
        "description": description.strip() or "常用网址",
        "group": target_grp,
        "thirdParty": _is_third_party_url(url) or target_grp == "第三方工具",
        "intranet": _is_intranet_url(url),
        "createdAt": dt.datetime.now().isoformat(timespec="seconds"),
    }
    bm["links"].insert(0, item)
    if pin and url not in bm["pinnedUrls"]:
        bm["pinnedUrls"].insert(0, url)
    _atomic_write_json(BOOKMARKS_FILE, bm)
    return get_links_view()


def update_bookmark(
    item_id: str,
    url: str,
    name: str,
    new_url: str,
    description: str = "",
    group: str = "",
    pin: bool | None = None,
) -> dict[str, Any]:
    name = name.strip()
    new_url = new_url.strip()
    old_url = url.strip()
    if not name:
        raise ValueError("网址名称不能为空")
    if not re.match(r"^https?://", new_url, re.I):
        raise ValueError("网址需以 http:// 或 https:// 开头")

    bm = _load_bookmarks_doc()
    target_idx = -1
    for idx, x in enumerate(bm["links"]):
        if (item_id and x.get("id") == item_id) or (old_url and (x.get("url") or "").strip() == old_url):
            target_idx = idx
            break
    if target_idx < 0:
        raise ValueError("未找到要修改的网址")

    for idx, x in enumerate(bm["links"]):
        if idx != target_idx and (x.get("url") or "").strip() == new_url:
            raise ValueError("目标链接已存在于其他条目中")

    entry = bm["links"][target_idx]
    prev_url = (entry.get("url") or "").strip()
    default_grp = bm["categories"][0]["title"] if bm.get("categories") else "校园服务"
    target_grp = group.strip() or (entry.get("group") or default_grp)
    _ensure_category_in_doc(bm, target_grp)

    entry["name"] = name
    entry["url"] = new_url
    if not entry.get("isTemplate"):
        entry["openUrl"] = new_url
    entry["description"] = description.strip()
    entry["group"] = target_grp
    entry["thirdParty"] = _is_third_party_url(new_url) or target_grp == "第三方工具"
    entry["intranet"] = _is_intranet_url(new_url)

    pinned = list(bm.get("pinnedUrls") or [])
    if prev_url != new_url and prev_url in pinned:
        pinned = [new_url if u == prev_url else u for u in pinned]
    if pin is True and new_url not in pinned:
        pinned.insert(0, new_url)
    elif pin is False:
        pinned = [u for u in pinned if u != new_url]
    bm["pinnedUrls"] = list(dict.fromkeys(pinned))

    _atomic_write_json(BOOKMARKS_FILE, bm)
    return get_links_view()


def manage_link_categories(
    action: str,
    title: str = "",
    new_title: str = "",
    category_id: str = "",
    target_group: str = "",
    direction: str = "",
) -> dict[str, Any]:
    bm = _load_bookmarks_doc()
    cats: list[dict[str, Any]] = bm.setdefault("categories", [])
    act = (action or "").strip().lower()
    title = title.strip()
    new_title = new_title.strip()

    def _find_idx() -> int:
        for i, c in enumerate(cats):
            if (category_id and c.get("id") == category_id) or (title and (c.get("title") or "").strip() == title):
                return i
        return -1

    if act == "add":
        if not title:
            raise ValueError("分类名称不能为空")
        if any((c.get("title") or "").strip() == title for c in cats):
            raise ValueError(f"分类「{title}」已存在")
        cats.append({
            "id": f"cat_{uuid.uuid4().hex[:8]}",
            "title": title,
            "note": "",
            "thirdParty": False,
        })
    elif act == "rename":
        idx = _find_idx()
        if idx < 0:
            raise ValueError("未找到要重命名的分类")
        if not new_title:
            raise ValueError("新分类名称不能为空")
        if any(i != idx and (c.get("title") or "").strip() == new_title for i, c in enumerate(cats)):
            raise ValueError(f"分类「{new_title}」已存在")
        old_title = (cats[idx].get("title") or "").strip()
        cats[idx]["title"] = new_title
        for x in bm["links"]:
            if (x.get("group") or "").strip() == old_title:
                x["group"] = new_title
    elif act == "delete":
        if len(cats) <= 1:
            raise ValueError("至少需要保留 1 个分类")
        idx = _find_idx()
        if idx < 0:
            raise ValueError("未找到要删除的分类")
        removed_title = (cats[idx].get("title") or "").strip()
        cats.pop(idx)
        fallback_grp = target_group.strip()
        if not fallback_grp or fallback_grp == removed_title or not any((c.get("title") or "").strip() == fallback_grp for c in cats):
            fallback_grp = (cats[0].get("title") or "").strip()
        for x in bm["links"]:
            if (x.get("group") or "").strip() == removed_title:
                x["group"] = fallback_grp
    elif act == "move":
        idx = _find_idx()
        if idx < 0:
            raise ValueError("未找到要调整顺序的分类")
        delta = -1 if direction == "up" else 1
        swap_idx = idx + delta
        if 0 <= swap_idx < len(cats):
            cats[idx], cats[swap_idx] = cats[swap_idx], cats[idx]
    else:
        raise ValueError(f"不支持的分类操作：{action}")

    _atomic_write_json(BOOKMARKS_FILE, bm)
    return get_links_view()


def remove_bookmark(url: str, item_id: str = "") -> dict[str, Any]:
    url = url.strip()
    bm = _load_bookmarks_doc()
    bm["links"] = [
        x for x in bm["links"]
        if not ((item_id and x.get("id") == item_id) or (url and (x.get("url") or "").strip() == url))
    ]
    if url:
        bm["pinnedUrls"] = [u for u in bm["pinnedUrls"] if u != url]
    _atomic_write_json(BOOKMARKS_FILE, bm)
    return get_links_view()


def toggle_pin_bookmark(url: str) -> dict[str, Any]:
    url = url.strip()
    if not url:
        raise ValueError("缺少网址 URL")
    bm = _load_bookmarks_doc()
    if url in bm["pinnedUrls"]:
        bm["pinnedUrls"] = [u for u in bm["pinnedUrls"] if u != url]
    else:
        bm["pinnedUrls"].append(url)
    _atomic_write_json(BOOKMARKS_FILE, bm)
    return get_links_view()


def reorder_bookmarks(scope: str, ordered_urls: list[str], group_title: str = "") -> dict[str, Any]:
    """Reorder pinned bookmarks or bookmarks within a specific category."""
    scope = (scope or "").strip().lower()
    clean_urls: list[str] = []
    seen: set[str] = set()
    for u in ordered_urls or []:
        s = str(u or "").strip()
        if s and s not in seen:
            seen.add(s)
            clean_urls.append(s)
    if not clean_urls:
        return get_links_view()

    bm = _load_bookmarks_doc()
    if scope == "pinned":
        existing = list(bm.get("pinnedUrls") or [])
        existing_set = set(existing)
        new_pinned = [u for u in clean_urls if u in existing_set]
        new_set = set(new_pinned)
        for u in existing:
            if u not in new_set:
                new_pinned.append(u)
        bm["pinnedUrls"] = new_pinned
        _atomic_write_json(BOOKMARKS_FILE, bm)
        return get_links_view()

    if scope == "group":
        target_group = (group_title or "").strip()
        if not target_group:
            raise ValueError("缺少分类名称")
        default_grp = (bm["categories"][0].get("title") if bm.get("categories") else None) or "校园服务"
        links = list(bm.get("links") or [])
        slot_indices: list[int] = []
        group_items: list[dict[str, Any]] = []
        for idx, raw in enumerate(links):
            grp = (raw.get("group") or default_grp).strip() or default_grp
            if grp == target_group:
                slot_indices.append(idx)
                group_items.append(raw)
        if not group_items:
            return get_links_view()
        rank = {u: i for i, u in enumerate(clean_urls)}
        # Items present in ordered_urls come first in that exact order; others preserve relative order
        indexed = list(enumerate(group_items))
        indexed.sort(key=lambda pair: (0, rank[pair[1].get("url", "")]) if pair[1].get("url", "") in rank else (1, pair[0]))
        for slot_idx, (_, item) in zip(slot_indices, indexed):
            links[slot_idx] = item
        bm["links"] = links
        _atomic_write_json(BOOKMARKS_FILE, bm)
        return get_links_view()

    raise ValueError(f"不支持的排序范围: {scope}")


# ---------- Campus Live Cache & Queries ----------

def _empty_campus_cache() -> dict[str, Any]:
    return {
        "updatedAt": None,
        "auth": {"loggedIn": False, "updatedAt": None, "services": {}},
        "term": None,
        "timetable": [],
        "notices": [],
        "courses": [],
        "upcoming": [],
        "loans": [],
        "seats": None,
        "card": None,
        "errors": {},
    }


def load_campus_state(local_units: list[dict[str, Any]]) -> dict[str, Any]:
    cache = _read_json(CAMPUS_CACHE_FILE, None)
    if not isinstance(cache, dict):
        cache = _empty_campus_cache()
    else:
        base = _empty_campus_cache()
        base.update(cache)
        cache = base

    # Check quick session file presence without blocking on network
    sess = _read_json(TONGJI_STATE_DIR / "session.json", {})
    cookie_cnt = len(sess.get("cookies") or []) if isinstance(sess, dict) else 0
    cache.setdefault("auth", {})
    cache["auth"]["hasLocalSession"] = cookie_cnt > 0
    cache["auth"]["cookieCount"] = cookie_cnt
    if sess.get("updatedAt") and not cache["auth"].get("updatedAt"):
        cache["auth"]["updatedAt"] = sess.get("updatedAt")

    # Compute today's lessons from cached timetable
    now_sh = dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))
    today_weekday = now_sh.isoweekday()  # 1 = Mon .. 7 = Sun
    term = cache.get("term") or {}
    cur_week = term.get("week")

    # Recompute current week dynamically if term.startDate is present
    if term.get("startDate"):
        try:
            start_d = dt.date.fromisoformat(str(term["startDate"])[:10])
            delta_days = (now_sh.date() - start_d).days
            if delta_days >= 0:
                calc_week = delta_days // 7 + 1
                if not cur_week:
                    cur_week = calc_week
        except ValueError:
            pass

    today_lessons = []
    for les in cache.get("timetable") or []:
        if les.get("weekday") != today_weekday:
            continue
        weeks = les.get("weeks") or []
        if cur_week and weeks and cur_week not in weeks:
            continue
        today_lessons.append(les)
    today_lessons.sort(key=lambda x: (x.get("startUnit") or 99, x.get("endUnit") or 99))

    # Decorate Canvas courses & upcoming DDLs with linked local 10 课程 Courses directories (1-to-many)
    course_map = _match_courses_to_units(cache.get("courses") or [], local_units)
    courses_enriched = []
    for c in cache.get("courses") or []:
        cid = str(c.get("id") or "")
        linked_list = course_map.get(cid) or []
        courses_enriched.append({
            **c,
            "linkedUnits": linked_list,
            "linkedUnit": linked_list[0] if linked_list else "",
        })

    upcoming_enriched = []
    for a in cache.get("upcoming") or []:
        cid = str(a.get("courseId") or "")
        linked_list = course_map.get(cid) or []
        upcoming_enriched.append({
            **a,
            "linkedUnits": linked_list,
            "linkedUnit": linked_list[0] if linked_list else "",
        })

    return {
        "todayIso": now_sh.date().isoformat(),
        "todayWeekday": today_weekday,
        "currentWeek": cur_week,
        "updatedAt": cache.get("updatedAt"),
        "auth": cache["auth"],
        "term": term if term else None,
        "todayLessons": today_lessons,
        "timetable": cache.get("timetable") or [],
        "notices": (cache.get("notices") or [])[:15],
        "courses": courses_enriched,
        "upcoming": upcoming_enriched,
        "loans": cache.get("loans") or [],
        "seats": cache.get("seats"),
        "card": cache.get("card"),
        "errors": cache.get("errors") or {},
        "links": get_links_view(),
    }


def _normalize_course_name(raw: str) -> str:
    s = re.sub(r"[\(\（\[【].*?[\)\）\]】]", " ", raw or "")
    s = re.sub(r"[A-Za-z0-9_\-]{5,}", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s or (raw or "").strip()


def _sanitize_folder_name(raw: str) -> str:
    cleaned = re.sub(r"[\\/:*?\"<>|\x00-\x1f]", "_", (raw or "").strip())
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .")
    return cleaned[:80] or "未命名课程"


def _normalize_course_link_list(raw: Any) -> list[str]:
    items = raw if isinstance(raw, list) else ([raw] if isinstance(raw, str) else [])
    out: list[str] = []
    seen: set[str] = set()
    for item in items:
        s = str(item or "").strip()
        if s and s not in seen:
            seen.add(s)
            out.append(s)
    return out


def _match_courses_to_units(courses: list[dict[str, Any]], local_units: list[dict[str, Any]]) -> dict[str, list[str]]:
    saved = _read_json(COURSE_LINKS_FILE, {})
    if not isinstance(saved, dict):
        saved = {}
    course_units = [u for u in local_units if u.get("group") == "10 课程 Courses"]
    unit_ids = {u["id"] for u in course_units}

    out: dict[str, list[str]] = {}
    for c in courses:
        cid = str(c.get("id") or "")
        if not cid:
            continue
        if cid in saved:
            saved_list = [u for u in _normalize_course_link_list(saved[cid]) if u in unit_ids]
            if saved_list:
                out[cid] = saved_list
                continue
        cname = str(c.get("name") or "").strip()
        short = _normalize_course_name(cname).lower()
        parts = [p.strip() for p in re.split(r"[与和及&/、,，\+\s]+", short) if len(p.strip()) >= 2]
        matched: list[str] = []
        for u in course_units:
            uname = str(u.get("name") or "").strip().lower()
            if not uname:
                continue
            if (
                uname == cname.lower()
                or (len(short) >= 2 and (short in uname or uname in short))
                or any(uname == p or (p in uname or uname in p) for p in parts)
            ):
                if u["id"] not in matched:
                    matched.append(u["id"])
        if matched:
            out[cid] = matched
    return out


def set_canvas_course_links(
    docs_root: pathlib.Path,
    course_id: int | str,
    target_unit_rels: list[str],
    create_missing: bool = False,
) -> list[str]:
    """Persist 1-to-many local folder associations for a Canvas course."""
    cid_str = str(course_id).strip()
    if not cid_str.isdigit():
        raise ValueError(f"非法的 Canvas 课程 ID: {course_id}")

    docs_resolved = docs_root.resolve()
    valid_rels: list[str] = []
    seen: set[str] = set()
    for rel in _normalize_course_link_list(target_unit_rels):
        unit_dir = (docs_resolved / rel).resolve()
        if not str(unit_dir).startswith(str(docs_resolved) + os.sep):
            raise ValueError(f"目标路径超出 Documents 目录：{rel}")
        if not unit_dir.is_dir():
            if create_missing:
                for sub in ("01 资料 Sources", "02 工作区 Workspace", "03 成品 Deliverables"):
                    (unit_dir / sub).mkdir(parents=True, exist_ok=True)
            else:
                continue
        rel_norm = str(unit_dir.relative_to(docs_resolved))
        if rel_norm not in seen:
            seen.add(rel_norm)
            valid_rels.append(rel_norm)

    saved_map = _read_json(COURSE_LINKS_FILE, {})
    if not isinstance(saved_map, dict):
        saved_map = {}
    if valid_rels:
        saved_map[cid_str] = valid_rels
    else:
        saved_map.pop(cid_str, None)
    _atomic_write_json(COURSE_LINKS_FILE, saved_map)
    return valid_rels


def refresh_fast_campus_data() -> dict[str, Any]:
    """Refresh HTTP-based campus data concurrently (auth status, timetable, notices, canvas courses & upcoming, library loans)."""
    cache = _read_json(CAMPUS_CACHE_FILE, None)
    if not isinstance(cache, dict):
        cache = _empty_campus_cache()

    tasks = {
        "auth": (["auth", "status"], 20),
        "timetable": (["education", "timetable"], 25),
        "notices": (["education", "notices", "--limit", "15"], 25),
        "courses": (["canvas", "courses"], 25),
        "upcoming": (["canvas", "upcoming", "--days", "14"], 35),
        "loans": (["library", "loans"], 25),
    }

    results: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futs = {k: pool.submit(run_engine, cmd, tmo) for k, (cmd, tmo) in tasks.items()}
        for k, fut in futs.items():
            try:
                results[k] = fut.result()
            except Exception as exc:
                results[k] = {"ok": False, "error": {"code": "ERR", "message": str(exc)}}

    errors: dict[str, str] = {}

    auth_res = results["auth"]
    if auth_res.get("ok"):
        adata = auth_res.get("data") or {}
        svcs = adata.get("services") or {}
        any_authed = any((v or {}).get("authenticated") is True for v in svcs.values())
        cache["auth"] = {
            "loggedIn": any_authed,
            "updatedAt": adata.get("updatedAt"),
            "cookieCount": adata.get("cookieCount", 0),
            "services": svcs,
        }
    else:
        errors["auth"] = (auth_res.get("error") or {}).get("message", "登录态检查失败")

    tt_res = results["timetable"]
    if tt_res.get("ok"):
        tdata = tt_res.get("data") or {}
        cache["term"] = tdata.get("term")
        cache["timetable"] = tdata.get("lessons") or []
    else:
        errors["education"] = (tt_res.get("error") or {}).get("message", "")

    nt_res = results["notices"]
    if nt_res.get("ok"):
        cache["notices"] = (nt_res.get("data") or {}).get("notices") or []

    cs_res = results["courses"]
    if cs_res.get("ok"):
        cache["courses"] = (cs_res.get("data") or {}).get("courses") or []
    else:
        errors["canvas"] = (cs_res.get("error") or {}).get("message", "")

    up_res = results["upcoming"]
    if up_res.get("ok"):
        cache["upcoming"] = (up_res.get("data") or {}).get("assignments") or []

    ln_res = results["loans"]
    if ln_res.get("ok"):
        cache["loans"] = (ln_res.get("data") or {}).get("loans") or []
    else:
        err_code = (ln_res.get("error") or {}).get("code")
        if err_code != "LOGIN_REQUIRED":
            errors["library"] = (ln_res.get("error") or {}).get("message", "")

    cache["errors"] = {k: v for k, v in errors.items() if v}
    cache["updatedAt"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime("%Y-%m-%d %H:%M:%S")
    _atomic_write_json(CAMPUS_CACHE_FILE, cache)
    return cache


def _bg_login_worker(service: str, timeout_sec: int) -> None:
    _atomic_write_json(
        LOGIN_STATUS_FILE,
        {
            "status": "running",
            "pid": os.getpid(),
            "service": service,
            "startedAt": time.time(),
            "message": "请在弹出的独立 Chrome 窗口中完成同济统一认证微信扫码...",
        },
    )
    res = run_engine(["auth", "login", "--service", service, "--timeout", str(timeout_sec)], timeout=timeout_sec + 25)
    if res.get("ok"):
        refresh_fast_campus_data()
        _atomic_write_json(
            LOGIN_STATUS_FILE,
            {
                "status": "done",
                "pid": 0,
                "service": service,
                "finishedAt": time.time(),
                "message": "统一认证登录成功！课表、Canvas 作业与借阅数据已同步。",
            },
        )
    else:
        err = res.get("error") or {}
        msg = f"{err.get('message') or '扫码登录未完成'}" + (f"（{err['hint']}）" if err.get("hint") else "")
        _atomic_write_json(
            LOGIN_STATUS_FILE,
            {
                "status": "error",
                "pid": 0,
                "service": service,
                "finishedAt": time.time(),
                "error": msg,
            },
        )


def start_campus_login_async(service: str = "core", timeout_sec: int = 240) -> dict[str, Any]:
    _ensure_data_dir()
    if service == "all":
        service = "core"
    cur = _read_json(LOGIN_STATUS_FILE, {})
    if isinstance(cur, dict) and cur.get("status") == "running":
        pid = int(cur.get("pid") or 0)
        started = float(cur.get("startedAt") or 0)
        if _pid_alive(pid) and (time.time() - started) < (timeout_sec + 30):
            return {
                "status": "running",
                "pid": pid,
                "message": "独立 Chrome 扫码窗口已在运行中，请切换到 Chrome 窗口微信扫码。",
            }

    _clear_dead_lock()
    init_doc = {
        "status": "running",
        "pid": 0,
        "service": service,
        "startedAt": time.time(),
        "message": "正在拉起独立 Chrome 扫码窗口，请用微信扫码...",
    }
    _atomic_write_json(LOGIN_STATUS_FILE, init_doc)

    bin_dir = str(PLUGIN_ROOT / "bin")
    code = (
        f"import sys; sys.path.insert(0, {bin_dir!r}); "
        f"import tongji_campus as tj; tj._bg_login_worker({service!r}, {int(timeout_sec)})"
    )
    proc = subprocess.Popen(
        [sys.executable, "-c", code],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    init_doc["pid"] = proc.pid
    _atomic_write_json(LOGIN_STATUS_FILE, init_doc)
    return init_doc


def poll_campus_login_status() -> dict[str, Any]:
    cur = _read_json(LOGIN_STATUS_FILE, {"status": "idle"})
    if not isinstance(cur, dict):
        return {"status": "idle"}
    if cur.get("status") == "running":
        pid = int(cur.get("pid") or 0)
        started = float(cur.get("startedAt") or 0)
        # 给后台进程 2 秒启动缓冲
        if pid > 0 and (time.time() - started) > 2.0 and not _pid_alive(pid):
            recheck = _read_json(LOGIN_STATUS_FILE, {})
            if isinstance(recheck, dict) and recheck.get("status") in ("done", "error"):
                return recheck
            err_doc = {
                "status": "error",
                "pid": 0,
                "finishedAt": time.time(),
                "error": "扫码窗口已关闭或进程已退出，请点击「扫码登录」重试。",
            }
            _atomic_write_json(LOGIN_STATUS_FILE, err_doc)
            return err_doc
    return cur


def cancel_campus_login() -> dict[str, Any]:
    cur = _read_json(LOGIN_STATUS_FILE, {})
    if isinstance(cur, dict):
        pid = int(cur.get("pid") or 0)
        if _pid_alive(pid):
            try:
                os.kill(pid, 15)
            except OSError:
                pass
    lock_doc = _read_json(TONGJI_STATE_DIR / "operation.lock", {})
    if isinstance(lock_doc, dict):
        lpid = int(lock_doc.get("pid") or 0)
        if _pid_alive(lpid):
            try:
                os.kill(lpid, 15)
            except OSError:
                pass
    try:
        (TONGJI_STATE_DIR / "operation.lock").unlink(missing_ok=True)
    except OSError:
        pass
    profile_str = str(TONGJI_STATE_DIR / "browser-profile")
    try:
        subprocess.run(["pkill", "-f", profile_str], capture_output=True, timeout=5)
    except Exception:
        pass
    idle_doc = {"status": "idle", "pid": 0, "finishedAt": time.time()}
    _atomic_write_json(LOGIN_STATUS_FILE, idle_doc)
    return idle_doc


def campus_login(service: str = "core", timeout_sec: int = 180) -> dict[str, Any]:
    if service == "all":
        service = "core"
    res = run_engine(["auth", "login", "--service", service, "--timeout", str(timeout_sec)], timeout=timeout_sec + 25)
    if res.get("ok"):
        refresh_fast_campus_data()
    return res


def campus_logout() -> dict[str, Any]:
    res = run_engine(["auth", "logout"], timeout=20)
    _atomic_write_json(CAMPUS_CACHE_FILE, _empty_campus_cache())
    return res


def query_seats(campus: str = "嘉定", floor: str = "", category: str = "normal") -> dict[str, Any]:
    cmd = ["seats", "free", "--campus", campus or "嘉定", "--category", category or "normal"]
    if floor.strip():
        cmd.extend(["--floor", floor.strip()])
    res = run_engine(cmd, timeout=75)
    if res.get("ok"):
        cache = _read_json(CAMPUS_CACHE_FILE, _empty_campus_cache())
        if not isinstance(cache, dict):
            cache = _empty_campus_cache()
        cache["seats"] = {
            **(res.get("data") or {}),
            "checkedAt": dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime("%H:%M:%S"),
        }
        _atomic_write_json(CAMPUS_CACHE_FILE, cache)
    return res


def query_card(include_transactions: bool = True) -> dict[str, Any]:
    cmd = ["card", "summary"]
    if not include_transactions:
        cmd.append("--no-transactions")
    res = run_engine(cmd, timeout=85)
    if not res.get("ok"):
        return res
    card_obj = {
        **(res.get("data") or {}),
        "checkedAtDisplay": dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime("%H:%M:%S"),
    }
    cache = _read_json(CAMPUS_CACHE_FILE, _empty_campus_cache())
    if not isinstance(cache, dict):
        cache = _empty_campus_cache()
    cache["card"] = card_obj
    _atomic_write_json(CAMPUS_CACHE_FILE, cache)
    return {"ok": True, "data": card_obj}


def search_library(query: str, field: str = "keyword", limit: int = 10) -> dict[str, Any]:
    return run_engine(["library", "search", "--query", query, "--field", field, "--limit", str(limit)], timeout=25)


def get_library_holdings(record_id: str) -> dict[str, Any]:
    return run_engine(["library", "holdings", "--id", str(record_id)], timeout=25)


def _format_shanghai_due(due_iso: str | None) -> str:
    if not due_iso:
        return "无截止时间"
    try:
        parsed = dt.datetime.fromisoformat(due_iso.replace("Z", "+00:00"))
        sh = parsed.astimezone(dt.timezone(dt.timedelta(hours=8)))
        return sh.strftime("%Y-%m-%d %H:%M")
    except Exception:
        return str(due_iso)


def _sanitize_canvas_filename(name: str) -> str:
    cleaned = re.sub(r"[\\/:*?\"<>|\x00-\x1f]", "_", (name or "unnamed").strip())
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:180] or "unnamed"


def preview_canvas_sync(
    docs_root: pathlib.Path,
    course_id: int | str,
    target_unit_rels: list[str] | None = None,
) -> dict[str, Any]:
    """Fetch Canvas assignments & files for a course and compare against target local directories."""
    cid_str = str(course_id).strip()
    if not cid_str.isdigit():
        raise ValueError(f"非法的 Canvas 课程 ID: {course_id}")

    docs_resolved = docs_root.resolve()
    rels = _normalize_course_link_list(target_unit_rels or [])
    existing_cw: dict[str, set[str]] = {}
    existing_asg: dict[str, set[str]] = {}
    for rel in rels:
        unit_dir = (docs_resolved / rel).resolve()
        if not str(unit_dir).startswith(str(docs_resolved) + os.sep):
            continue
        cw_dir = unit_dir / "01 资料 Sources" / "Canvas课件"
        asg_dir = unit_dir / "02 工作区 Workspace" / "Canvas作业说明"
        existing_cw[rel] = {p.name for p in cw_dir.iterdir() if p.is_file()} if cw_dir.is_dir() else set()
        existing_asg[rel] = {p.name for p in asg_dir.iterdir() if p.is_file()} if asg_dir.is_dir() else set()

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        f_asg = ex.submit(run_engine, ["canvas", "assignments", "--course", cid_str], 35)
        f_files = ex.submit(run_engine, ["canvas", "files", "--course", cid_str], 35)
        asg_res = f_asg.result()
        files_res = f_files.result()

    errors: list[str] = []
    new_files: list[dict[str, Any]] = []
    existing_files_cnt = 0
    if files_res.get("ok"):
        raw_files = (files_res.get("data") or {}).get("files") or []
        for f in raw_files:
            clean_name = _sanitize_canvas_filename(str(f.get("name") or ""))
            ext = pathlib.Path(clean_name).suffix.lower()
            size_bytes = int(f.get("size") or 0)
            if ext not in SAFE_CANVAS_EXTS or size_bytes > 45 * 1024 * 1024:
                continue
            in_dirs = [rel for rel in rels if clean_name in existing_cw.get(rel, set())]
            if rels and len(in_dirs) == len(rels):
                existing_files_cnt += 1
                continue
            new_files.append({
                "id": str(f.get("id") or ""),
                "name": clean_name,
                "sizeMb": round(size_bytes / (1024 * 1024), 2) if size_bytes else 0,
                "moduleName": str(f.get("moduleName") or ""),
                "existingIn": in_dirs,
            })
    else:
        err_msg = (files_res.get("error") or {}).get("message")
        if err_msg:
            errors.append(f"课件列表：{err_msg}")

    new_assignments: list[dict[str, Any]] = []
    existing_asg_cnt = 0
    if asg_res.get("ok"):
        raw_asgs = (asg_res.get("data") or {}).get("assignments") or []
        for a in raw_asgs:
            title = _sanitize_folder_name(a.get("title") or f"作业_{a.get('id')}")
            fname = f"{title}.md"
            in_dirs = [rel for rel in rels if fname in existing_asg.get(rel, set())]
            if rels and len(in_dirs) == len(rels):
                existing_asg_cnt += 1
                continue
            new_assignments.append({
                "id": str(a.get("id") or ""),
                "title": str(a.get("title") or title),
                "dueAt": _format_shanghai_due(a.get("dueAt")),
                "submitted": bool(a.get("submitted")),
                "existingIn": in_dirs,
            })
    else:
        err_msg = (asg_res.get("error") or {}).get("message")
        if err_msg:
            errors.append(f"作业列表：{err_msg}")

    return {
        "courseId": cid_str,
        "newFiles": new_files,
        "existingFilesCount": existing_files_cnt,
        "newAssignments": new_assignments,
        "existingAssignmentsCount": existing_asg_cnt,
        "errors": errors,
    }


def sync_canvas_course_to_docs(
    docs_root: pathlib.Path,
    course_id: int | str,
    course_name: str = "",
    target_unit_rel: str = "",
    target_unit_rels: list[str] | None = None,
    download_files: bool = True,
    file_routes: dict[str, list[str]] | None = None,
    assignment_routes: dict[str, list[str]] | None = None,
) -> dict[str, Any]:
    """Incrementally sync a Canvas course into one or more ~/Documents/10 课程 Courses/<课程> directories without overwriting any existing file."""
    cid_str = str(course_id).strip()
    if not cid_str.isdigit():
        raise ValueError(f"非法的 Canvas 课程 ID: {course_id}")

    docs_resolved = docs_root.resolve()
    courses_root = (docs_resolved / "10 课程 Courses").resolve()
    courses_root.mkdir(parents=True, exist_ok=True)

    saved_map = _read_json(COURSE_LINKS_FILE, {})
    if not isinstance(saved_map, dict):
        saved_map = {}

    requested_rels = _normalize_course_link_list(target_unit_rels or [])
    if not requested_rels and target_unit_rel.strip():
        requested_rels = [target_unit_rel.strip()]
    if not requested_rels and cid_str in saved_map:
        requested_rels = [
            rel for rel in _normalize_course_link_list(saved_map[cid_str])
            if (docs_resolved / rel).is_dir()
        ]

    resolved_dirs: list[pathlib.Path] = []
    seen_dirs: set[pathlib.Path] = set()
    for rel in requested_rels:
        unit_dir = (docs_resolved / rel).resolve()
        if not str(unit_dir).startswith(str(docs_resolved) + os.sep):
            raise ValueError(f"目标路径超出 Documents 目录：{rel}")
        if unit_dir not in seen_dirs:
            seen_dirs.add(unit_dir)
            resolved_dirs.append(unit_dir)

    if not resolved_dirs:
        folder_name = _sanitize_folder_name(_normalize_course_name(course_name) or course_name or f"Canvas_{cid_str}")
        resolved_dirs = [courses_root / folder_name]

    created_dirs: list[str] = []
    rel_units: list[str] = []
    rel_to_dir: dict[str, pathlib.Path] = {}
    today = dt.date.today().isoformat()

    for unit_dir in resolved_dirs:
        created_dir = not unit_dir.exists()
        for sub in ("01 资料 Sources", "02 工作区 Workspace", "03 成品 Deliverables"):
            (unit_dir / sub).mkdir(parents=True, exist_ok=True)

        readme_path = unit_dir / "README.md"
        if not readme_path.exists():
            readme_path.write_text(
                f"# {unit_dir.name}\n\n"
                f"- 创建日期：{today}\n"
                f"- 关联 Canvas 课程：{course_name or unit_dir.name} (`ID: {cid_str}`)\n"
                f"- 目录结构：`01 资料 Sources` / `02 工作区 Workspace` / `03 成品 Deliverables`\n",
                encoding="utf-8",
            )
        rel_u = str(unit_dir.relative_to(docs_resolved))
        rel_units.append(rel_u)
        rel_to_dir[rel_u] = unit_dir
        if created_dir:
            created_dirs.append(rel_u)

    saved_map[cid_str] = rel_units
    _atomic_write_json(COURSE_LINKS_FILE, saved_map)

    # 1. Fetch assignments once and write ONLY new assignment cards into routed target directories
    asg_res = run_engine(["canvas", "assignments", "--course", cid_str], timeout=35)
    new_assignments = 0
    skipped_assignments = 0
    total_assignments = 0
    if asg_res.get("ok"):
        assignments = (asg_res.get("data") or {}).get("assignments") or []
        total_assignments = len(assignments)
        if assignments:
            for a in assignments:
                aid_str = str(a.get("id") or "")
                if isinstance(assignment_routes, dict):
                    routed_rels = [r for r in (assignment_routes.get(aid_str) or []) if r in rel_to_dir]
                    if not routed_rels:
                        continue
                    dirs_for_asg = [rel_to_dir[r] for r in routed_rels]
                else:
                    dirs_for_asg = resolved_dirs
                title = _sanitize_folder_name(a.get("title") or f"作业_{aid_str}")
                due_str = _format_shanghai_due(a.get("dueAt"))
                status_str = "已提交" if a.get("submitted") else "未提交"
                pts = a.get("points")
                desc = (a.get("description") or "").strip() or "（Canvas 未附文字说明，请点击下方原链接查看附件或详情）"
                for unit_dir in dirs_for_asg:
                    asg_dir = unit_dir / "02 工作区 Workspace" / "Canvas作业说明"
                    asg_dir.mkdir(parents=True, exist_ok=True)
                    card_file = asg_dir / f"{title}.md"
                    if card_file.exists():
                        skipped_assignments += 1
                        continue
                    card_file.write_text(
                        f"# {a.get('title') or title}\n\n"
                        f"- **所属课程**：{course_name or unit_dir.name}\n"
                        f"- **截止时间**：{due_str}\n"
                        f"- **当前状态**：{status_str}" + (f"（满分 {pts}）" if pts is not None else "") + "\n"
                        f"- **Canvas 链接**：{a.get('htmlUrl') or f'https://canvas.tongji.edu.cn/courses/{cid_str}/assignments'}\n\n"
                        f"## 作业要求摘要\n\n{desc}\n",
                        encoding="utf-8",
                    )
                    new_assignments += 1

    # 2. Optionally sync newly uploaded courseware files into each target's 01 资料 Sources/Canvas课件
    file_sync_summaries: list[dict[str, Any]] = []
    if download_files:
        if isinstance(file_routes, dict):
            dir_to_file_ids: dict[str, list[str]] = {}
            for fid, target_list in file_routes.items():
                for r in target_list or []:
                    if r in rel_to_dir:
                        dir_to_file_ids.setdefault(r, []).append(str(fid))
            for rel_u, fids in dir_to_file_ids.items():
                if not fids:
                    continue
                cw_dir = rel_to_dir[rel_u] / "01 资料 Sources" / "Canvas课件"
                cmd = ["canvas", "sync-files", "--course", cid_str, "--dest", str(cw_dir), "--max-mb", "45", "--ids", ",".join(fids)]
                f_res = run_engine(cmd, timeout=120)
                if f_res.get("ok"):
                    file_sync_summaries.append({"unitRel": rel_u, **(f_res.get("data") or {})})
                else:
                    file_sync_summaries.append({"unitRel": rel_u, "error": (f_res.get("error") or {}).get("message", "课件同步失败")})
        else:
            for unit_dir in resolved_dirs:
                cw_dir = unit_dir / "01 资料 Sources" / "Canvas课件"
                f_res = run_engine(["canvas", "sync-files", "--course", cid_str, "--dest", str(cw_dir), "--max-mb", "45"], timeout=120)
                if f_res.get("ok"):
                    file_sync_summaries.append({"unitRel": str(unit_dir.relative_to(docs_resolved)), **(f_res.get("data") or {})})
                else:
                    file_sync_summaries.append({
                        "unitRel": str(unit_dir.relative_to(docs_resolved)),
                        "error": (f_res.get("error") or {}).get("message", "课件同步失败"),
                    })

    parts = [f"已同步至 {'、'.join(rel_units)}"]
    if created_dirs:
        parts.append(f"新建 {len(created_dirs)} 个三层课程目录")
    if total_assignments > 0:
        parts.append(f"新增 {new_assignments} 份作业说明" + (f"（保留已有 {skipped_assignments} 份不覆盖）" if skipped_assignments else ""))
    if file_sync_summaries:
        dl_total = sum(int(s.get("downloadedCount") or 0) for s in file_sync_summaries if "downloadedCount" in s)
        sk_total = sum(int(s.get("skippedExistingCount") or 0) for s in file_sync_summaries if "downloadedCount" in s)
        errs = [s["error"] for s in file_sync_summaries if s.get("error")]
        if any("downloadedCount" in s for s in file_sync_summaries):
            parts.append(f"新下载 {dl_total} 份课件" + (f"（跳过本地已有 {sk_total} 份）" if sk_total else ""))
        if errs:
            parts.append(f"课件提示：{errs[0]}")

    return {
        "unitRel": rel_units[0],
        "unitRels": rel_units,
        "createdDir": len(created_dirs) > 0,
        "createdDirs": created_dirs,
        "totalAssignments": total_assignments,
        "newAssignments": new_assignments,
        "skippedAssignments": skipped_assignments,
        "filesSync": file_sync_summaries[0] if len(file_sync_summaries) == 1 else file_sync_summaries,
        "message": " · ".join(parts),
    }
