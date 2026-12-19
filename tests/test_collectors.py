"""수집기 공통 처리(collector_common)와 HPAI·배합사료·업계 소식 수집기의 실패 처리 시험.

네트워크 없이 돈다: python -m unittest tests/test_collectors.py -v
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))   # 수집 스크립트는 scripts/ 안에서 서로를 import 한다

import requests  # noqa: E402

import collector_common as cc  # noqa: E402
import fetch_feed_production as ff  # noqa: E402
import fetch_hpai_risk as hr  # noqa: E402
import fetch_industry_news as fin  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"


class FakeResponse:
    def __init__(self, status, text="", headers=None):
        self.status_code, self.text, self.headers = status, text, headers or {}

    @property
    def ok(self):
        return 200 <= self.status_code < 300

    @property
    def content(self):
        return self.text.encode("utf-8")

    def json(self):
        return json.loads(self.text)


class FakeSession:
    """정해 둔 응답(또는 예외)을 차례로 돌려주고, 몇 번 불렸는지 센다."""

    def __init__(self, *outcomes):
        self.outcomes, self.calls = list(outcomes), 0

    def request(self, method, url, timeout=None, **kw):
        self.calls += 1
        out = self.outcomes.pop(0)
        if isinstance(out, Exception):
            raise out
        return out


class RequestTests(unittest.TestCase):
    def setUp(self):
        self.waits = []

    def call(self, session, **kw):
        return cc.request(session, "GET", "https://example.test", label="시험", sleep=self.waits.append, **kw)

    def test_retries_transient_then_succeeds(self):
        s = FakeSession(FakeResponse(503, "busy"), requests.ConnectionError("reset"), FakeResponse(200, "{}"))
        self.assertEqual(self.call(s).status_code, 200)
        self.assertEqual(s.calls, 3)
        self.assertEqual(self.waits, [5, 15])

    def test_permanent_4xx_fails_fast_with_status_and_body(self):
        s = FakeSession(FakeResponse(403, "<html><body><h1>Access denied</h1></body></html>"))
        with self.assertRaises(cc.FetchError) as ctx:
            self.call(s)
        self.assertEqual(s.calls, 1)              # 403은 다시 보내도 같으므로 재시도하지 않는다
        self.assertEqual(ctx.exception.status, 403)
        self.assertIn("Access denied", str(ctx.exception))   # 로그에 원인이 남는다

    def test_retry_after_is_honoured_but_capped(self):
        s = FakeSession(FakeResponse(429, "", {"Retry-After": "30"}), FakeResponse(200, "{}"))
        self.call(s)
        self.assertEqual(self.waits, [30])
        s = FakeSession(FakeResponse(429, "", {"Retry-After": "3600"}), FakeResponse(200, "{}"))
        self.waits.clear()
        self.call(s)
        self.assertEqual(self.waits, [5])          # 너무 긴 Retry-After는 무시하고 기본 간격

    def test_hidden_body_for_private_endpoints(self):
        s = FakeSession(FakeResponse(500, "secret-relay-host error"))
        with self.assertRaises(cc.FetchError) as ctx:
            self.call(s, attempts=1, show_body=False)
        self.assertNotIn("secret", str(ctx.exception))


class MarkStaleTests(unittest.TestCase):
    def test_marks_once_and_keeps_first_failure_time(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "latest.json"
            p.write_text(json.dumps({"updated": "2026-11-24 16:00 KST", "overall": {"total": 5}}), encoding="utf-8")
            self.assertTrue(cc.mark_stale(p, "page 1: HTTP 403"))
            first = json.loads(p.read_text(encoding="utf-8"))
            self.assertTrue(first["stale"])
            self.assertEqual(first["overall"], {"total": 5})        # 자료는 그대로
            # 같은 이유로 또 실패 → 파일을 다시 쓰지 않는다(매일 커밋이 생기지 않게)
            self.assertFalse(cc.mark_stale(p, "page 1: HTTP 403"))
            # 이유가 바뀌면 이유만 바꾸고, 처음 실패한 시각은 유지
            self.assertTrue(cc.mark_stale(p, "page 1: HTTP 500"))
            again = json.loads(p.read_text(encoding="utf-8"))
            self.assertEqual(again["stale_since"], first["stale_since"])
            self.assertEqual(again["stale_reason"], "page 1: HTTP 500")

    def test_changing_response_body_is_still_the_same_failure(self):
        # WAHIS 400 본문에는 매번 다른 timestamp가 들어간다 — 그래도 같은 실패로 봐야 매일 커밋이 안 생긴다
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "latest.json"
            p.write_text("{}", encoding="utf-8")
            e1 = cc.FetchError("WAHIS 이벤트 page 1", 400, '{"timestamp":"2026-12-18T02:32:30"}')
            e2 = cc.FetchError("WAHIS 이벤트 page 1", 400, '{"timestamp":"2026-12-19T02:31:07"}')
            self.assertTrue(cc.mark_stale(p, e1))
            self.assertFalse(cc.mark_stale(p, e2))
            self.assertTrue(cc.mark_stale(p, cc.FetchError("WAHIS 이벤트 page 1", 503, "")))

    def test_response_body_stays_out_of_public_file(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "latest.json"
            p.write_text("{}", encoding="utf-8")
            cc.mark_stale(p, cc.FetchError("WAHIS 이벤트 page 1", 400, "internal host db-7 stack trace"))
            saved = json.loads(p.read_text(encoding="utf-8"))
            self.assertEqual(saved["stale_reason"], "FetchError: WAHIS 이벤트 page 1: HTTP 400")
            self.assertNotIn("db-7", p.read_text(encoding="utf-8"))

    def test_no_previous_file(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertFalse(cc.mark_stale(Path(d) / "none.json", "x"))


class HpaiShapeTests(unittest.TestCase):
    def test_rows_and_shape_change(self):
        self.assertEqual(hr.event_rows({"list": [1, 2]}, "p1"), [1, 2])
        with self.assertRaises(cc.FetchError) as ctx:
            hr.event_rows({"content": [], "totalElements": 0}, "p1")
        self.assertIn("content", str(ctx.exception))          # 바뀐 키 이름이 로그에 남는다

    def test_fetch_events_reports_http_status(self):
        s = FakeSession(*[FakeResponse(400, '{"message":"pageNumber must be zero based"}')])
        with self.assertRaises(cc.FetchError) as ctx:
            hr.fetch_events(s)
        self.assertEqual(ctx.exception.status, 400)
        self.assertIn("zero based", str(ctx.exception))


class HpaiBodyTests(unittest.TestCase):
    """2026-11-25부터 WAHIS가 모르는 필드를 400으로 거부해 HPAI 수집이 매일 실패했다."""

    class Recorder(FakeSession):
        def request(self, method, url, timeout=None, **kw):
            self.bodies = getattr(self, "bodies", []) + [kw.get("json")]
            return super().request(method, url, timeout=timeout, **kw)

    def test_current_body_has_no_rejected_fields(self):
        for f in ("searchText", "sortColName", "sortColOrder", "reportFilters"):
            self.assertNotIn(f, hr.EVENT_BODY)

    def test_drops_rejected_field_and_continues(self):
        orig = dict(hr.EVENT_BODY)
        hr.EVENT_BODY.clear()
        hr.EVENT_BODY.update({"sortColName": ""})
        self.addCleanup(lambda: (hr.EVENT_BODY.clear(), hr.EVENT_BODY.update(orig)))
        rejected = '{"statusCode":400,"errorMessage":"Unknown field \\"sortColName\\""}'
        row = {"disease": "High pathogenicity avian influenza viruses (poultry) (Inf. with)"}
        s = self.Recorder(FakeResponse(400, rejected), FakeResponse(200, json.dumps({"list": [row]})),
                          FakeResponse(200, json.dumps({"list": []})))
        events = hr.fetch_events(s)
        self.assertEqual(len(events), 1)
        self.assertIn("sortColName", s.bodies[0])
        self.assertNotIn("sortColName", s.bodies[1])     # 거부된 필드는 빼고
        self.assertNotIn("sortColName", s.bodies[2])     # 다음 페이지에도 계속 뺀다
        self.assertEqual(s.bodies[2]["pageNumber"], 2)


class FeedParseTests(unittest.TestCase):
    """PR #164 검토에서 지적된 두 가지를 실제 파일 형식으로 확인한다."""

    def check(self, name):
        content = (FIXTURES / name).read_bytes()
        month, rows = ff.parse_excel(content, 2026, 3)
        self.assertEqual(month, 3)
        self.assertEqual(rows["육계초기"][:4], [1001.0, 1002.0, 1003.0, None])
        # '-'로 적힌 칸은 0톤으로 읽는다(예전에는 ValueError로 전체 수집이 멈췄다)
        self.assertEqual(rows["산란말기(질소저감사료)"][1], 0.0)
        groups = ff.group_series(rows)
        self.assertIsNotNone(groups["layer_laying"][1])

    def test_xls_with_xlrd(self):
        # PR #164 검토는 xlrd Book을 with 문으로 열면 TypeError가 난다고 했지만, xlrd 2.x의
        # Book은 컨텍스트 관리자를 지원한다. 실제 .xls 파일이 그 경로로 읽히는지 확인한다.
        self.check("feed_sample.xls")

    def test_xlsx_with_openpyxl(self):
        self.check("feed_sample.xlsx")

    def test_unknown_text_names_the_cell(self):
        rows = [("조회년도", 2026, "조회월", 1)] + [(n, "확인중") + (None,) * 11 for n in ff.ALL_ROWS]
        with self.assertRaises(RuntimeError) as ctx:
            ff._parse_rows(rows, 2026, 1)
        self.assertIn("1월", str(ctx.exception))


class IndustrySearchTests(unittest.TestCase):
    RSS = """<rss><channel><item><title>계란 가격 상승 - 축산신문</title><source>축산신문</source>
    <link>https://news.google.com/x</link><pubDate>Thu, 18 Dec 2026 01:00:00 GMT</pubDate></item></channel></rss>"""

    def setUp(self):
        cc_sleep = []
        self.orig = fin.request

        def fake_request(session, method, url, **kw):
            kw["sleep"] = cc_sleep.append
            return self.orig(session, method, url, **kw)
        fin.request = fake_request

    def tearDown(self):
        fin.request = self.orig

    def test_one_failed_query_does_not_stop_the_rest(self):
        s = FakeSession(FakeResponse(503), FakeResponse(503), FakeResponse(200, self.RSS))
        found = []
        ok, errors = fin.run_searches([("계란", "계란 가격"), ("계란", "달걀 가격")], s,
                                      lambda g, it: found.append(it), gap=0)
        self.assertEqual(ok, 1)
        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0][1].status, 503)
        self.assertEqual(found[0]["title"], "계란 가격 상승")


if __name__ == "__main__":
    unittest.main()
