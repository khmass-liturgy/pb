"""수집기 공통 처리(collector_common)와 HPAI·배합사료·업계 소식 수집기의 실패 처리 시험.

네트워크 없이 돈다: python -m unittest tests/test_collectors.py -v
"""

import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))   # 수집 스크립트는 scripts/ 안에서 서로를 import 한다

import requests  # noqa: E402
from unittest import mock  # noqa: E402

import check_new_models as nm  # noqa: E402
import claude_api  # noqa: E402
import collector_common as cc  # noqa: E402
import fetch_feed_production as ff  # noqa: E402
import fetch_hpai_risk as hr  # noqa: E402
import fetch_industry_news as fin  # noqa: E402
import fetch_weather_news as wx  # noqa: E402
import sum_ai_usage as su  # noqa: E402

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


def _msg(text="답", stop="end_turn", thinking=True, **extra):
    content = ([{"type": "thinking", "thinking": ""}] if thinking else []) + ([{"type": "text", "text": text}] if text else [])
    return FakeResponse(200, json.dumps({"content": content, "stop_reason": stop, "usage": {"input_tokens": 100, "output_tokens": 20}, **extra}))


class ClaudeApiTests(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.dict(claude_api._usage, clear=True)
        patcher.start()
        self.addCleanup(patcher.stop)

    def ask(self, *outcomes):
        self.sent = []
        replies = list(outcomes)

        def post(url, headers=None, json=None, timeout=None):
            self.sent.append(json)
            return replies.pop(0)
        with mock.patch.object(claude_api.requests, "post", post):
            return claude_api.ask("질문", "key", 400)

    def test_new_model_gets_room_and_low_effort_and_thinking_is_skipped(self):
        self.assertEqual(self.ask(_msg(" 요약입니다. ")), "요약입니다.")
        self.assertEqual(self.sent[0]["model"], claude_api.MODEL)
        self.assertEqual(self.sent[0]["output_config"], {"effort": "low"})
        self.assertGreater(self.sent[0]["max_tokens"], 400)
        self.assertEqual(claude_api._usage, {claude_api.MODEL: [1, 100, 20]})

    def test_refusal_cut_off_and_rejected_request_fall_back_once(self):
        for first in (_msg("", "refusal", stop_details={"category": "bio"}), _msg("잘린", "max_tokens"), FakeResponse(400, "bad"), FakeResponse(404, "none")):
            self.assertEqual(self.ask(first, _msg("예비 답", thinking=False)), "예비 답")
            self.assertEqual([b["model"] for b in self.sent], [claude_api.MODEL, claude_api.FALLBACK])
            self.assertNotIn("output_config", self.sent[1])      # 이전 모델은 effort를 받지 않는다
            self.assertEqual(self.sent[1]["max_tokens"], 400)

    def test_server_error_does_not_fall_back(self):
        self.assertIsNone(self.ask(FakeResponse(529, "overloaded")))
        self.assertEqual(len(self.sent), 1)


class MergeFoundTests(unittest.TestCase):
    def test_article_found_again_keeps_summary_and_pick(self):
        saved = {"a": {"title": "A", "ts": "2026-12-26 09:00", "url": "https://x", "summary": "요약", "pick": {"keep": True}}, "b": {"title": "B"}}
        found = {"a": {"title": "A", "ts": "2026-12-26 09:00", "link": "g"}, "c": {"title": "C"}, "old": {"title": "O"}}
        out = fin.merge_found(saved, found, ["old"])
        self.assertEqual(out["a"], {**saved["a"], "link": "g"})
        self.assertEqual(sorted(out), ["a", "b", "c"])


class WeatherPickTests(unittest.TestCase):
    ITEMS = [{"title": f"기사 {n}", "source": f"매체{n}", "ts": "2026-12-27 09:00", "tags": [t]}
             for n, t in enumerate(["오늘 날씨", "오늘 날씨", "폭염·한파", "농업·축산 기상", "오늘 날씨"])]

    def items(self):
        return [dict(i) for i in self.ITEMS]

    def test_rule_order_mixes_groups(self):
        self.assertEqual(wx.pick_order(self.items(), None)[:3], [3, 2, 0])

    def test_model_order_first_then_rules_and_bad_numbers_ignored(self):
        with mock.patch.object(claude_api, "ask", return_value="[4, 99, 2, 4]"):
            self.assertEqual(wx.pick_order(self.items(), "key"), [4, 2, 3, 0, 1])
        with mock.patch.object(claude_api, "ask", return_value=None):
            self.assertEqual(wx.pick_order(self.items(), "key")[:3], [3, 2, 0])

    def test_unreadable_and_old_articles_are_replaced_and_only_needed_ones_read(self):
        res = {"기사 3": {"url": "u", "summary": ""}, "기사 2": {"old": True}}
        read = []

        def enrich(it, key):
            read.append(it["title"])
            return res.get(it["title"], {"url": "u", "summary": "요약"})
        with mock.patch.object(wx, "enrich", enrich):
            out = wx.choose(self.items(), None)
        self.assertEqual([i["title"] for i in out], ["기사 0", "기사 1", "기사 4"])
        with mock.patch.object(wx, "enrich", lambda it, key: read.append(it["title"]) or {"url": "u", "summary": "요약"}):
            read.clear()
            self.assertEqual(len(wx.choose(self.items(), None)), 3)
            self.assertEqual(len(read), 3)


class AiUsageTests(unittest.TestCase):
    def test_parse_adds_every_line_and_skips_broken_ones(self):
        out = io.StringIO()
        with mock.patch.dict(claude_api._usage, {"claude-haiku-5-5": [3, 1000, 200]}, clear=True), contextlib.redirect_stdout(out):
            claude_api._report()                                     # 실제로 찍는 형식 그대로 읽힌다
        self.assertNotRegex(out.getvalue(), r"[{}]")                 # 중괄호는 GitHub 로그에서 ***로 가려진다
        log = "2026-12-27T00:00:00Z " + out.getvalue() + "CLAUDE_USAGE broken\nCLAUDE_USAGE claude-haiku-5-5=1,10,5 claude-sonnet-5=1,100,50\n"
        self.assertEqual(su.parse_usage(log), {"claude-haiku-5-5": [4, 1010, 205], "claude-sonnet-5": [1, 100, 50]})

    def test_alert_once_a_month_when_over_limit(self):
        now = su.datetime(2026, 12, 20, 12, tzinfo=su.KST)
        data = {"months": {}}
        su.add_run(data, "2026-12", "fetch-x.yml", {"claude-sonnet-5": [1, 1_000_000, 100_000]})     # 2 + 1 = 3달러
        self.assertAlmostEqual(data["months"]["2026-12"]["usd"], 3.0)
        self.assertFalse(su.judge(data, 3, now))                     # 딱 3달러는 넘은 것이 아니다
        su.add_run(data, "2026-12", "fetch-x.yml", {"claude-haiku-5-5": [1, 1_000_000, 0]})
        self.assertTrue(su.judge(data, 3, now))
        self.assertTrue(data["over"])
        self.assertFalse(su.judge(data, 3, now))                     # 같은 달에는 다시 알리지 않는다
        self.assertFalse(su.judge(data, 3, su.datetime(2027, 1, 1, tzinfo=su.KST)))
        self.assertFalse(data["over"])

    def test_every_claude_workflow_is_watched(self):
        self.assertIn(".github/workflows/fetch-industry-news.yml", su.ai_workflows())
        self.assertNotIn(".github/workflows/fetch-market.yml", su.ai_workflows())


class NewModelTests(unittest.TestCase):
    MD = """# Pricing
## Model pricing

| Model | Base input tokens | 5m cache writes | Cache hits | Output tokens |
| :---- | :---- | :---- | :---- | :---- |
| Claude Mythos 5.2 ([limited availability](https://x)) | $8 / MTok | $10 / MTok | $0.20 / MTok<sup>1</sup> | $40 / MTok |
| Claude Opus 5 | $5 / MTok | $6 / MTok | $0.5 / MTok | $25 / MTok |
| Claude Opus 4.1 ([retired, except on Bedrock](https://x)) | $1 / MTok | $1 / MTok | $1 / MTok | $1 / MTok |
| Claude Sonnet 5 | $2 / MTok | $2.5 / MTok | $0.2 / MTok<sup>3</sup> | $10 / MTok |
| Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | $0.125 / MTok | $0.01 / MTok | $0.50 / MTok |
| Claude Haiku 5.5 (for prompts over 100,000 tokens) | $0.50 / MTok | $0.625 / MTok | $0.05 / MTok | $2.50 / MTok |

## Batch processing
| Claude Haiku 9 | $0.01 / MTok | $0.01 / MTok |
"""

    def test_parse(self):
        self.assertEqual(nm.parse_prices(self.MD), {"Claude Opus 5": [5, 25], "Claude Sonnet 5": [2, 10], "Claude Haiku 5.5": [0.1, 0.5]})

    @mock.patch.dict(nm.USED, {"Claude Opus 5": "시험"})     # 실제로 쓰는 모델이 바뀌어도 시험은 그대로
    def test_only_cheaper_news_is_reported(self):
        old = nm.parse_prices(self.MD)
        self.assertEqual(nm.news(old, old), [])
        self.assertEqual(nm.news(old, {**old, "Claude Fable 6": [9, 45]}), [])                  # 비싼 새 모델은 알리지 않는다
        got = nm.news(old, {**old, "Claude Haiku 6": [0.05, 0.25]})
        self.assertEqual([(i["name"], i["saves"][0]) for i in got], [("Claude Haiku 6", ("Claude Haiku 5.5", 50))])
        got = nm.news(old, {**old, "Claude Opus 5": [4, 20]})                                     # 쓰는 모델의 가격 인하
        self.assertEqual((got[0]["before"], got[0]["saves"]), ([5, 25], [("Claude Opus 5", 20)]))
        title, body = nm.alert_text(got)
        self.assertIn("Claude Opus 5", title)
        self.assertNotIn("$", body)                                                             # 이슈에서 $…$는 수식으로 바뀐다


if __name__ == "__main__":
    unittest.main()
