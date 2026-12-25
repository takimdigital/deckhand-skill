"""`dh accept` (locked doors, offline) and the gate/push fixes that came with it."""
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dhlib import accept, hooks, plan, state  # noqa: E402

PLAN = {"pages": [
    {"id": "home", "route": "/", "actions": [{"id": "o", "to": "api:POST /api/orders"}]},
    {"id": "account", "route": "/account", "auth": "user",
     "sections": [{"id": "s", "actions": [{"id": "m", "to": "api:GET /api/mine"}, {"id": "x", "to": "api:POST /api/auth/sign-out"}]}]},
    {"id": "login", "route": "/login", "sections": [{"id": "f", "slot": "login"}]},
]}


def serve(table):
    """table: path -> (status, headers, body)"""
    class H(BaseHTTPRequestHandler):
        def do_GET(self):
            code, headers, body = table.get(self.path, (404, {}, ""))
            self.send_response(code)
            for k, v in headers.items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body.encode())

        do_POST = do_GET

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


class Surface(unittest.TestCase):
    def test_private_pages_and_apis_come_from_the_plan(self):
        sf = accept.surface(PLAN)
        self.assertEqual(sf["pages"], ["/account"])
        self.assertEqual(sf["apis"], [("GET", "/api/mine")])      # the public order API and auth's own are not doors
        self.assertEqual(sf["login"], "/login")


class Doors(unittest.TestCase):
    def doors(self, table, local=True, sm=PLAN):
        srv, base = serve(table)
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        return {i["target"]: i["status"] for i in accept.locked_doors(base, accept.surface(sm), local)}

    def test_locked(self):
        got = self.doors({"/account": (307, {"Location": "/login"}, ""), "/api/mine": (401, {}, "")})
        self.assertEqual(got, {"/account": "pass", "GET /api/mine": "pass"})

    def test_open(self):
        got = self.doors({"/account": (200, {}, "<h1>orders</h1>"), "/api/mine": (200, {}, "[]")})
        self.assertEqual(got, {"/account": "fail", "GET /api/mine": "fail"})

    def test_a_locale_redirect_is_followed_to_its_end(self):
        got = self.doors({"/account": (307, {"Location": "/en/account"}, ""), "/en/account": (200, {}, "secret"),
                          "/api/mine": (403, {}, "")})
        self.assertEqual(got["/account"], "fail")

    def test_missing_is_not_locked_and_a_shell_goes_to_the_browser(self):
        got = self.doors({"/account": (200, {}, '<div id="root"></div>')})
        self.assertEqual(got, {"/account": "browser", "GET /api/mine": "unproven"})

    def test_no_write_reaches_a_live_url(self):
        sm = {"pages": [{"id": "a", "route": "/a", "auth": "user", "actions": [{"id": "d", "to": "api:DELETE /api/all"}]}]}
        got = self.doors({"/a": (401, {}, ""), "/api/all": (200, {}, "")}, local=False, sm=sm)
        self.assertEqual(got["DELETE /api/all"], "unproven")


class NoBrowser(unittest.TestCase):
    def test_a_form_without_a_runner_is_unproven_never_green(self):
        with tempfile.TemporaryDirectory() as d:
            items = accept.journeys(Path(d), "http://localhost:1", {"forms": [{"id": "f", "route": "/"}], "login": None}, [], True)
        self.assertEqual([i["status"] for i in items], ["unproven"])


class Gate(unittest.TestCase):
    def test_a_question_is_not_a_go_and_reopens_nothing(self):
        for q in ("ok?", "sure?", "go?", "ça marche?", "the plan looks good?", "تمام؟"):
            self.assertEqual(state.classify_quote(q), "change_request", q)
            self.assertTrue(state.is_hold(q), q)

    def test_quebec_and_plain_approvals(self):
        for q in ("c'est beau", "c'est correct", "go for it", "ok go", "approved"):
            self.assertEqual(state.classify_quote(q), "approve", q)


class Push(unittest.TestCase):
    def test_push_with_options_is_still_a_push(self):
        for c in ("git push", "git -C . push", 'git -C "my app" push origin main', "git -c a=b push"):
            self.assertTrue(hooks.GIT_PUSH.search(c), c)
        self.assertFalse(hooks.GIT_PUSH.search("git -C . status"))


class Plan(unittest.TestCase):
    def test_a_feature_without_done_is_an_error(self):
        sm = {"pages": [{"id": "h", "route": "/"}], "features": [{"id": "x", "pages": ["h"]}]}
        self.assertIn("E9", [e["code"] for e in plan.lint(Path("."), sm)["errors"]])


if __name__ == "__main__":
    unittest.main()
