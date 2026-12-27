#!/usr/bin/env python3
"""새 Claude 모델이나 가격 인하를 찾아 알린다 → `ai_usage/models.json` + 알림 파일(claude_alert).

Claude 공식 가격표(마크다운)를 하루 한 번 읽어 지난번에 본 표와 비교한다. 처음 보는 모델이거나 값이 내린 모델이
우리가 쓰는 모델(USED)보다 싸면 알린다. 처음 실행하는 날은 표를 기억만 한다. 모델을 저절로 바꾸지는 않는다 —
싼 모델이 같은 품질을 내는지는 바꾸기 전에 비교해야 한다.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from collector_common import request
from sum_ai_usage import write_alert

KST = timezone(timedelta(hours=9))
OUT_PATH = Path(__file__).resolve().parent.parent / "ai_usage" / "models.json"
PRICING_URL = "https://platform.claude.com/docs/en/about-claude/pricing.md"
PRICING_PAGE = "https://platform.claude.com/docs/en/about-claude/pricing"
# 지금 쓰는 모델 → 쓰는 곳. 모델을 바꾸면 여기도 고친다(functions 쪽 모델도 포함)
USED = {
    "Claude Haiku 5.5": "뉴스 요약·선별, AI 발생현황, 최꼬꼬랑 대화",
    "Claude Sonnet 5": "기술탐구 논문, 질병 주간 브리핑",
    "Claude Sonnet 5.5": "육용종계 월보 판독, 관리자 AI 초안, 유료 최꼬꼬 대화",
    "Claude Opus 5.6": "부검 사진 소견, 카드 그림 찾기, 월간지 글 읽기",
}


def parse_prices(md: str) -> dict[str, list[float]]:
    """「Model pricing」 표 → {모델 이름: [입력, 출력]} (100만 토큰당 달러). 길이별로 두 줄이면 첫 줄(짧은 글)을 쓴다."""
    out: dict[str, list[float]] = {}
    m = re.search(r"^## Model pricing\s*$(.*?)(?=^## |\Z)", md, flags=re.M | re.S)
    for line in (m.group(1) if m else "").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        name = re.match(r"Claude [A-Z][a-z]+ [\d.]+", cells[0])
        if not name or len(cells) < 3 or re.search(r"retired|limited availability", cells[0]):    # 못 쓰는 모델은 뺀다
            continue
        money = [re.search(r"\$([\d.]+)", c) for c in (cells[1], cells[-1])]
        if all(money):
            out.setdefault(name.group(0), [float(x.group(1)) for x in money])
    return out


def cheaper_than(price: list[float], prices: dict[str, list[float]]) -> list[tuple[str, int]]:
    """입력·출력이 모두 이 값보다 비싼 '쓰는 모델'과 절약률(%, 둘 중 작은 쪽)."""
    out = []
    for name in USED:
        cur = prices.get(name)
        if cur and price[0] < cur[0] and price[1] < cur[1]:
            out.append((name, round(100 * (1 - max(price[0] / cur[0], price[1] / cur[1])))))
    return out


def news(old: dict[str, list[float]], new: dict[str, list[float]]) -> list[dict]:
    out = []
    for name, price in new.items():
        before = old.get(name)
        if before and not (price[0] < before[0] or price[1] < before[1]):
            continue
        base = {**new, **({name: before} if before else {})}      # 쓰는 모델의 값이 내렸으면 예전 값과 비교한다
        saves = cheaper_than(price, base)
        if saves:
            out.append({"name": name, "price": price, "before": before, "saves": saves})
    return out


def alert_text(items: list[dict]) -> tuple[str, str]:
    title = "💡 더 싼 Claude 모델이 나왔습니다 — " + ", ".join(i["name"] for i in items)
    parts = []
    for i in items:
        head = (f"**{i['name']}** — 100만 토큰당 입력 {i['price'][0]:g}달러 · 출력 {i['price'][1]:g}달러"
                + (f" (이전 {i['before'][0]:g} · {i['before'][1]:g}달러에서 내림)" if i["before"] else " (새 모델)"))
        parts.append(head + "\n" + "\n".join(f"- 지금 쓰는 {n}보다 약 {p}% 쌉니다 — 쓰는 곳: {USED[n]}" for n, p in i["saves"]))
    return title, ("\n\n".join(parts) + f"\n\n가격표: {PRICING_PAGE}\n\n값이 싸도 품질이 다를 수 있어 저절로 바꾸지는 않습니다. "
                   "바꾸고 싶으면 Claude Code에 「새 모델로 비교해 보고 바꿔줘」라고 말씀하세요.")


def main() -> int:
    prices = parse_prices(request(None, "GET", PRICING_URL, label="Claude 가격표").text)
    if len(prices) < 5 or not set(USED) & set(prices):
        print(f"::error::가격표를 읽지 못했습니다(모델 {len(prices)}개) — 표 모양이 바뀌었는지 확인하세요")
        return 1
    data = json.loads(OUT_PATH.read_text(encoding="utf-8")) if OUT_PATH.exists() else {}
    old = data.get("models") or {}
    items = news(old, prices) if old else []
    print(f"가격표 모델 {len(prices)}개 · 알릴 것 {len(items)}건" + ("" if old else " (처음 실행 — 기억만 함)"))
    if items:
        write_alert("model", *alert_text(items))
    models = {**old, **prices}
    if models != old:
        OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUT_PATH.write_text(json.dumps({"updated": datetime.now(KST).strftime("%Y-%m-%d %H:%M KST"), "models": models}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
