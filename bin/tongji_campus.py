#!/usr/bin/env python3
"""Tongji Campus & Bookmark integration helper for study-hub.

All state, cookies, browser profile, cache, and custom bookmarks live strictly under
~/.gemini/antigravity/plugin_data/study-hub/ (mode 0700 / 0600), outside ~/Documents.
"""
from __future__ import annotations

import concurrent.futures
import datetime as dt
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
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

DEFAULT_PINNED_URLS = [
    "https://canvas.tongji.edu.cn",
    "https://1.tongji.edu.cn",
    "https://www.lib.tongji.edu.cn",
    "https://space.tongji.edu.cn/h5/#/home",
    "https://yikatong.tongji.edu.cn/",
    "https://look.tongji.edu.cn",
]

THIRD_PARTY_DOMAINS = ("yourtj.de", "f1justin.com", "xialing.icu")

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
            "group": "统一认证与直连入口",
            "thirdParty": _is_third_party_url(url),
            "intranet": _is_intranet_url(url),
        })
    return items


def _load_bookmarks_doc() -> dict[str, Any]:
    doc = _read_json(BOOKMARKS_FILE, None)
    if isinstance(doc, dict) and isinstance(doc.get("links"), list):
        return {
            "version": 2,
            "pinnedUrls": list(doc.get("pinnedUrls") or []),
            "links": list(doc.get("links") or []),
        }

    # Migrate v1 (hiddenUrls + customLinks) or initialize from baseline into a single equal list
    base_links = _build_initial_links_from_baseline()
    if isinstance(doc, dict):
        hidden_set = set(doc.get("hiddenUrls") or [])
        pinned_urls = list(doc.get("pinnedUrls") or DEFAULT_PINNED_URLS)
        custom_links = [
            {
                "id": x.get("id") or f"lk_{uuid.uuid4().hex[:10]}",
                "name": x.get("name") or "",
                "description": x.get("description") or "个人常用网址",
                "url": (x.get("url") or "").strip(),
                "keywords": x.get("keywords") or "",
                "group": (x.get("group") or "个人收藏").strip() or "个人收藏",
                "thirdParty": bool(x.get("thirdParty")) or _is_third_party_url(x.get("url") or ""),
                "intranet": bool(x.get("intranet")) or _is_intranet_url(x.get("url") or ""),
            }
            for x in (doc.get("customLinks") or [])
            if (x.get("url") or "").strip()
        ]
        merged = custom_links + [x for x in base_links if x["url"] not in hidden_set]
    else:
        pinned_urls = list(DEFAULT_PINNED_URLS)
        merged = base_links

    new_doc = {"version": 2, "pinnedUrls": pinned_urls, "links": merged}
    _atomic_write_json(BOOKMARKS_FILE, new_doc)
    return new_doc


def get_links_view() -> dict[str, Any]:
    """Return unified, equal-status bookmarks grouped by category."""
    baseline = _read_json(LINKS_BASELINE_FILE, {})
    bm = _load_bookmarks_doc()
    pinned_set = set(bm["pinnedUrls"])

    cat_notes: dict[str, tuple[str, str, bool]] = {
        "个人收藏": ("custom", "常用学习与日常网址", False),
    }
    group_order: list[str] = ["个人收藏"]
    for cat in baseline.get("categories") or []:
        ctitle = cat.get("title") or ""
        if ctitle and ctitle not in cat_notes:
            cat_notes[ctitle] = (cat.get("id") or ctitle, cat.get("note") or "", bool(cat.get("thirdParty")))
            group_order.append(ctitle)
    cat_notes["统一认证与直连入口"] = ("extra-direct", "统一认证总入口、OAuth 跳转及各子系统直达页", False)
    group_order.append("统一认证与直连入口")

    grouped: dict[str, list[dict[str, Any]]] = {}
    all_by_url: dict[str, dict[str, Any]] = {}

    for raw in bm["links"]:
        url = (raw.get("url") or "").strip()
        if not url:
            continue
        grp = (raw.get("group") or "个人收藏").strip() or "个人收藏"
        if grp not in group_order:
            group_order.append(grp)
        entry = {
            "id": raw.get("id") or f"lk_{url}",
            "name": raw.get("name") or "",
            "description": raw.get("description") or "",
            "url": url,
            "openUrl": raw.get("openUrl") or url,
            "isTemplate": bool(raw.get("isTemplate")),
            "keywords": raw.get("keywords") or "",
            "pinned": url in pinned_set,
            "thirdParty": bool(raw.get("thirdParty")) or _is_third_party_url(url),
            "intranet": bool(raw.get("intranet")) or _is_intranet_url(url),
            "groupTitle": grp,
        }
        grouped.setdefault(grp, []).append(entry)
        all_by_url[url] = entry

    categories_out: list[dict[str, Any]] = []
    for grp in group_order:
        items = grouped.get(grp)
        if not items:
            continue
        cid, note, third_party = cat_notes.get(grp, (f"grp-{grp}", "", False))
        categories_out.append({
            "id": cid,
            "title": grp,
            "note": note,
            "thirdParty": third_party,
            "items": items,
        })

    pinned_items = [all_by_url[u] for u in bm["pinnedUrls"] if u in all_by_url]

    return {
        "authEntry": baseline.get("auth") or {"name": "同济大学统一认证", "url": "https://iam.tongji.edu.cn"},
        "totalCount": len(all_by_url),
        "pinned": pinned_items,
        "categories": categories_out,
    }


