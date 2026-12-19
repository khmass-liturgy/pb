"""수집 스크립트 공통 도구 — 요청 재시도·실패 원인 기록·stale 표시.

왜 따로 두는가
--------------
수집기들이 저마다 요청·재시도·실패 처리를 따로 짜 왔다. 그러다 보니
  · 실패 로그에 'HTTPError'처럼 예외 이름만 남아(HPAI, 2026-11-25부터 매일 실패)
    상태 코드도 응답 내용도 몰라 원인을 찾을 수 없었고,
  · 구글 뉴스가 잠깐 503을 낸 날(2026-12-16) 24개 검색을 쉬지 않고 연달아 보내
    한 번에 모두 실패했으며,
  · 실패하면 stale 표시를 파일에 써 놓고도 스크립트가 1로 끝나 커밋 단계가
    건너뛰어져, GitHub raw를 읽는 화면은 25일 묵은 자료를 '정상'으로 보여 줬다.
이 세 가지를 한곳에서 고친다. 새 수집기도 이 모듈을 쓰면 같은 방식으로 실패한다.

쓰는 법
-------
    from collector_common import request, mark_stale, FetchError
    r = request(session, "POST", url, json=body, label="WAHIS 이벤트 page 1")
    ...
    except Exception as e:
        mark_stale(OUT_PATH, e)
        sys.exit(1)

워크플로는 수집 단계를 continue-on-error로 돌리고, 커밋 단계는 항상 실행해
stale 표시를 반영한 뒤, 마지막 단계에서 다시 실패로 끝낸다(알림은 그대로 온다).
"""

from __future__ import annotations

import json
import re
import time
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

import requests

KST = timezone(timedelta(hours=9))

# 잠깐 지나가는 오류 — 다시 해 보면 되는 것들. 403·404·400 같은 나머지 4xx는
# 같은 요청을 다시 보내도 결과가 같으므로 곧바로 실패시켜 원인을 드러낸다.
RETRY_STATUS = {408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524}
MAX_RETRY_AFTER = 120   # Retry-After가 이보다 길면 기다리지 않는다(실행 시간 예측 가능하게)


class FetchError(RuntimeError):
    """요청 실패 — 상태 코드와 응답 앞부분을 담아 로그·stale_reason에 남긴다."""

    def __init__(self, label: str, status: int | None, detail: str):
        self.label, self.status, self.detail = label, status, detail
        code = f"HTTP {status}" if status else "요청 오류"
        super().__init__(f"{label}: {code} — {detail}" if detail else f"{label}: {code}")

    @property
    def transient(self) -> bool:
        return self.status is None or self.status in RETRY_STATUS


