"""ACCEPT: prove the planned app WORKS, not only that its pages exist.

  dh accept [--url U]     also the `acceptance` row of `dh verify`

Everything comes from .deckhand/sitemap.json, so there is nothing to write twice:
  locked doors  every page with auth != public, and every API only those pages call, is asked for anonymously
  journeys      every planned form is filled and submitted in a real browser (success), submitted empty (refused),
                and submitted while its API answers 500 (the error state shows)
  features      e2e/features/<feature-id>.spec.mjs proves a feature's `done:` line (the project writes these)

Each item is pass | fail | unproven. Unproven is never shown as green. Writes (POST…, form submits) are only sent
to a server on this machine: against a live URL they stay untried.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urljoin, urlparse

from .util import SKILL, DhError, now, read_json, run as sh, write_json

LOCAL_HOSTS = ("localhost", "127.0.0.1", "::1", "0.0.0.0")
LOGIN_RX = re.compile(r"/(log-?in|sign-?in|sign-?up|auth|register|connexion|se-connecter)(/|$)", re.I)
# a client-rendered app answers every route with the same empty shell: only a browser can say who gets in
SHELL_RX = re.compile(r'<div id="(root|app|__next)">\s*</div>')
NEXT_REDIRECT = "__next-page-redirect"
PARAM_RX = re.compile(r"\[[^\]]+\]|\{[^}]+\}|:[A-Za-z_]\w*")
AUTH_API_RX = re.compile(r"^/api/auth(/|$)")             # the auth library's own endpoints answer anyone by design


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def _ask(url: str, method: str = "GET") -> tuple:
    """(status | None, Location, body) with no cookie and no redirect followed."""
    data = b"{}" if method in ("POST", "PUT", "PATCH") else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"Content-Type": "application/json"} if data is not None else {})
    try:
        with _OPENER.open(req, timeout=15) as r:
            return r.status, "", r.read(400_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location") or "", ""
    except Exception:  # noqa: BLE001 — no answer is the evidence
        return None, "", ""


def _api(value) -> tuple | None:
    """'api:POST /api/orders' or 'POST /api/orders' → ('POST', '/api/orders')."""
    v = str(value or "").strip()
    v = v[4:] if v.startswith("api:") else v
    m = re.match(r"^(GET|POST|PUT|PATCH|DELETE)\s+(/\S*)$", v)
    return (m.group(1), m.group(2)) if m else None


def _is_private(page: dict) -> bool:
    return (page.get("auth") or "public") != "public"


def surface(sm: dict) -> dict:
    """What the plan says must be locked, and which forms must work."""
    pages = {p.get("id"): p for p in sm.get("pages", []) or [] if p.get("route")}
    public, private = set(), set()

    def take(value, page):
        api = _api(value)
        if api:
            (private if _is_private(page) else public).add(api)

    for p in pages.values():
        for a in list(p.get("actions", []) or []) + [a for s in p.get("sections", []) or [] for a in s.get("actions", []) or []]:
            take(a.get("to"), p)
    forms = []
    for f in sm.get("forms", []) or []:
        page = pages.get(f.get("page"))
        if not page:
            continue
        take(f.get("submit"), page)
        forms.append({**f, "route": page["route"], "private": _is_private(page)})
    for f in sm.get("features", []) or []:
        on = [pages[i] for i in f.get("pages", []) or [] if i in pages]
        if on and all(_is_private(p) for p in on):
            private |= {a for a in map(_api, f.get("api", []) or []) if a}
        public |= {a for a in map(_api, f.get("public_api", []) or []) if a}     # webhooks and the like, said out loud
    login = next((p["route"] for p in pages.values()
                  if any(s.get("slot") == "login" for s in p.get("sections", []) or [])), None)
    return {
        "pages": sorted({p["route"] for p in pages.values() if _is_private(p)}),
        "apis": sorted(a for a in private - public if not AUTH_API_RX.search(a[1])),
        "forms": forms,
        "login": login,
    }


def _item(kind: str, target: str, status: str, detail: str) -> dict:
    return {"kind": kind, "target": target, "status": status, "detail": detail}


def _door(base: str, path: str, method: str, login: str | None) -> tuple:
    """(status, detail) for one anonymous request."""
    url = base + path
    for _ in range(4):
        code, loc, body = _ask(url, method)
        if code is None:
            return "unproven", "no answer"
        if code in (401, 403):
            return "pass", f"refused ({code})"
        if 300 <= code < 400 and loc:
            nxt = urljoin(url, loc)
            where = urlparse(nxt).path
            if LOGIN_RX.search(where) or (login and where == login):
                return "pass", f"sent to sign-in ({where})"
            url = nxt                                    # a locale or slash redirect: judge where it ends
            continue
        break
    else:
        return "unproven", "redirect loop"
    if 200 <= code < 300:
        if NEXT_REDIRECT in body:
            return "pass", "redirected while streaming"
        if method == "GET" and SHELL_RX.search(body):
            return "browser", "client-rendered shell"
        return "fail", f"an anonymous visitor got {code}: check the session on the server"
    if code in (400, 415, 422):
        return "fail", f"{code}: it read the request before asking who sends it (check the session first)"
    if code >= 500:
        return "fail", f"{code}: it crashed on an anonymous request"
    return "unproven", f"{code}: cannot tell a locked door from a missing one"


def locked_doors(base: str, sf: dict, local: bool) -> list:
    items = []
    for route in sf["pages"]:
        status, detail = _door(base, PARAM_RX.sub("deckhand-probe", route), "GET", sf["login"])
        items.append(_item("page", route, status, detail))
    for method, path in sf["apis"]:
        if method != "GET" and not local:
            items.append(_item("api", f"{method} {path}", "unproven", "writes are never sent to a live URL: run against this machine"))
            continue
        status, detail = _door(base, PARAM_RX.sub("deckhand-probe", path), method, sf["login"])
        items.append(_item("api", f"{method} {path}", "unproven" if status == "browser" else status, detail))
    return items


def _playwright(root: Path) -> bool:
    return (root / "node_modules" / "@playwright" / "test").is_dir()


def _walk(suite: dict, out: list) -> list:
    for spec in suite.get("specs", []) or []:
        for t in spec.get("tests", []) or []:
            out.append((spec.get("title", ""), spec.get("file", ""), t))
    for s in suite.get("suites", []) or []:
        _walk(s, out)
    return out


def _read_report(report: dict) -> list:
    items = []
    for suite in report.get("suites", []) or []:
        for title, file, t in _walk(suite, []):
            kind = "feature" if t.get("projectName") == "features" else "journey"
            target = f"{file}: {title}" if kind == "feature" else title
            last = (t.get("results") or [{}])[-1]
            if t.get("status") == "skipped" or last.get("status") == "skipped":
                why = next((a.get("description") for a in t.get("annotations", []) if a.get("type") == "skip" and a.get("description")), "skipped")
                items.append(_item(kind, target, "unproven", why))
            elif t.get("status") == "expected" and last.get("status") == "passed":
                items.append(_item(kind, target, "pass", "passed in the browser"))
            else:
                msg = re.sub(r"\x1b\[[0-9;]*m", "", str((last.get("error") or {}).get("message") or last.get("status") or "failed"))
                items.append(_item(kind, target, "fail", " ".join(msg.split())[:300]))
    for e in report.get("errors", []) or []:
        items.append(_item("journey", "runner", "fail", " ".join(str(e.get("message", "")).split())[:300]))
    return items


def journeys(root: Path, base: str, sf: dict, shells: list, local: bool) -> list:
    """Forms (and client-rendered private pages) in a real browser, plus the project's own feature tests."""
    features = root / "e2e" / "features"
    has_features = features.is_dir() and any(features.glob("*.spec.*"))
    if not local:
        return [_item("journey", f.get("id") or f["route"], "unproven", "forms are never submitted on a live URL: run against this machine")
                for f in sf["forms"]]
    if not (sf["forms"] or shells or has_features):
        return []
    if not _playwright(root):
        return [_item("journey", "browser", "unproven",
                      "no browser test runner: npm i -D @playwright/test && npx playwright install chromium")]
    work = root / ".deckhand" / "accept"
    work.mkdir(parents=True, exist_ok=True)
    for name in ("journeys.spec.mjs", "playwright.config.mjs"):
        shutil.copyfile(SKILL / "templates" / "accept" / name, work / name)
    out = work / "report.json"
    out.unlink(missing_ok=True)
    write_json(work / "plan.json", {"forms": sf["forms"], "login": sf["login"], "shells": shells})
    env = {"DH_BASE_URL": base, "DH_PLAN": str(work / "plan.json"), "PLAYWRIGHT_JSON_OUTPUT_NAME": str(out),
           "DH_FEATURES": "1" if has_features else ""}
    before = {k: os.environ.get(k) for k in env}
    os.environ.update(env)
    try:
        r = sh(["npx", "--no-install", "playwright", "test", "--config", str(work / "playwright.config.mjs")], cwd=root, timeout=900)
    finally:
        for k, v in before.items():
            os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v)
    report = read_json(out, None)
    shutil.rmtree(work / "results", ignore_errors=True)
    items = _read_report(report) if report else []
    if not items:
        items = [_item("journey", "runner", "fail", " ".join((r["err"] or r["out"] or "the browser run wrote no report").split())[-300:])]
    return items


