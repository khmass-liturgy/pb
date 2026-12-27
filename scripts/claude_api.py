"""Claude 호출 한곳 — 기사 요약·선별·추출처럼 짧고 잦은 작업(Haiku)과, 모든 수집기의 사용량 세기.

왜 따로 두는가
--------------
뉴스 수집기마다 같은 요청 코드를 복사해 두어서 모델을 바꾸려면 다섯 곳을 고쳐야 했고,
얼마나 썼는지도 로그에 남지 않았다. 여기서 한 번에 바꾸고, 실행이 끝날 때 사용량을 한 줄로 적는다
(「CLAUDE_USAGE 모델=호출,입력,출력 …」 — scripts/sum_ai_usage.py가 실행 로그에서 이 줄을 모아 월별로 더한다).
Sonnet·Opus를 직접 부르는 수집기(논문·종계 월보·질병 브리핑)는 응답을 받은 뒤 count()만 부른다.

Haiku 5.5는 이전 Haiku 4.5와 세 가지가 다르다.
  · 답하기 전에 스스로 생각(thinking)하고 그 토큰도 max_tokens에 들어간다 → effort를 "low"로 두고 한도에 여유를 준다.
  · 같은 글이 약 30% 더 많은 토큰으로 세어진다 → 한도를 그만큼 늘린다.
  · 안전 분류기가 답을 거절할 수 있다(stop_reason "refusal", HTTP 200) → 서버 쪽 대체 모델이 없어 여기서 이전 모델로 한 번 더 부른다.
"""

from __future__ import annotations

import atexit
import threading

import requests

URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-haiku-5-5"
FALLBACK = "claude-haiku-4-5-20251001"          # 새 모델이 거절하거나 답이 잘렸을 때만
# 100만 토큰당 달러(입력, 출력) — 사용량 어림 계산용. 실제 청구액은 Claude Console이 기준이다
PRICE = {MODEL: (0.10, 0.50), FALLBACK: (1.00, 5.00), "claude-sonnet-5": (2.00, 10.00), "claude-sonnet-5-5": (2.00, 10.00),
         "claude-opus-5-5": (4.00, 20.00)}
PRICE_UNKNOWN = (4.00, 20.00)                   # 표에 없는 모델은 비싼 쪽으로 어림한다(적게 세는 것보다 낫다)
THINKING_ROOM = 2000                            # 생각 토큰 몫으로 더 주는 한도(쓴 만큼만 요금이 나간다. 1000은 기사 고르기에서 모자랐다)

_lock = threading.Lock()
_usage: dict[str, list[int]] = {}               # 모델 → [호출, 입력 토큰, 출력 토큰]


def body(model: str, prompt: str, max_tokens: int) -> dict:
    out = {"model": model, "max_tokens": max_tokens, "messages": [{"role": "user", "content": prompt}]}
    if model == MODEL:
        out["max_tokens"] = max_tokens * 2 + THINKING_ROOM
        out["output_config"] = {"effort": "low"}
    return out


def count(model: str, usage: dict | None) -> None:
    """응답의 usage를 더한다."""
    usage = usage or {}
    with _lock:
        row = _usage.setdefault(model, [0, 0, 0])
        row[0] += 1
        row[1] += int(usage.get("input_tokens") or 0)
        row[2] += int(usage.get("output_tokens") or 0)


def ask(prompt: str, api_key: str, max_tokens: int, timeout: float = 60) -> str | None:
    """답 글(앞뒤 공백 제거). 호출이 실패하면 None — 부르는 쪽이 이전 값·본문 발췌로 대신하거나 다음 실행에서 다시 한다."""
    headers = {"x-api-key": api_key, "anthropic-version": "2023-06-01", "content-type": "application/json"}
    for model in (MODEL, FALLBACK):
        resp = requests.post(URL, headers=headers, json=body(model, prompt, max_tokens), timeout=timeout)
        if not resp.ok:
            print(f"  Anthropic 응답 {resp.status_code} (model={model}): {resp.text[:160]}")
            if resp.status_code in (400, 404):  # 모델·요청 형식이 거부된 경우만 이전 모델로. 한도 초과·서버 오류는 다시 보내도 같다
                continue
            return None
        data = resp.json()
        count(model, data.get("usage"))
        stop = data.get("stop_reason")
        text = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text").strip()
        if model == MODEL and (stop in ("refusal", "max_tokens") or not text):
            why = (data.get("stop_details") or {}).get("category") if stop == "refusal" else ""
            print(f"  {model} 답 없음({stop}{' ' + str(why) if why else ''}) — 이전 모델로 한 번 더")
            continue
        return text or None
    return None


def cost(model: str, tin: int, tout: int) -> float:
    pin, pout = PRICE.get(model, PRICE_UNKNOWN)
    return (tin * pin + tout * pout) / 1e6


@atexit.register
def _report() -> None:
    if _usage:
        # 중괄호를 쓰지 않는다 — 여러 줄짜리 시크릿(서비스 계정 JSON)의 「{」 줄 때문에 GitHub가 로그의 모든 중괄호를 ***로 가린다
        print("CLAUDE_USAGE " + " ".join(f"{m}={n},{i},{o}" for m, (n, i, o) in _usage.items()), flush=True)
        for model, (n, tin, tout) in _usage.items():
            print(f"  {model} {n}번 · 입력 {tin:,} · 출력 {tout:,} 토큰 · 약 ${cost(model, tin, tout):.4f}", flush=True)
