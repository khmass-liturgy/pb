// ── ⏰ 수집 작업 정시 실행 (2026-12-08) ─────────────────────────────────────────
// GitHub Actions의 예약 실행(schedule)이 몇 시간씩 늦거나 아예 빠진다(2026-12: 평일 7회 예정인 브리핑 뉴스가
// 하루 1~2회, 08시 예정 뉴스가 13시에 실행). Cloud Scheduler는 정시에 돌므로 10분마다 깨어나 아래 표에서
// 지금 시각(KST)에 해당하는 작업을 GitHub API(workflow_dispatch)로 바로 실행시킨다. GitHub 예약은 그대로
// 두어 이 함수가 멈춰도 늦게나마 돌고, 같은 작업이 두 번 돌아도 수집 스크립트는 바뀐 것만 커밋하며
// 문자 발송(구독자별 lastSentAt)·AI 소식 자동 등록(하루 1건)은 중복 검사가 있다. 워크플로마다 concurrency로
// 동시 실행도 막는다.
// 표는 .github/workflows/*.yml 의 cron(UTC)을 KST로 옮긴 것 — cron을 바꾸면 여기도 같이 바꾼다.
// h = KST 시, m = 분, dow = 요일(0=일), dom = 날짜, mon = 월. (축산시세 텔레그램 알림 telegram-price-daily는 2026-12-12 소유자 요청으로 삭제.)
// 필요(소유자): 이 저장소의 Actions 「Read and write」 권한만 준 fine-grained 토큰을 Firebase 비밀값 GH_DISPATCH_TOKEN에 넣고
//   firebase functions:secrets:set GH_DISPATCH_TOKEN --project chicken-dx
//   firebase deploy --only functions:dispatchDataWorkflows,functions:runDataWorkflowNow --project chicken-dx
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

const GH_DISPATCH_TOKEN = defineSecret("GH_DISPATCH_TOKEN");
const GH_DISPATCH_REPO = "khmass-liturgy/pb";
const WF_PLAN = [
  { wf:"accumulate-price-history.yml", m:40, h:[9,14] },
  { wf:"fetch-animal-drug-news.yml", m:0, h:[7], dow:[5] },
  { wf:"fetch-briefing-news.yml", m:10, h:[7,9,11,13,15,17,19], dow:[1,2,3,4,5] },
  { wf:"fetch-briefing-news.yml", m:10, h:[8], dow:[0,6] },
  { wf:"fetch-broiler-breeder.yml", m:20, h:[11], dom:[3,4,5,6,7,8,9,10,11,12] },
  { wf:"fetch-broiler-price-today.yml", m:30, h:[15] },
  { wf:"fetch-egg-report.yml", m:0, h:[10] },
  { wf:"fetch-feed-production.yml", m:30, h:[10] },
  { wf:"fetch-grain-price.yml", m:0, h:[8], dow:[2,3,4,5,6] },
  { wf:"fetch-grain-quality.yml", m:40, h:[6], dom:[2,5,8,11,14,17,20,23,26,29] },
  { wf:"fetch-h5n1-human.yml", m:30, h:[10], dow:[1] },
  { wf:"fetch-hpai-kr.yml", m:40, h:[8,12,17,21] },
  { wf:"fetch-hpai-risk.yml", m:30, h:[8] },
  { wf:"fetch-import-stats.yml", m:20, h:[10], dow:[2] },
  { wf:"fetch-industry-news.yml", m:30, h:[7] },
  { wf:"fetch-jungchu-price.yml", m:10, h:[9] },
  { wf:"fetch-layer-stats.yml", m:0, h:[10], dom:[25], mon:[1,4,7,10] },
  { wf:"fetch-layer-stats.yml", m:0, h:[10], dom:[5], mon:[2,5,8,11] },
  { wf:"fetch-market.yml", m:5, h:[16] },
  { wf:"fetch-news.yml", m:0, h:[8] },
  { wf:"fetch-notices.yml", m:0, h:[8] },
  { wf:"fetch-poultry-disease-brief.yml", m:0, h:[7], dow:[1] },
  { wf:"fetch-poultry-diseases.yml", m:0, h:[5], dow:[1] },
  { wf:"fetch-poultry-price.yml", m:0, h:[9] },
  { wf:"fetch-prices.yml", m:0, h:[8], dow:[2,3,4,5,6] },
  { wf:"fetch-research-papers.yml", m:10, h:[7], dow:[0] },
  { wf:"fetch-taxfree-fuel.yml", m:10, h:[8] },
  { wf:"fetch-usda-crop-progress.yml", m:0, h:[8], dow:[2,3] },
  { wf:"fetch-weather-cities.yml", m:20, h:[5,11,17,23] },
  { wf:"fetch-weather-news.yml", m:10, h:[6] },
  { wf:"post-hpai-news-daily.yml", m:20, h:[8] },
  { wf:"send-sms-subscriptions.yml", m:30, h:[8] },
];