def run(root: Path, url: str | None = None) -> dict:
    root = Path(root)
    sm = read_json(root / ".deckhand" / "sitemap.json", {}) or {}
    base = (url or (read_json(root / ".deckhand" / "dev.json", {}) or {}).get("url") or "").rstrip("/")
    sf = surface(sm)
    features = [f for f in sm.get("features", []) or [] if f.get("id")]
    nothing = not (sf["pages"] or sf["apis"] or sf["forms"] or (root / "e2e" / "features").is_dir())
    if nothing:
        return {"ok": True, "items": [], "unwritten": [], "summary": "nothing to prove: the plan has no form and nothing private"}
    if not base:
        raise DhError("NO_URL", "no running app to test (dh dev start, or --url)")
    local = (urlparse(base).hostname or "") in LOCAL_HOSTS
    doors = locked_doors(base, sf, local)
    shells = [i["target"] for i in doors if i["status"] == "browser" and not PARAM_RX.search(i["target"])]
    items = [i for i in doors if i["status"] != "browser"]
    items += [_item("page", i["target"], "unproven", "client-rendered route with a parameter")
              for i in doors if i["status"] == "browser" and i["target"] not in shells]
    items += journeys(root, base, sf, shells, local)
    proven = {p.name.split(".spec.")[0] for p in (root / "e2e" / "features").glob("*.spec.*")}
    unwritten = [{"id": f["id"], "done": f.get("done", "")} for f in features if f["id"] not in proven]
    count = {k: sum(1 for i in items if i["status"] == k) for k in ("pass", "fail", "unproven")}
    # on a live URL the untried writes are expected; on this machine an unproven item keeps the result red
    ok = not count["fail"] and (not local or not count["unproven"])
    res = {"ok": ok, "at": now(), "url": base, "items": items, "unwritten": unwritten,
           "summary": f"{count['pass']} proven · {count['fail']} failed · {count['unproven']} unproven"}
    write_json(root / ".deckhand" / "acceptance.json", res)
    md = ["# Acceptance", "", f"{'PASS' if ok else 'FAIL'} — {res['summary']} — {base}", "", "| what | target | result | detail |", "|---|---|---|---|"]
    md += [f"| {i['kind']} | {i['target']} | {i['status']} | {i['detail'].replace('|', '/')} |" for i in items]
    if unwritten:
        md += ["", "## Features with no test (check by hand, or write e2e/features/<id>.spec.mjs)", ""]
        md += [f"- **{f['id']}**: {f['done']}" for f in unwritten]
    (root / ".deckhand" / "ACCEPTANCE.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    return res
