#!/usr/bin/env python3
"""이번 달 Claude 사용량 모으기 → `ai_usage/latest.json`, 한도를 넘으면 `over`로 표시.

수집기들은 끝날 때 「CLAUDE_USAGE 모델=호출,입력,출력 …」 한 줄을 로그에 남긴다(scripts/claude_api.py).
이 스크립트가 하루 한 번 GitHub Actions 실행 로그에서 그 줄을 찾아 월별로 더한다. 요금은 토큰 수 × 공개 단가로 낸
**추정액**이며 실제 청구액은 Claude Console이 기준이다. 사이트 화면에서 부르는 AI(Cloud Functions — 최꼬꼬랑 대화,
관리자 초안, 부검 사진)는 여기에 잡히지 않는다.

알림은 ALERT_DIR에 이슈 내용(JSON)으로 써 두고, 워크플로가 GitHub 이슈로 올린다(저장소 주인에게 메일이 간다).

환경변수: GH_TOKEN(actions: read), GITHUB_REPOSITORY, AI_USAGE_LIMIT_USD(기본 3), ALERT_DIR, TEST_ALERT
"""

from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import claude_api
from collector_common import request

KST = timezone(timedelta(hours=9))
ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "ai_usage" / "latest.json"
API = "https://api.github.com"
LINE = re.compile(r"CLAUDE_USAGE (.+)")
PAIR = re.compile(r"(claude-[\w.-]+)=(\d+),(\d+),(\d+)")
LOOKBACK_DAYS = 3            # 하루 걸러도 빠지지 않게 며칠치를 다시 훑는다(이미 센 실행은 seen으로 건너뜀)
KEEP_MONTHS = 13


def ai_workflows() -> set[str]:
    """ANTHROPIC_API_KEY를 쓰는 워크플로 파일 — 새 수집기를 추가해도 저절로 잡힌다."""
    d = ROOT / ".github" / "workflows"
    return {str(p.relative_to(ROOT)) for p in d.glob("*.yml") if "secrets.ANTHROPIC_API_KEY" in p.read_text(encoding="utf-8")}


def parse_usage(log: str) -> dict[str, list[int]]:
    out: dict[str, list[int]] = {}
    for m in LINE.finditer(log):
        for model, *row in PAIR.findall(m.group(1)):
            cur = out.setdefault(model, [0, 0, 0])
            for i in range(3):
                cur[i] += int(row[i])
    return out


def add_run(data: dict, month: str, workflow: str, usage: dict[str, list[int]]) -> None:
    m = data["months"].setdefault(month, {"calls": 0, "input": 0, "output": 0, "usd": 0.0, "models": {}, "workflows": {}})
    for model, (n, tin, tout) in usage.items():
        usd = claude_api.cost(model, tin, tout)
        for box in (m, m["models"].setdefault(model, {"calls": 0, "input": 0, "output": 0, "usd": 0.0}),
                    m["workflows"].setdefault(workflow, {"calls": 0, "input": 0, "output": 0, "usd": 0.0})):
            box["calls"] += n
            box["input"] += tin
            box["output"] += tout
            box["usd"] = round(box["usd"] + usd, 6)


def judge(data: dict, limit: float, now: datetime) -> bool:
    """이번 달 합계가 한도를 넘었는지 표시한다. 이번 달에 처음 넘은 것이면 True."""
    month = now.strftime("%Y-%m")
    usd = data["months"].get(month, {}).get("usd", 0.0)
    before = (data.get("alert") or {}).get("month") == month
    data.update({"month": month, "usd": round(usd, 2), "limit_usd": limit, "over": usd > limit})
    if usd > limit and not before:
        data["alert"] = {"month": month, "at": now.strftime("%Y-%m-%d %H:%M KST"), "usd": round(usd, 2), "limit_usd": limit}
        return True
    return False


def write_alert(name: str, title: str, body: str) -> None:
    folder = Path(os.environ.get("ALERT_DIR") or "ai_alerts")
    folder.mkdir(parents=True, exist_ok=True)
    owner = os.environ.get("GITHUB_REPOSITORY_OWNER", "")
    (folder / f"{name}.json").write_text(json.dumps({"title": title, "body": (f"@{owner} " if owner else "") + body}, ensure_ascii=False), encoding="utf-8")
    print(f"알림: {title}")