def snippet(text: str | bytes | None, limit: int = 200) -> str:
    """응답 본문을 한 줄로 줄인다 — HTML이면 태그를 걷어 내 사람이 읽을 부분만."""
    if not text:
        return ""
    if isinstance(text, bytes):
        text = text.decode("utf-8", "replace")
    text = re.sub(r"<(script|style)[\s\S]*?</\1>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:limit] + ("…" if len(text) > limit else "")


def _retry_after(resp: requests.Response) -> float | None:
    value = (resp.headers.get("Retry-After") or "").strip()
    if not value:
        return None
    if value.isdigit():
        return float(value)
    try:
        return max(0.0, (parsedate_to_datetime(value) - datetime.now(timezone.utc)).total_seconds())
    except Exception:
        return None


def request(session, method: str, url: str, *, label: str, attempts: int = 3,
            backoff: tuple[float, ...] = (5, 15), timeout: float = 60,
            show_body: bool = True, sleep=time.sleep, **kwargs) -> requests.Response:
    """재시도가 들어간 요청. 성공(2xx)한 응답을 돌려주고, 아니면 FetchError.

    - 일시 오류(RETRY_STATUS, 연결·시간 초과)만 backoff 간격으로 다시 시도한다.
      서버가 Retry-After를 주면 그만큼(최대 MAX_RETRY_AFTER초) 기다린다.
    - 그 밖의 4xx는 재시도 없이 바로 실패 — 다시 보내도 같고, 서버를 두드리면
      차단만 길어진다.
    - 로그에는 매 시도의 상태 코드와 응답 앞부분을 남긴다. 중계 서버처럼 주소·
      응답을 공개 로그에 남기면 안 되는 요청은 show_body=False와 별칭 label을 쓴다.
    """
    session = session or requests
    last: FetchError | None = None
    for attempt in range(1, attempts + 1):
        wait = backoff[min(attempt - 1, len(backoff) - 1)] if backoff else 0
        try:
            resp = session.request(method, url, timeout=timeout, **kwargs)
        except requests.RequestException as exc:
            detail = type(exc).__name__ if not show_body else f"{type(exc).__name__}: {snippet(str(exc), 160)}"
            last = FetchError(label, None, detail)
        else:
            if resp.ok:
                return resp
            detail = snippet(resp.text) if show_body else ""
            last = FetchError(label, resp.status_code, detail)
            ra = _retry_after(resp)
            if ra is not None and ra <= MAX_RETRY_AFTER:
                wait = max(wait, ra)
        print(f"  {label} 시도 {attempt}/{attempts} 실패: {last}")
        if not last.transient or attempt == attempts:
            break
        sleep(wait)
    raise last


def stale_key(reason) -> str:
    """'같은 실패'인지 가리는 열쇠. 응답 본문에는 시각·요청 번호처럼 매번 바뀌는 값이
    들어가므로(WAHIS 400 본문의 timestamp 등) 본문 대신 어느 요청이 어떤 상태로
    실패했는지만 본다. 그 밖의 오류는 날짜·시각과 긴 숫자를 지운 메시지로 비교한다."""
    if isinstance(reason, FetchError):
        return f"{reason.label}|{reason.status}"
    text = reason if isinstance(reason, str) else f"{type(reason).__name__}: {reason}"
    text = re.sub(r"\d{4}-\d{2}-\d{2}(?:[T ]\d{1,2}:\d{2}(?::[\d.]+)?)?", "#", text)
    return re.sub(r"\d{5,}", "#", text)[:200]


def mark_stale(path: Path, reason, indent: int = 2) -> bool:
    """이전 자료는 그대로 두고 stale 표시만 단다. 파일이 바뀌었으면 True.

    stale_since(처음 실패한 시각)는 실패가 이어지는 동안 바꾸지 않고, 이유가 같으면
    파일도 다시 쓰지 않는다 — 실패가 계속돼도 매일 커밋이 생기지 않게 하면서,
    화면은 '언제부터 수집이 안 되는지'를 알 수 있다.
    """
    path = Path(path)
    if not path.exists():
        print("  이전 데이터 없음 — 파일을 만들지 않음")
        return False
    try:
        prev = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"  이전 데이터를 읽지 못해 stale 표시 생략: {type(exc).__name__}")
        return False
    # 응답 본문은 실행 로그에만 남기고, 화면이 읽는 공개 JSON에는 어느 요청이 어떤 상태로
    # 실패했는지만 적는다(남의 서버 오류 페이지 내용을 자료 파일에 싣지 않는다).
    if isinstance(reason, FetchError):
        text = f"FetchError: {reason.label}: " + (f"HTTP {reason.status}" if reason.status else "요청 오류")
    else:
        text = reason if isinstance(reason, str) else f"{type(reason).__name__}: {reason}"
    text = text[:300]
    key = stale_key(reason)
    if prev.get("stale") and prev.get("stale_key") == key and prev.get("stale_since"):
        print(f"  ⚡ 이전 데이터 유지 (stale, {prev['stale_since']}부터 같은 이유)")
        return False
    prev["stale"] = True
    prev["stale_reason"] = text
    prev["stale_key"] = key
    if not prev.get("stale") or not prev.get("stale_since"):
        prev["stale_since"] = datetime.now(KST).strftime("%Y-%m-%d %H:%M KST")
    path.write_text(json.dumps(prev, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")
    print("  ⚡ 이전 데이터 유지 + stale 표시")
    return True