function wfKstNow(d) {
  const k = new Date(d.getTime() + 9 * 3600e3);
  return { mon: k.getUTCMonth() + 1, dom: k.getUTCDate(), dow: k.getUTCDay(), h: k.getUTCHours(), m: k.getUTCMinutes() };
}
// 10분 칸(:00, :10, …)마다 그 칸에 들어오는 예정(분이 칸 시작 −9분 ~ 칸 시작)을 고른다 — 예정보다 최대 9분 늦게 실행
function wfDue(now) {
  const t = wfKstNow(now), slot = Math.floor(t.m / 10) * 10;
  return [...new Set(WF_PLAN.filter(e => e.h.includes(t.h) && e.m > slot - 10 && e.m <= slot
    && (!e.dow || e.dow.includes(t.dow)) && (!e.dom || e.dom.includes(t.dom)) && (!e.mon || e.mon.includes(t.mon))).map(e => e.wf))];
}
async function wfDispatch(wf, token) {
  const res = await fetch(`https://api.github.com/repos/${GH_DISPATCH_REPO}/actions/workflows/${encodeURIComponent(wf)}/dispatches`, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "polcon-dispatcher",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: "main" }),
    signal: AbortSignal.timeout(15000),
  });
  if (res.status !== 204) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 160)}`);
}
// 관리자가 화면에서 「🔄 지금 새로 가져오기」로 돌릴 수 있는 작업 — 수집 작업만(문자·AI 소식 등록은 제외)
const WF_MANUAL_OK = new Set(WF_PLAN.map(e => e.wf).filter(wf => /^(fetch-|accumulate-)/.test(wf)));

module.exports = function makeDispatchFunctions({ assertAdmin }) {
  return {
    dispatchDataWorkflows: onSchedule(
      { schedule: "*/10 * * * *", timeZone: "Asia/Seoul", secrets: [GH_DISPATCH_TOKEN], timeoutSeconds: 120, retryCount: 0 },
      async () => {
        const due = wfDue(new Date());
        if (!due.length) return;
        const token = GH_DISPATCH_TOKEN.value();
        for (const wf of due) {
          try { await wfDispatch(wf, token); console.log("실행 요청:", wf); }
          catch (e) { console.error("실행 요청 실패:", wf, e.message); }
        }
      }
    ),
    runDataWorkflowNow: onCall({ secrets: [GH_DISPATCH_TOKEN], timeoutSeconds: 30 }, async (request) => {
      assertAdmin(request);
      const wfs = [].concat((request.data && request.data.wf) || []).map(String);
      if (!wfs.length || wfs.length > 4 || wfs.some(w => !WF_MANUAL_OK.has(w))) {
        throw new HttpsError("invalid-argument", "실행할 수 없는 작업입니다.");
      }
      const token = GH_DISPATCH_TOKEN.value();
      const started = [];
      for (const wf of wfs) {
        try { await wfDispatch(wf, token); started.push(wf); }
        catch (e) { throw new HttpsError("unavailable", "GitHub 실행 요청 실패: " + e.message); }
      }
      return { ok: true, started };
    }),
  };
};
module.exports.WF_PLAN = WF_PLAN;
module.exports.wfDue = wfDue;