def limit_alert(data: dict) -> tuple[str, str]:
    m = data["months"][data["month"]]
    rows = "\n".join(f"| {w} | {b['calls']:,} | {b['usd']:.2f}달러 |" for w, b in sorted(m["workflows"].items(), key=lambda x: -x[1]["usd"]))
    return (f"⚠️ Claude 사용량이 한 달 {data['limit_usd']:g}달러를 넘었습니다 ({data['month']}, 약 {m['usd']:.2f}달러)",
            f"{data['month']} 자동 수집 작업의 Claude 추정 요금이 약 {m['usd']:.2f}달러로, 정해 둔 한도 {data['limit_usd']:g}달러를 넘었습니다.\n\n"
            f"| 작업 | 호출 | 추정 요금 |\n|---|---|---|\n{rows}\n\n토큰 수에 공개 단가를 곱한 추정액이며, 실제 청구액은 Claude Console에서 확인하세요. 이 알림은 한 달에 한 번만 갑니다.")


def main() -> int:
    repo, token = os.environ["GITHUB_REPOSITORY"], os.environ["GH_TOKEN"]
    limit = float(os.environ.get("AI_USAGE_LIMIT_USD") or 3)
    now = datetime.now(KST)
    data = json.loads(OUT_PATH.read_text(encoding="utf-8")) if OUT_PATH.exists() else {}
    data.setdefault("months", {})
    seen: dict[str, str] = data.get("seen") or {}
    since = (now - timedelta(days=LOOKBACK_DAYS)).astimezone(timezone.utc)
    head = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    added = 0
    for wf in sorted(ai_workflows()):
        name = Path(wf).name
        runs = request(None, "GET", f"{API}/repos/{repo}/actions/workflows/{name}/runs", label=f"{name} 실행 목록", headers=head,
                       params={"per_page": 100, "status": "completed", "created": ">=" + since.strftime("%Y-%m-%dT%H:%M:%SZ")}).json()["workflow_runs"]
        for run in runs:
            rid = str(run["id"])
            if rid in seen:
                continue
            jobs = request(None, "GET", f"{API}/repos/{repo}/actions/runs/{rid}/jobs", label=f"{name} 작업 목록", headers=head).json()["jobs"]
            usage: dict[str, list[int]] = {}
            for job in jobs:
                if job.get("conclusion") == "skipped":
                    continue
                log = request(None, "GET", f"{API}/repos/{repo}/actions/jobs/{job['id']}/logs", label=f"{name} 로그", headers=head)
                for model, row in parse_usage(log.content.decode("utf-8", "replace")).items():
                    cur = usage.setdefault(model, [0, 0, 0])
                    for i in range(3):
                        cur[i] += row[i]
            when = datetime.fromisoformat(run["created_at"].replace("Z", "+00:00")).astimezone(KST)
            seen[rid] = when.strftime("%Y-%m-%d")
            if usage:
                add_run(data, when.strftime("%Y-%m"), name, usage)
                added += 1
    keep = (now - timedelta(days=LOOKBACK_DAYS + 4)).strftime("%Y-%m-%d")
    data["seen"] = {k: v for k, v in seen.items() if v >= keep}
    data["months"] = dict(sorted(data["months"].items())[-KEEP_MONTHS:])
    crossed = judge(data, limit, now)
    data["updated"] = now.strftime("%Y-%m-%d %H:%M KST")
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    m = data["months"].get(data["month"], {})
    print(f"{data['month']} 합계: {m.get('calls', 0)}번 · 약 ${m.get('usd', 0):.2f} / 한도 ${limit:g} (새로 센 실행 {added}개)")
    if crossed:
        write_alert("limit", *limit_alert(data))
    if os.environ.get("TEST_ALERT") == "true":
        write_alert("test", f"🔔 시험 알림 — Claude 사용량({data['month']}, 약 {data['usd']:.2f}달러 / 한도 {limit:g}달러)",
                    "알림이 메일로 잘 오는지 보는 시험입니다. 한도를 넘은 것이 아니니 닫으셔도 됩니다.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