def add_bookmark(name: str, url: str, description: str = "", group: str = "个人收藏", pin: bool = True) -> dict[str, Any]:
    name = name.strip()
    url = url.strip()
    if not name:
        raise ValueError("网址名称不能为空")
    if not re.match(r"^https?://", url, re.I):
        raise ValueError("网址需以 http:// 或 https:// 开头")
    bm = _load_bookmarks_doc()
    if any((x.get("url") or "").strip() == url for x in bm["links"]):
        raise ValueError("该网址已存在")
    item = {
        "id": f"lk_{uuid.uuid4().hex[:10]}",
        "name": name,
        "url": url,
        "description": description.strip() or "常用网址",
        "group": group.strip() or "个人收藏",
        "thirdParty": _is_third_party_url(url),
        "intranet": _is_intranet_url(url),
        "createdAt": dt.datetime.now().isoformat(timespec="seconds"),
    }
    bm["links"].insert(0, item)
    if pin and url not in bm["pinnedUrls"]:
        bm["pinnedUrls"].insert(0, url)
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

    # Decorate Canvas courses & upcoming DDLs with linked local 10 课程 Courses directories
    course_map = _match_courses_to_units(cache.get("courses") or [], local_units)
    courses_enriched = []
    for c in cache.get("courses") or []:
        cid = str(c.get("id") or "")
        courses_enriched.append({
            **c,
            "linkedUnit": course_map.get(cid, ""),
        })

    upcoming_enriched = []
    for a in cache.get("upcoming") or []:
        cid = str(a.get("courseId") or "")
        upcoming_enriched.append({
            **a,
            "linkedUnit": course_map.get(cid, ""),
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


def _match_courses_to_units(courses: list[dict[str, Any]], local_units: list[dict[str, Any]]) -> dict[str, str]:
    saved = _read_json(COURSE_LINKS_FILE, {})
    if not isinstance(saved, dict):
        saved = {}
    course_units = [u for u in local_units if u.get("group") == "10 课程 Courses"]
    unit_ids = {u["id"] for u in course_units}

    out: dict[str, str] = {}
    for c in courses:
        cid = str(c.get("id") or "")
        if not cid:
            continue
        if cid in saved and saved[cid] in unit_ids:
            out[cid] = saved[cid]
            continue
        cname = str(c.get("name") or "").strip()
        short = _normalize_course_name(cname).lower()
        for u in course_units:
            uname = str(u.get("name") or "").strip().lower()
            if not uname:
                continue
            if uname == cname.lower() or (len(short) >= 2 and (short in uname or uname in short)):
                out[cid] = u["id"]
                break
    return out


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
    bal_res = run_engine(["card", "balance"], timeout=75)
    if not bal_res.get("ok"):
        return bal_res
    tx_data = None
    if include_transactions:
        tx_res = run_engine(["card", "transactions"], timeout=75)
        if tx_res.get("ok"):
            tx_data = tx_res.get("data")
    card_obj = {
        **(bal_res.get("data") or {}),
        "transactions": tx_data,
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


def sync_canvas_course_to_docs(
    docs_root: pathlib.Path,
    course_id: int | str,
    course_name: str = "",
    target_unit_rel: str = "",
    download_files: bool = True,
) -> dict[str, Any]:
    """Incrementally sync a Canvas course into ~/Documents/10 课程 Courses/<课程> without overwriting any existing file."""
    cid_str = str(course_id).strip()
    if not cid_str.isdigit():
        raise ValueError(f"非法的 Canvas 课程 ID: {course_id}")

    # Resolve or create target course directory under 10 课程 Courses
    courses_root = (docs_root / "10 课程 Courses").resolve()
    courses_root.mkdir(parents=True, exist_ok=True)

    saved_map = _read_json(COURSE_LINKS_FILE, {})
    if not isinstance(saved_map, dict):
        saved_map = {}

    if target_unit_rel.strip():
        unit_dir = (docs_root / target_unit_rel.strip()).resolve()
        if not str(unit_dir).startswith(str(docs_root) + os.sep):
            raise ValueError("目标路径超出 Documents 目录")
    elif cid_str in saved_map and (docs_root / saved_map[cid_str]).is_dir():
        unit_dir = (docs_root / saved_map[cid_str]).resolve()
    else:
        folder_name = _sanitize_folder_name(_normalize_course_name(course_name) or course_name or f"Canvas_{cid_str}")
        unit_dir = courses_root / folder_name

    created_dir = not unit_dir.exists()
    for sub in ("01 资料 Sources", "02 工作区 Workspace", "03 成品 Deliverables"):
        (unit_dir / sub).mkdir(parents=True, exist_ok=True)

    readme_path = unit_dir / "README.md"
    if not readme_path.exists():
        today = dt.date.today().isoformat()
        readme_path.write_text(
            f"# {unit_dir.name}\n\n"
            f"- 创建日期：{today}\n"
            f"- 关联 Canvas 课程：{course_name or unit_dir.name} (`ID: {cid_str}`)\n"
            f"- 目录结构：`01 资料 Sources` / `02 工作区 Workspace` / `03 成品 Deliverables`\n",
            encoding="utf-8",
        )

    rel_unit = str(unit_dir.relative_to(docs_root))
    saved_map[cid_str] = rel_unit
    _atomic_write_json(COURSE_LINKS_FILE, saved_map)

    # 1. Fetch assignments and write ONLY new assignment cards (never overwrite existing notes)
    asg_res = run_engine(["canvas", "assignments", "--course", cid_str], timeout=35)
    new_assignments = 0
    skipped_assignments = 0
    total_assignments = 0
    if asg_res.get("ok"):
        assignments = (asg_res.get("data") or {}).get("assignments") or []
        total_assignments = len(assignments)
        if assignments:
            asg_dir = unit_dir / "02 工作区 Workspace" / "Canvas作业说明"
            asg_dir.mkdir(parents=True, exist_ok=True)
            for a in assignments:
                title = _sanitize_folder_name(a.get("title") or f"作业_{a.get('id')}")
                card_file = asg_dir / f"{title}.md"
                if card_file.exists():
                    skipped_assignments += 1
                    continue
                due_str = _format_shanghai_due(a.get("dueAt"))
                status_str = "已提交" if a.get("submitted") else "未提交"
                pts = a.get("points")
                desc = (a.get("description") or "").strip() or "（Canvas 未附文字说明，请点击下方原链接查看附件或详情）"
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

    # 2. Optionally sync newly uploaded courseware files into 01 资料 Sources/Canvas课件 (never overwrite)
    file_sync_summary = None
    if download_files:
        cw_dir = unit_dir / "01 资料 Sources" / "Canvas课件"
        f_res = run_engine(["canvas", "sync-files", "--course", cid_str, "--dest", str(cw_dir), "--max-mb", "45"], timeout=120)
        if f_res.get("ok"):
            file_sync_summary = f_res.get("data")
        else:
            file_sync_summary = {"error": (f_res.get("error") or {}).get("message", "课件同步失败")}

    parts = [f"已同步至 {rel_unit}"]
    if created_dir:
        parts.append("新建三层课程目录")
    if total_assignments > 0:
        parts.append(f"新增 {new_assignments} 份作业说明" + (f"（保留已有 {skipped_assignments} 份不覆盖）" if skipped_assignments else ""))
    if isinstance(file_sync_summary, dict):
        if "downloadedCount" in file_sync_summary:
            dl = file_sync_summary["downloadedCount"]
            sk = file_sync_summary.get("skippedExistingCount", 0)
            parts.append(f"新下载 {dl} 份课件" + (f"（跳过本地已有 {sk} 份）" if sk else ""))
        elif file_sync_summary.get("error"):
            parts.append(f"课件提示：{file_sync_summary['error']}")

    return {
        "unitRel": rel_unit,
        "createdDir": created_dir,
        "totalAssignments": total_assignments,
        "newAssignments": new_assignments,
        "skippedAssignments": skipped_assignments,
        "filesSync": file_sync_summary,
        "message": " · ".join(parts),
    }
