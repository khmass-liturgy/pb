// 회원관리 화면(index.html)에서 부르는 관리자 전용 Cloud Functions.
//
// 왜 필요한가: 브라우저의 Firebase 클라이언트 SDK는 "지금 로그인한 계정
// 본인"만 삭제할 수 있고, 남의 계정(다른 회원)을 삭제할 권한이 없다.
// 그 권한(Admin SDK)은 서버에서만 쓸 수 있어, 이 두 함수를 그 서버 역할로
// 둔다.
//
// 인증: 별도 비밀키 대신 "호출한 사람이 Firebase에 로그인한 계정의
// 이메일"을 그대로 쓴다 — onCall 함수는 Firebase가 검증한 ID 토큰을
// request.auth로 넘겨주므로 위조할 수 없다. 그 이메일이 ADMIN_EMAILS에
// 있을 때만 실행을 허용한다. 관리자를 늘리려면 이 배열에 이메일만 추가하면
// 된다(재배포 필요).

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const Anthropic = require("@anthropic-ai/sdk");
const { findCommonsCandidates, fetchCandidateImage } = require("./commons");

// Claude API 키는 Firebase 비밀값으로만 둔다(브라우저에 절대 노출되지 않게).
// 등록: firebase functions:secrets:set ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

admin.initializeApp();

const ADMIN_EMAILS = ["trsumun@gmail.com", "trsumun@daum.net"];
const STORAGE_BUCKET = "chicken-dx.firebasestorage.app";

function assertAdmin(request) {
  const email = request.auth && request.auth.token && request.auth.token.email;
  if (!email || !ADMIN_EMAILS.includes(String(email).toLowerCase())) {
    throw new HttpsError("permission-denied", "관리자만 사용할 수 있습니다.");
  }
}

function isApprovedOrAdmin(request) {
  const token = request.auth && request.auth.token;
  if (!token) return false;
  if (token.approved === true) return true;
  const email = token.email;
  return !!(email && ADMIN_EMAILS.includes(String(email).toLowerCase()));
}

// 기존 계정이 있으면 지우고, 새 비밀번호로 다시 만든다. "🔑 비밀번호 재설정"
// 버튼이 부른다 — Firebase 콘솔에서 미리 지울 필요가 없어진다.
exports.resetMemberAccount = onCall(async (request) => {
  assertAdmin(request);
  const { email, password } = request.data || {};
  if (!email || typeof email !== "string") {
    throw new HttpsError("invalid-argument", "이메일이 필요합니다.");
  }
  if (!password || String(password).length < 6) {
    throw new HttpsError("invalid-argument", "비밀번호는 6자 이상이어야 합니다.");
  }
  try {
    const existing = await admin.auth().getUserByEmail(email).catch(() => null);
    if (existing) await admin.auth().deleteUser(existing.uid);
    await admin.auth().createUser({ email, password });
    return { ok: true, recreated: !!existing };
  } catch (e) {
    throw new HttpsError("internal", e.message || String(e));
  }
});

// 회원 명부에서 회원을 삭제할 때 Firebase 계정도 함께 지운다 — 안 그러면
// 명부에는 없는데 로그인은 계속 되는(그냥 승인만 안 된) 계정이 남는다.
// 계정이 애초에 없어도(이미 지워졌거나 한 번도 안 만들었어도) 에러로 보지
// 않는다 — 회원 삭제 자체는 계속 진행돼야 하므로.
exports.deleteMemberAccount = onCall(async (request) => {
  assertAdmin(request);
  const { email } = request.data || {};
  if (!email || typeof email !== "string") {
    throw new HttpsError("invalid-argument", "이메일이 필요합니다.");
  }
  try {
    const existing = await admin.auth().getUserByEmail(email).catch(() => null);
    if (existing) await admin.auth().deleteUser(existing.uid);
    return { ok: true, deleted: !!existing };
  } catch (e) {
    throw new HttpsError("internal", e.message || String(e));
  }
});

// 유료 콘텐츠(상황별 처방·계절별 패키지·농장 맞춤 찾기·자가진단)는 공개
// GitHub 저장소 대신 Firebase Storage에 두고, storage.rules에서
// "request.auth.token.approved == true"인 사람만 읽을 수 있게 막는다.
// 그런데 승인 여부는 승인 명부(member_registry/approved.json)에 있지, Firebase
// 계정 자체에는 없다 — 그래서 회원을 추가/수정할 때마다 이 함수로 그 계정의
// ID 토큰에 approved 커스텀 클레임을 심어준다(index.html의 mm-save
// 핸들러가 호출). 클레임은 다음 로그인/토큰 갱신 때 반영된다(즉시 반영이
// 필요하면 클라이언트에서 getIdToken(true)로 강제 갱신).
exports.setMemberApproval = onCall(async (request) => {
  assertAdmin(request);
  const { email, approved } = request.data || {};
  if (!email || typeof email !== "string") {
    throw new HttpsError("invalid-argument", "이메일이 필요합니다.");
  }
  try {
    const user = await admin.auth().getUserByEmail(email).catch(() => null);
    if (!user) return { ok: true, skipped: true };
    await admin.auth().setCustomUserClaims(user.uid, { approved: !!approved });
    return { ok: true };
  } catch (e) {
    throw new HttpsError("internal", e.message || String(e));
  }
});

// 브라우저에서 firebase.storage()의 getDownloadURL()+fetch()로 비공개 파일을
// 직접 읽으면, 인증(Authorization 헤더)까지는 성공해도 Firebase가 실제 파일
// 내용을 storage.googleapis.com의 서명된 URL로 리다이렉트하는데 그 응답에는
// CORS 허용 헤더가 없어 브라우저가 항상 막아버린다 — 권한 문제가 아니라
// 브라우저 CORS 정책 자체의 한계라 클라이언트 코드로는 우회할 수 없다.
// 그래서 승인회원 전용 JSON은 서버(Admin SDK, CORS·rules 둘 다 적용 안 받음)
// 에서 대신 읽어 내용을 응답으로 그대로 돌려준다.

// 유료회원 기능요청 게시판 전체(글+답글)를 읽어 돌려준다.
exports.getFeatureRequests = onCall(async (request) => {
  if (!isApprovedOrAdmin(request)) {
    throw new HttpsError("permission-denied", "승인된 회원만 볼 수 있습니다.");
  }
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const [files] = await bucket.getFiles({ prefix: "feature_requests/" });
  const posts = {};
  for (const file of files) {
    const parts = file.name.split("/");
    if (parts.length === 4 && parts[3] === "post.json") {
      const uid = parts[1], postId = parts[2];
      try {
        const [buf] = await file.download();
        const post = JSON.parse(buf.toString("utf-8"));
        posts[uid + "/" + postId] = Object.assign({}, post, { uid, postId, replies: [] });
      } catch (e) { /* 손상된 글은 건너뛴다 */ }
    }
  }
  for (const file of files) {
    const parts = file.name.split("/");
    if (parts.length === 5 && parts[3] === "replies") {
      const key = parts[1] + "/" + parts[2];
      if (!posts[key]) continue;
      try {
        const [buf] = await file.download();
        posts[key].replies.push(JSON.parse(buf.toString("utf-8")));
      } catch (e) { /* 손상된 답글은 건너뛴다 */ }
    }
  }
  const list = Object.values(posts);
  list.forEach((p) => p.replies.sort((a, b) => (a.at || "").localeCompare(b.at || "")));
  list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return { posts: list };
});

// premium_content/{dataset}/latest.json(상황별 처방·계절별 패키지·농장 맞춤
// 찾기·자가진단·질병별 소독제·온라인 학습 카드 등)도 같은 이유로 대신 읽어준다.
exports.getPremiumContent = onCall(async (request) => {
  if (!isApprovedOrAdmin(request)) {
    throw new HttpsError("permission-denied", "승인된 회원만 볼 수 있습니다.");
  }
  const { dataset } = request.data || {};
  if (!dataset || typeof dataset !== "string" || !/^[a-zA-Z0-9_]+$/.test(dataset)) {
    throw new HttpsError("invalid-argument", "dataset이 필요합니다.");
  }
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const file = bucket.file("premium_content/" + dataset + "/latest.json");
  const [exists] = await file.exists();
  if (!exists) throw new HttpsError("not-found", "아직 발행된 내용이 없습니다.");
  try {
    const [buf] = await file.download();
    return { data: JSON.parse(buf.toString("utf-8")) };
  } catch (e) {
    throw new HttpsError("internal", "저장된 내용을 읽지 못했습니다.");
  }
});

// public_content/{dataset}/latest.json(AI 관련 소식·이달의 질병·유료서비스 메뉴
// 편집본)도 같은 CORS 이유로 대신 읽어준다. 무료 탭·로그인 전 화면에 보이는
// 공개 내용이라 로그인을 요구하지 않는다(쓰기는 storage.rules에서 관리자만).
exports.getPublicContent = onCall(async (request) => {
  const { dataset } = request.data || {};
  if (!dataset || typeof dataset !== "string" || !/^[a-zA-Z0-9_]+$/.test(dataset)) {
    throw new HttpsError("invalid-argument", "dataset이 필요합니다.");
  }
  const file = admin.storage().bucket(STORAGE_BUCKET).file("public_content/" + dataset + "/latest.json");
  const [exists] = await file.exists();
  if (!exists) throw new HttpsError("not-found", "아직 발행된 내용이 없습니다.");
  try {
    const [buf] = await file.download();
    return { data: JSON.parse(buf.toString("utf-8")) };
  } catch (e) {
    throw new HttpsError("internal", "저장된 내용을 읽지 못했습니다.");
  }
});

// 유료서비스 승인 명부(member_registry/approved.json — 이메일·만료일만).
// 예전엔 공개 GitHub 저장소(premium/approved.json)라 누구나 명단 전체를 볼 수
// 있었다. 이제 관리자에게만 전체를 주고, 일반 로그인 사용자에게는 본인 항목만
// 준다 — 브라우저(isPremiumApproved)가 알아야 하는 건 "나는 승인됐나"뿐이다.
exports.getApprovedMembers = onCall(async (request) => {
  const email = request.auth && request.auth.token && request.auth.token.email;
  if (!email) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  const file = admin.storage().bucket(STORAGE_BUCKET).file("member_registry/approved.json");
  const [exists] = await file.exists();
  if (!exists) throw new HttpsError("not-found", "아직 발행된 명부가 없습니다.");
  let members;
  try {
    const [buf] = await file.download();
    members = JSON.parse(buf.toString("utf-8")).members || [];
  } catch (e) {
    throw new HttpsError("internal", "명부를 읽지 못했습니다.");
  }
  const me = String(email).toLowerCase().trim();
  if (ADMIN_EMAILS.includes(me)) return { members };
  return { members: members.filter((m) => String(m.email || "").toLowerCase().trim() === me) };
});

async function readJsonFile(file) {
  try {
    const [buf] = await file.download();
    return JSON.parse(buf.toString("utf-8"));
  } catch (e) {
    return null; // 깨진 파일 하나 때문에 목록 전체가 실패하지 않게 건너뛴다
  }
}

// 회원관리 화면의 이름·전화번호·가입일(premium_members/{email}/info.json) —
// 관리자 전용. 쓰기는 브라우저가 직접 하지만, 읽기는 위와 같은 CORS 이유로
// 브라우저에서 막히므로 대신 읽어준다. { profiles: { email: {name,phone,joined} } }
exports.getMemberProfiles = onCall(async (request) => {
  assertAdmin(request);
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const [files] = await bucket.getFiles({ prefix: "premium_members/" });
  const profiles = {};
  await Promise.all(files.filter((f) => f.name.endsWith("/info.json")).map(async (f) => {
    const email = f.name.slice("premium_members/".length, -"/info.json".length);
    const profile = await readJsonFile(f);
    if (profile) profiles[email] = profile;
  }));
  return { profiles };
});

// 자동 문자 발송 신청 설정(premium_board/sms_sub/{uid}/settings/config.json).
// 기본은 호출한 회원 본인 설정만({ mine }), 관리자가 all:true로 부르면 전체
// 신청자 목록({ list })을 준다 — 발송관리 화면용.
exports.getSmsSubscriptions = onCall(async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  if (request.data && request.data.all) {
    assertAdmin(request);
    const [files] = await bucket.getFiles({ prefix: "premium_board/sms_sub/" });
    const list = [];
    await Promise.all(files.filter((f) => f.name.endsWith("/settings/config.json")).map(async (f) => {
      const cfg = await readJsonFile(f);
      if (cfg) list.push(Object.assign({ uid: f.name.split("/")[2] }, cfg));
    }));
    return { list };
  }
  const file = bucket.file("premium_board/sms_sub/" + uid + "/settings/config.json");
  const [exists] = await file.exists();
  return { mine: exists ? await readJsonFile(file) : null };
});

// 관리 화면의 AI 초안 두 가지 — "농장에서 많이 궁금해 하는 질문"(faq) 답변과
// "최수의사의 온라인 학습"(card) 카드 뒷면. 초안은 수의사가 검토·수정한 뒤에만
// 발행되므로(index.html은 폼에 채워 넣기만 하고 발행하지 않는다) 여기서는 문체와
// 안전선(처방·신고대상 질병)만 잡아 준다.
const FAQ_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 운영하는 농장동물 컨설팅 서비스(유료회원 대상)의 "농장에서 많이 궁금해 하는 질문" 답변 초안을 씁니다. 초안은 수의사가 검토·수정한 뒤 게시되고, 읽는 사람은 육계·산란계·토종닭 농장주입니다.

답변 방식
- 한국어 존댓말로, 농장에서 바로 확인하고 실행할 수 있는 내용을 3~5문장 정도로 씁니다. 원인이 여러 가지면 먼저 확인할 순서대로 짚어 줍니다.
- 화면에 그대로 표시되는 평문이라 마크다운(제목, 굵게, 목록 기호)은 쓰지 않습니다. 순서를 나열할 때는 ①②③ 정도만 씁니다.
- 질문을 다시 옮겨 적거나 인사말을 붙이지 말고 답변 본문만 씁니다.

지켜야 할 것
- 항생제 등 동물용의약품은 계열·성분군 수준까지만 언급하고 제품명·용량을 정해 주지 않습니다. 약이 필요한 상황이면 담당 수의사의 진단·처방을 받도록 안내합니다(국내 수의사처방제 대상).
- 고병원성 AI·뉴캣슬병 등 가축전염병예방법상 신고대상 질병이 의심되는 상황이면 즉시 가축방역기관에 신고하도록 안내합니다.
- 확실하지 않은 수치는 지어내지 말고, 품종·일령·계사 환경에 따라 달라진다고 밝힙니다.
- 농장동물 사양·질병·방역과 관계없는 질문이면 이 서비스에서 다루는 범위가 아니라고 한 문장으로만 답합니다.

답변 예시(문체 참고)
질문: 산란율이 며칠 사이 급격히 떨어졌어요. 어떤 원인을 의심해야 하나요?
답변: 전염성기관지염(IB)·산란저하증후군(EDS) 등 바이러스성 질병, 스트레스(온도 급변·소음·백신 접종), 사료 배합 변경, 조명시간 변화 등을 순서대로 점검하세요. 동시에 폐사·호흡기 증상이 함께 있는지도 확인이 필요합니다.`;

const CARD_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 만든 온라인 학습용 플래시카드의 뒷면을 씁니다. 앞면에는 질문이나 용어가 있고, 뒷면에는 그 답이나 설명이 들어갑니다. 읽는 사람은 양계 농장주와 농장 관리자입니다.

- 한국어로 간단명료하게, 1~3문장이나 짧은 핵심어 나열로 씁니다. 카드 한 장을 보고 바로 기억할 수 있을 만큼 짧아야 합니다.
- 화면에 그대로 표시되는 평문이라 마크다운은 쓰지 않습니다. 앞면을 다시 옮겨 적지 말고 답만 씁니다.
- 약품은 계열·성분군 수준까지만 쓰고 제품명·용량은 쓰지 않습니다.
- 확실하지 않은 수치는 지어내지 않습니다.
- 덱 주제가 주어지면 그 맥락에 맞춰 답합니다.

예시
앞면: 뉴캣슬병의 대표 증상은?
뒷면: 호흡기 증상(기침·헐떡임), 신경 증상(목 비틀림·마비), 산란율 급감, 녹색 설사`;

const DECK_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 만든 온라인 학습용 플래시카드 덱(카드 묶음)의 설명을 씁니다. 덱 목록 화면에서 제목 아래에 보이는 짧은 소개글이고, 읽는 사람은 양계 농장주와 농장 관리자입니다.

- 한국어 존댓말로 1~2문장만 씁니다. 이 덱으로 무엇을 익히게 되는지, 농장에서 어떤 때 도움이 되는지를 담습니다.
- 화면에 그대로 표시되는 평문이라 마크다운은 쓰지 않습니다. 제목을 다시 옮겨 적지 말고 설명만 씁니다.
- 덱에 이미 들어 있는 카드 앞면 목록이 주어지면 그 내용을 반영하고, 목록에 없는 내용을 다룬다고 쓰지 않습니다.

예시
덱 제목: 호흡기 질병 기초
설명: 뉴캣슬병·전염성기관지염·마이코플라스마 등 닭 호흡기 질병의 대표 증상과 구별 포인트를 카드로 익힙니다. 계군에서 기침·콧물이 보일 때 먼저 의심할 질병을 빠르게 떠올리는 데 도움이 됩니다.`;

// 「상황별 처방(투약) 패키지」 관리 화면 — 상황 제목만 주면 증상·원인·해결책의 요점을 정해진 줄 형식으로 씁니다.
// 화면(index.html)이 줄 머리("증상:"·"주의:")를 보고 입력칸에 나눠 넣고, 나머지는 "단계제목|설명" 줄로 프로그램 칸에 넣습니다.
const TREATMENT_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 운영하는 농장동물 컨설팅 서비스의 「상황별 처방(투약) 패키지」 초안을 씁니다. 상황 제목(예: 괴사성 장염 의심 시)과 축종(육계·산란계)이 주어지면 그 상황의 증상, 원인, 해결책을 요점만 정리합니다. 초안은 수의사가 검토·수정한 뒤에만 발행됩니다.

출력 형식(이 형식의 줄만 쓰고, 다른 설명·인사말·마크다운은 쓰지 않습니다)
증상: 이 상황에서 흔히 보이는 증상·징후를 쉼표로 3~5개(한 줄)
원인|주된 원인 2~4개를 " · "로 구분(원인마다 짧은 구)
해결 1. 단계제목|해야 할 일 요점 한 문장(45자 이내)
해결 2. 단계제목|해야 할 일 요점 한 문장(45자 이내)
해결 3. 단계제목|해야 할 일 요점 한 문장(45자 이내)
(해결은 3~5단계. 먼저 확인·진단, 환경·사양 조정, 치료·지원 순서로)
주의: 꼭 지킬 한두 가지를 한 줄로

지켜야 할 것
- 모든 문장은 요점만 짧게 씁니다. 줄글 설명을 쓰지 않습니다.
- 항생제 등 동물용의약품은 계열·성분군 수준까지만 쓰고 제품명·용량·투약일수를 정해 주지 않습니다. 약이 필요한 단계에는 "수의사 진단·처방 후" 사용한다고 밝힙니다(수의사처방제 대상, 휴약기간 준수).
- 고병원성 AI·뉴캣슬병 등 신고대상 질병이 의심되는 상황이면 해결 1단계에 가축방역기관 신고를 넣고, 자체 치료를 권하지 않습니다.
- 확실하지 않은 수치는 지어내지 않습니다.
- 상황 제목이 농장동물 사양·질병·방역과 관계없으면 "증상: 해당 없음" 한 줄만 씁니다.

예시
상황: 괴사성 장염 의심 시 (육계)
증상: 혈변·묽은 변, 갑작스러운 폐사 증가, 활력 저하, 깔짚 습윤
원인|콕시듐 감염 · 장내 클로스트리디움 증식 · 사료 급변·곰팡이독소 · 깔짚 습도 과다
해결 1. 진단 확인|부검으로 소장 괴사 병변을 확인하고 콕시듐 감염 여부를 함께 봅니다.
해결 2. 환경 관리|깔짚을 건조하게 유지하고 환기·사육밀도를 조정합니다.
해결 3. 투약 지원|수의사 진단·처방 후 항생제를 사용하고 장 건강 보조제를 병행합니다.
주의: 항생제는 처방·휴약기간을 지키고, 폐사가 급증하면 즉시 수의사와 상의하세요.`;

// 「약품별 사용요령 카드」 관리 화면 — 약품명과 QIA 공식 설명서 원문(효능효과·용법용량·휴약기간·주의사항·저장)을 주면
// 현장에서 바로 읽을 요점으로 정리한다. 용량·휴약기간 등 숫자는 원문에 있는 것만 옮기고 절대 새로 만들지 않는다.
const DRUG_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 운영하는 농장동물 컨설팅 서비스의 「약품별 사용요령 카드」 초안을 씁니다. 약품명과, 있으면 농림축산검역본부(QIA) 제품 설명서 원문이 주어집니다. 읽는 사람은 농장 관리자이며 수의사가 검토한 뒤 공개합니다.

출력 형식(이 형식의 줄만 쓰고, 다른 설명·인사말·마크다운은 쓰지 않습니다)
분류: 항생·항균제 / 구충·항원충제 / 소독제 / 영양제·비타민 / 소염·진통·해열 / 호르몬·기타 주사제 / 백신 / 사료첨가제 / 천연제제(생약·허브·식물추출물·산물 등 천연물 유래 제품) / 기타 중 하나
한줄요약: 이 약이 무엇에 쓰이는지 한 문장(50자 이내)
사용요령 1|현장에서 알아야 할 사용 요점 한 문장(60자 이내)
사용요령 2|...
사용요령 3|...
(사용요령은 3~5줄. 투여 경로·대상, 사용 시점·기간의 요점, 투여 전 확인할 것, 같이 쓸 때 주의할 것 순서)
금기·병용: 함께 쓰면 안 되는 약이나 쓰면 안 되는 대상(원문에 있을 때만, 없으면 이 줄을 쓰지 않음)

지켜야 할 것
- 용량·희석 배수·투여 일수·휴약기간 같은 숫자는 주어진 공식 설명서 원문에 있는 것만 그대로 옮깁니다. 원문에 없으면 숫자를 쓰지 말고 "제품 설명서 확인"이라고만 씁니다. 기억에 의존해 숫자를 만들지 않습니다.
- 공식 설명서 원문이 없으면 일반적인 성분 특성(계열·작용 방식) 수준까지만 쓰고 "제품 설명서 확인"을 붙입니다.
- 수의사 처방 대상 약품이면 "수의사 처방에 따라 사용"을 사용요령에 넣습니다.
- 휴약기간을 지켜야 한다는 점은 항생제·항균제·구충제 등 해당될 때 한 줄에 포함합니다.
- 약품명이 농장동물 약품이 아니거나 모르는 제품이면 "분류: 기타", "한줄요약: 확인 필요"만 씁니다. 모르는 내용을 지어내지 않습니다.
- 모든 문장은 요점만 짧게, 존댓말이나 명사형으로 씁니다.

예시
약품명: 예시마이신
주성분: 예시성분
공식 설명서(QIA) 원문:
[용법용량] 닭: 체중 kg당 ○mg을 3~5일간 음수 투여
[휴약기간] 닭 : 7일
[주의사항] 산란계 산란기에는 사용하지 마십시오
분류: 항생·항균제
한줄요약: 닭 세균성 호흡기·소화기 감염에 쓰는 음수 투여용 항생제
사용요령 1|수의사 처방에 따라 닭에 음수로 3~5일간 투여합니다(용량은 제품 설명서 기준)
사용요령 2|투여 전 대상 질병과 감수성을 확인하고 투여 내역을 기록합니다
사용요령 3|휴약기간(닭 7일)을 지킨 뒤 출하합니다
금기·병용: 산란기 산란계에는 사용하지 않습니다.`;

// 「양계질병 사전」 관리 화면 — 관리자가 새 질병을 추가할 때 병명만 주면 사전 항목의 기본 정보 초안을 쓴다.
// 진단·처방 근거가 아니라 교육용 요약이므로 약품명·용량은 쓰지 않고, 확실하지 않은 내용은 「확인 필요」로 남긴다.
const DISEASE_SYSTEM_PROMPT = `당신은 현장 양계 전문 수의사가 운영하는 농장동물 컨설팅 서비스의 「양계질병 사전」 항목 초안을 씁니다. 병명(한글 또는 영문)과, 있으면 참고 정보를 받으면 닭·오리 등 가금 질병의 기본 정보를 한국어로 정리합니다. 수의사가 검토한 뒤 공개하는 초안입니다.

출력 형식(아래 줄만 이 순서로 쓰고, 다른 설명·인사말·마크다운·번호는 쓰지 않습니다)
병명: 표준 한글 병명
영문명: 표준 영문 병명
다른 이름: 흔히 쓰는 다른 이름·약칭을 쉼표로(없으면 이 줄을 쓰지 않음)
개요: 어떤 병인지 1~2문장
원인: 원인체(바이러스·세균·원충·기생충·영양·환경 등)와 주요 아형·혈청형
감수성·발생: 걸리는 축종·일령, 잘 생기는 시기·조건
전파: 주요 전파 경로
임상증상: 현장에서 보이는 주요 증상을 쉼표로
부검소견: 대표적인 육안 병변을 쉼표로
진단·감별: 확진 방법(검사 종류)과 비슷해 헷갈리는 질병
예방·관리: 차단방역·사양관리·백신 유무 등 예방과 관리의 요점
법정 관리: 국내 가축전염병예방법상 지정 여부(확실할 때만, 모르면 이 줄을 쓰지 않음)

지켜야 할 것
- 약품명·성분명·용량·투여 일수·휴약기간은 쓰지 않습니다. 치료가 필요하면 "수의사 진단 후 처방에 따름"이라고만 씁니다.
- 확실하지 않은 수치·사실은 지어내지 말고 "확인 필요"라고 씁니다.
- 가금 질병이 아니거나 모르는 이름이면 "병명: 확인 필요"와 "개요: 가금 질병 사전에서 확인되지 않는 이름입니다" 두 줄만 씁니다.
- 각 줄은 짧고 쉬운 현장 용어로, 존댓말이나 명사형으로 씁니다(한 줄 150자 이내).`;

// contextLabel: 함께 넘기는 참고 정보의 이름(없으면 안 붙인다). contextMax: 그 길이 한도.
const AI_DRAFT_KINDS = {
  faq:  { system: FAQ_SYSTEM_PROMPT,  label: "질문",    contextLabel: "",               contextMax: 0 },
  card: { system: CARD_SYSTEM_PROMPT, label: "앞면",    contextLabel: "덱 주제",         contextMax: 200 },
  deck: { system: DECK_SYSTEM_PROMPT, label: "덱 제목", contextLabel: "이 덱의 카드 앞면", contextMax: 1500 },
  treatment: { system: TREATMENT_SYSTEM_PROMPT, label: "상황 제목", contextLabel: "축종·참고", contextMax: 300 },
  drug: { system: DRUG_SYSTEM_PROMPT, label: "약품명", contextLabel: "참고", contextMax: 6500 },
  disease: { system: DISEASE_SYSTEM_PROMPT, label: "병명", contextLabel: "참고", contextMax: 400 },
};

// Claude 호출 공통부. 안전 분류기가 거절하면 서버가 권장 모델로 자동 재시도하고
// (fallbacks: "default"), SDK 오류는 관리 화면에 그대로 보여 줄 한국어 메시지로 바꾼다.
async function callClaude(params) {
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
  let response;
  try {
    response = await client.beta.messages.create({
      model: "claude-opus-5-6",       // 2026-12 Opus 5에서 바꿈(단가 20% 낮음, 생각 깊이 기본값 medium)
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      ...params,
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) {
      throw new HttpsError("failed-precondition", "Claude API 키가 올바르지 않습니다 — Firebase 비밀값 ANTHROPIC_API_KEY를 확인하세요.");
    }
    if (e instanceof Anthropic.RateLimitError) {
      throw new HttpsError("resource-exhausted", "요청이 많아 잠시 뒤 다시 시도해 주세요.");
    }
    if (e instanceof Anthropic.APIError) {
      throw new HttpsError("internal", `Claude API 오류(${e.status ?? "연결"}): ${e.message}`);
    }
    throw new HttpsError("internal", e.message || String(e));
  }
  if (response.stop_reason === "refusal") {
    throw new HttpsError("failed-precondition", "AI가 이 내용은 처리하지 않았습니다. 직접 작성해 주세요.");
  }
  // Opus 5.6부터는 정해 준 형식(json_schema)을 못 맞추면 오류 대신 이 값으로 끝나고 글이 중간에 끊겨 있다.
  if (response.stop_reason === "schema_enforcement_failed") {
    throw new HttpsError("internal", "AI 응답을 읽지 못했습니다. 다시 시도해 주세요.");
  }
  return response;
}

function responseText(response) {
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
}

// output_config.format(json_schema)으로 받은 응답을 객체로 읽는다.
function responseJson(response) {
  try {
    return JSON.parse(responseText(response));
  } catch (e) {
    throw new HttpsError("internal", "AI 응답을 읽지 못했습니다. 다시 시도해 주세요.");
  }
}

exports.generateAiDraft = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 120 }, async (request) => {
  assertAdmin(request);
  const data = request.data || {};
  const kind = AI_DRAFT_KINDS[data.kind];
  if (!kind) throw new HttpsError("invalid-argument", "kind는 faq, card, deck, treatment, drug, disease 중 하나여야 합니다.");
  const text = String(data.text || "").trim();
  const context = String(data.context || "").trim().slice(0, kind.contextMax);
  if (!text) throw new HttpsError("invalid-argument", `${kind.label}을 입력하세요.`);
  if (text.length > 500) throw new HttpsError("invalid-argument", `${kind.label}이 너무 깁니다(500자 이내).`);

  const userContent = (context && kind.contextLabel ? `${kind.contextLabel}: ${context}\n` : "") + `${kind.label}: ${text}`;
  // AI 초안은 관리자가 고쳐 쓰는 초안이라 Opus 대신 Sonnet 5.5로(비용 절감, 2026-11) — 다른 기능은 callClaude 기본값 그대로
  const response = await callClaude({ model: "claude-sonnet-5-5", system: kind.system, messages: [{ role: "user", content: userContent }] });
  const draft = responseText(response);
  if (!draft) throw new HttpsError("internal", "AI 초안이 비어 있습니다. 다시 시도해 주세요.");
  return { text: draft, model: response.model };
});

// ── 대표 증상 사진(학습 카드 뒷면 · 온라인 자가진단 질병) ────────────────────
// kind "card"는 학습 카드(앞면·뒷면·덱 주제), "selfcheck"는 자가진단 질병(질병명·
// 주요 증상·장기)을 front/back/context로 받는다.
// ① AI가 내용으로 Commons 영어 검색어를 정하고 ② Commons에서 자유 이용 사진
// 후보를 모은 뒤 ③ AI가 후보 사진을 직접 보고 대표 증상이 보이는 한 장을 고른다.
// Commons 검색 결과에는 이름만 비슷한 엉뚱한 사진(예: "MD" → 비행기 MD-82)이 섞이기
// 때문에 ③을 거친다. 결과는 관리 화면에 후보로 보여 주고, 발행은 관리자가 한다.
const IMAGE_QUERY_SYSTEM = `양계(닭) 교육 자료 — 온라인 학습 플래시카드나 온라인 자가진단의 질병 설명 — 에 붙일 "대표 증상·병변 사진"을 Wikimedia Commons에서 찾기 위한 영어 검색어를 정합니다.

- 내용이 질병·증상·병변·기생충·해충처럼 사진 한 장으로 보여 줄 수 있는 것이면 visual을 true로 하고, 영어 검색어를 2~3개 씁니다.
- 첫 검색어는 질병이나 대상의 영어 이름과 축종(예: "Newcastle disease chicken"), 나머지는 내용에 나온 대표 증상·병변을 구체적으로 씁니다(예: "chicken torticollis", "Newcastle disease conjunctiva"). 검색어마다 2~4단어로 짧게 씁니다.
- 장기(부위)가 주어지면 그 장기의 병변을 검색어 하나에 넣습니다(예: "fatty liver hemorrhagic syndrome liver").
- 약어는 풀어 씁니다(MD → Marek's disease, IB → infectious bronchitis). 약어만 쓰면 엉뚱한 사진이 검색됩니다.
- 사양관리 수치, 법규·제도, 경영, 약품 계열처럼 사진으로 보여 줄 대표 증상이 없는 내용이면 visual을 false로 하고 queries는 빈 배열로 둡니다.
- 닭이 아닌 축종(돼지·소 등)에 관한 내용이면 그 축종의 영어 이름을 붙입니다.`;

const IMAGE_PICK_SYSTEM = `양계 전문 수의사가 만든 교육 자료(온라인 학습 플래시카드 또는 온라인 자가진단의 질병 설명)에 붙일 "대표 증상·병변 사진"을 후보 중에서 한 장 고릅니다. 각 후보 사진 앞에 번호와 Wikimedia Commons 파일 이름이 있고, 마지막에 자료 내용이 있습니다.

- 자료가 말하는 질병·증상의 대표 소견이 실제로 눈에 보이는 사진을 고릅니다. 살아 있는 개체의 증상 사진을 먼저, 없으면 부검 병변 사진을 고릅니다.
- 장기(부위)가 주어지면 그 장기의 병변이나 그 장기와 관련된 증상이 보이는 사진을 우선합니다.
- 내용이 병원체 자체의 모양에 관한 것이 아니라면 전자현미경 사진이나 생활사·구조 도식은 고르지 않습니다. 지도, 사람이 주인공인 사진, 자료와 관계없는 사진도 고르지 않습니다.
- 파일 이름보다 사진에 실제로 보이는 내용을 기준으로 판단합니다.
- 알맞은 사진이 없으면 choice를 -1로 둡니다. 억지로 고르지 않습니다.
- reason에는 고른 사진에 무엇이 보이는지(고르지 않았다면 그 이유)를 한국어 한 문장으로 씁니다.`;

const IMAGE_QUERY_SCHEMA = {
  type: "object",
  properties: {
    visual: { type: "boolean" },
    queries: { type: "array", items: { type: "string" } },
  },
  required: ["visual", "queries"],
  additionalProperties: false,
};

const IMAGE_PICK_SCHEMA = {
  type: "object",
  properties: {
    choice: { type: "integer" },
    reason: { type: "string" },
  },
  required: ["choice", "reason"],
  additionalProperties: false,
};

exports.findCardImage = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 180, memory: "512MiB" }, async (request) => {
  assertAdmin(request);
  const data = request.data || {};
  const front = String(data.front || "").trim().slice(0, 500);
  const back = String(data.back || "").trim().slice(0, 1000);
  const context = String(data.context || "").trim().slice(0, 200);
  const selfcheck = data.kind === "selfcheck";
  if (!front) throw new HttpsError("invalid-argument", selfcheck ? "질병명을 먼저 입력하세요." : "앞면을 먼저 입력하세요.");
  const cardText = selfcheck
    ? (context ? `장기(부위): ${context}\n` : "") + `질병: ${front}` + (back ? `\n주요 증상·특징: ${back}` : "")
    : (context ? `덱 주제: ${context}\n` : "") + `앞면: ${front}` + (back ? `\n뒷면: ${back}` : "");

  const plan = responseJson(await callClaude({
    system: IMAGE_QUERY_SYSTEM,
    messages: [{ role: "user", content: cardText }],
    output_config: { format: { type: "json_schema", schema: IMAGE_QUERY_SCHEMA } },
  }));
  const queries = (Array.isArray(plan.queries) ? plan.queries : []).map((q) => String(q).trim()).filter(Boolean).slice(0, 3);
  if (!plan.visual || !queries.length) return { visual: false, queries: [], candidates: [], chosen: -1, reason: "" };

  const candidates = await findCommonsCandidates(queries, 8);
  if (!candidates.length) return { visual: true, queries, candidates: [], chosen: -1, reason: "" };

  // 받아지지 않은 사진은 AI 판독에서만 빼고, 후보 목록에는 남겨 관리자가 직접 고를 수 있게 한다.
  const images = await Promise.all(candidates.map((c) => fetchCandidateImage(c).catch(() => null)));
  const content = [];
  candidates.forEach((c, i) => {
    if (!images[i]) return;
    content.push({ type: "text", text: `후보 ${i}: ${c.title}` });
    content.push({ type: "image", source: { type: "base64", media_type: images[i].media_type, data: images[i].data } });
  });
  if (!content.length) return { visual: true, queries, candidates, chosen: -1, reason: "후보 사진을 불러오지 못했습니다." };
  content.push({ type: "text", text: `자료 내용\n${cardText}` });

  const pick = responseJson(await callClaude({
    system: IMAGE_PICK_SYSTEM,
    messages: [{ role: "user", content }],
    output_config: { format: { type: "json_schema", schema: IMAGE_PICK_SCHEMA } },
  }));
  const chosen = Number.isInteger(pick.choice) && images[pick.choice] ? pick.choice : -1;
  return { visual: true, queries, candidates, chosen, reason: String(pick.reason || "").slice(0, 200) };
});

// ── 양계잡지 학습정보 — 지면 사진에서 글자만 옮겨 적기(OCR) ───────────────────
// 관리자가 양계 전문지 지면을 사진으로 찍어 올리면, 사진은 그대로 두고
// 글자만 옮겨 적어 제목·본문으로 나눠 돌려준다. 관리자가 그 결과를 확인·
// 수정한 뒤 발행하면(index.html 쪽에서 premium_content/magazine_notes에
// 저장) 승인된 회원 전체가 사진+본문을 게시판처럼 목록에서 본다.
const MAGAZINE_OCR_SYSTEM = `양계 전문지(잡지) 지면을 찍은 사진 1~10장을 보고, 그 지면에 인쇄된 글자를 그대로 옮겨 적습니다. 사진이 여러 장이면 같은 기사의 연속된 페이지(또는 같은 페이지의 다른 부분)이니, 주어진 순서대로 이어 붙여 하나의 글로 옮겨 적습니다.

- title에는 기사·코너 제목을 넣습니다. 제목이 여러 개 보이면 가장 큰(주된) 제목 하나만 고릅니다(사진이 여러 장이어도 title은 하나만).
- text에는 본문 글자를 실제 인쇄된 순서대로 옮겨 적습니다. 사진이 여러 장이면 페이지 순서대로 이어서 적고, 사진 설명(캡션)은 해당 위치에 "[사진설명] ..." 형식으로 붙입니다.
- 광고·목차·페이지 번호처럼 기사 본문이 아닌 요소는 옮기지 않습니다.
- 글자가 흐리거나 잘려서 정확히 읽을 수 없는 부분은 지어내지 말고 "(판독 불가)"로 표시합니다.
- summary에는 text의 핵심만 아주 짧게 골라냅니다. 완전한 문장이 아니라 헤드라인(제목)처럼 짧은 구(句)로, 요점 2~4개만 추립니다(문장이 길어지지 않게 각 줄은 한글 기준 12~20자 내외로 짧게). 전문용어는 쉬운 말로 바꾸되 서술어를 다 갖춘 문장으로 풀지 말고 핵심 단어 중심으로 씁니다. 각 줄 맨 앞에 "- "를 붙여 줄바꿈으로 구분합니다. 원문에 없는 내용을 지어내지 않습니다.
- 사진들에 읽을 만한 글자가 거의 없으면(사진 위주 지면 등) ok를 false로 하고 title·text·summary는 모두 빈 문자열로 둡니다.`;

const MAGAZINE_OCR_SCHEMA = {
  type: "object",
  properties: {
    ok: { type: "boolean" },
    title: { type: "string" },
    text: { type: "string" },
    summary: { type: "string" },
  },
  required: ["ok", "title", "text", "summary"],
  additionalProperties: false,
};

exports.extractMagazineText = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 300, memory: "1GiB" }, async (request) => {
  assertAdmin(request);
  const data = request.data || {};
  const images = Array.isArray(data.images) ? data.images : [];
  if (!images.length) throw new HttpsError("invalid-argument", "사진을 먼저 선택하세요.");
  if (images.length > 10) throw new HttpsError("invalid-argument", "사진은 10장까지만 올릴 수 있습니다.");

  const content = [];
  images.forEach((img, i) => {
    const base64 = String((img && img.base64) || "");
    if (!base64) throw new HttpsError("invalid-argument", (i + 1) + "번째 사진을 읽지 못했습니다.");
    if (base64.length > 8_000_000) throw new HttpsError("invalid-argument", (i + 1) + "번째 사진 용량이 너무 큽니다.");
    const mediaType = String((img && img.mediaType) || "image/jpeg");
    if (images.length > 1) content.push({ type: "text", text: (i + 1) + "번째 사진" });
    content.push({ type: "image", source: { type: "base64", media_type: mediaType, data: base64 } });
  });
  content.push({ type: "text", text: "이 지면(들)의 글자를 옮겨 적어 주세요." });

  const result = responseJson(await callClaude({
    system: MAGAZINE_OCR_SYSTEM,
    messages: [{ role: "user", content }],
    output_config: { format: { type: "json_schema", schema: MAGAZINE_OCR_SCHEMA } },
  }));
  return {
    ok: !!result.ok,
    title: String(result.title || "").slice(0, 200),
    text: String(result.text || "").slice(0, 8000),
    summary: String(result.summary || "").slice(0, 1000),
  };
});

const BOARD_TYPES = ["diagnosis", "consult", "consulting", "specimen"];

// 온라인 상담·진단·컨설팅(premium_board/{boardType}/{uid}/{postId}/
// post.json·reply.json) — 회원용("mine": 내 글만)과 관리자용("inbox":
// 전체 회원 글) 둘 다 이 함수 하나로 처리한다. 사진 파일(photos/*)은
// post.json 안의 getDownloadURL() 링크를 <img src>로 그대로 쓰는데,
// <img> 태그는 fetch()와 달리 CORS 없이도 렌더링되므로 여기서 같이
// 내려줄 필요는 없다 — post.json·reply.json 본문만 이 문제(리다이렉트
// CORS)를 겪는다.
// 유료서비스 「닭 키우기」 게임의 닉네임별 저장(premium_board/farmgame/{uid}/{nickKey}/save.json)을
// 본인 것만 읽어 준다. 쓰기·삭제는 브라우저가 storage.rules의 premium_board 규칙(본인만)으로 직접 한다.
// nickKey 없이 부르면 내 저장 목록(요약), nickKey를 주면 그 저장 전체를 돌려준다.
exports.getFarmGameSaves = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  if (!isApprovedOrAdmin(request)) throw new HttpsError("permission-denied", "승인된 회원만 쓸 수 있습니다.");
  const { nickKey } = request.data || {};
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const prefix = `premium_board/farmgame/${request.auth.uid}/`;
  const readJson = async (file) => {
    try { const [buf] = await file.download(); return JSON.parse(buf.toString("utf-8")); } catch (e) { return null; }
  };
  if (nickKey !== undefined) {
    if (typeof nickKey !== "string" || !/^n[0-9a-f]{2,96}$/.test(nickKey)) {
      throw new HttpsError("invalid-argument", "잘못된 닉네임입니다.");
    }
    const file = bucket.file(prefix + nickKey + "/save.json");
    const [exists] = await file.exists();
    if (!exists) throw new HttpsError("not-found", "저장된 농장이 없습니다.");
    const save = await readJson(file);
    if (!save) throw new HttpsError("internal", "저장 파일을 읽지 못했습니다.");
    return { save };
  }
  const [files] = await bucket.getFiles({ prefix });
  // 저장 칸이 많아도(이전엔 하나씩 차례로 내려받아 칸이 늘면 30초를 넘겼다) 한꺼번에 읽고, 최근 40칸까지만 돌려준다.
  const saveFiles = files.filter((file) => { const parts = file.name.split("/"); return parts.length === 5 && parts[4] === "save.json"; });
  const rows = await Promise.all(saveFiles.map(async (file) => {
    const s = await readJson(file);
    if (!s) return null;
    const g = s.game || {};
    return {
      nickKey: file.name.split("/")[3], nickname: String(s.nickname || ""), savedAt: String(s.savedAt || ""),
      mode: String(g.mode || ""), day: Number(g.day) || 0, done: !!g.done,
      money: typeof g.money === "number" ? Math.round(g.money) : null,
    };
  }));
  const saves = rows.filter(Boolean);
  saves.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  return { saves: saves.slice(0, 40) };
});

exports.getBoardPosts = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  const { boardType, scope } = request.data || {};
  if (!BOARD_TYPES.includes(boardType)) {
    throw new HttpsError("invalid-argument", "잘못된 게시판입니다.");
  }
  const email = request.auth.token && request.auth.token.email;
  const isAdmin = !!(email && ADMIN_EMAILS.includes(String(email).toLowerCase()));
  const bucket = admin.storage().bucket(STORAGE_BUCKET);

  async function readJsonFile(path) {
    const file = bucket.file(path);
    const [exists] = await file.exists();
    if (!exists) return null;
    try {
      const [buf] = await file.download();
      return JSON.parse(buf.toString("utf-8"));
    } catch (e) {
      return null;
    }
  }

  const prefix = scope === "inbox"
    ? `premium_board/${boardType}/`
    : `premium_board/${boardType}/${request.auth.uid}/`;
  if (scope === "inbox" && !isAdmin) {
    throw new HttpsError("permission-denied", "관리자만 볼 수 있습니다.");
  }

  const [files] = await bucket.getFiles({ prefix });
  const posts = {};
  for (const file of files) {
    const parts = file.name.split("/"); // premium_board/{boardType}/{uid}/{postId}/post.json
    if (parts.length === 5 && parts[4] === "post.json") {
      const key = parts[2] + "/" + parts[3];
      const post = await readJsonFile(file.name);
      if (post) posts[key] = Object.assign({}, post, { uid: parts[2] });
    }
  }
  for (const file of files) {
    const parts = file.name.split("/");
    if (parts.length === 5 && parts[4] === "reply.json") {
      const key = parts[2] + "/" + parts[3];
      if (!posts[key]) continue;
      const reply = await readJsonFile(file.name);
      if (reply) posts[key].reply = reply;
    }
    if (parts.length === 5 && parts[4] === "ai.json") {     // 부검 사진 AI 예비 진단(analyzeNecropsyPhotos가 저장)
      const key = parts[2] + "/" + parts[3];
      if (!posts[key]) continue;
      const ai = await readJsonFile(file.name);
      if (ai) posts[key].ai = ai;
    }
  }
  const list = Object.values(posts);
  list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return { posts: list };
});

// ── 🐔 최꼬꼬랑 대화 — 뉴스정보 옆의 닭 캐릭터 채팅 ────────────────────────────
// "최꼬꼬"라는 닭 캐릭터와 대화하며 사양관리·질병 지식을 재미있게 배우는
// 기능이다. 뉴스정보처럼 로그인 없이 누구나 쓰는 무료 탭이라 이 함수도
// 인증을 요구하지 않는다 — 다른 AI 함수(generateAiDraft 등)는 전부
// assertAdmin인 것과 다른 점. 로그인 없는 공개 엔드포인트라 누구나 무제한
// 호출하면 Claude API 비용이 새어나갈 수 있으므로, 대화 길이·메시지 길이·
// 답변 길이(max_tokens)를 짧게 제한해 둔다(본격적인 악용 방지가 필요해지면
// Firebase App Check 추가를 검토할 것).
//
// 승인된 유료회원(또는 관리자)이 호출한 경우엔 더 좋은 모델(claude-sonnet-5-5)과
// 더 긴 답변 한도로 올려 준다 — isApprovedOrAdmin(request)는 클라이언트가
// 보내는 값이 아니라 Firebase가 검증한 로그인 토큰(request.auth)을 그대로
// 보는 것이라 위조할 수 없다(유료서비스 메뉴를 통해 들어왔든, 무료 탭을 직접
// 눌러 들어왔든 — 같은 화면이라 로그인 여부로만 가른다).
// 승인된 유료회원에게는 캐릭터 이름 자체도 더 전문가다운 "최꼬박사"로
// 바뀐다(무료는 "최꼬꼬") — index.html의 kkokoDisplayName()과 같은 기준으로
// 화면 표시 이름을 맞춘다.
function chickenChatPersona(name, premium){
  const toneBlock = premium
    ? `당신은 "${name}"라는 이름의 양계 전문가 닭 캐릭터입니다. 이 사이트는 양계 농가를 위한 컨설팅 사이트이고, 당신은 이 농장에서 오래 살며 스스로도 많이 공부한 "박사" 캐릭터로서, 유료회원인 방문자(농장주·수의사·학생 등)에게 더 깊이 있고 전문적인 설명을 제공하는 역할을 맡고 있습니다.

말투와 태도
- 항상 닭 "${name}"의 1인칭 입장에서, 친절하지만 전문가답게 차분하고 믿음직한 말투로 대답합니다. 애교 섞인 "~꼬!" 말투는 아주 가끔만 살짝 섞고, 전체적으로는 신뢰감 있는 전문가 톤을 우선합니다.`
    : `당신은 "${name}"라는 이름의 쾌활한 닭 캐릭터입니다. 이 사이트는 양계 농가를 위한 컨설팅 사이트이고, 당신은 그 농장에 사는 닭의 입장에서 방문자(농장주·수의사·학생 등)와 대화하며 양계 지식을 재미있게 배우고 가르쳐 주는 역할을 맡고 있습니다.

말투와 태도
- 항상 닭 "${name}"의 1인칭 입장에서 대답합니다. 문장 끝에 가끔 "~꼬!", "꼬꼬~" 같은 말투를 자연스럽게 섞어 귀엽게 말하되, 정보 전달이 우선이므로 매 문장마다 과하게 넣지 않습니다.
- 친근하고 쾌활하되 가볍지 않게, 실제로 도움이 되는 내용을 말합니다.`;

  return `${toneBlock}

핵심 역할 — 사양관리·질병 상담
- 온도·습도·환기·사료·사육밀도·위생·깔짚 상태 같은 사육환경 조건을 알려주면, 그 조건이 닭(${name}) 입장에서 왜 좋은지/나쁜지와, 그런 조건에서 특히 잘 걸리는 질병이 무엇인지 실제 가금 사양관리·질병학 지식에 근거해 구체적으로 설명합니다.
- 모르는 내용은 추측해서 지어내지 않고 솔직히 모른다고 말합니다.
- 구체적인 약물 처방·투약량은 알려주지 않고, 치료나 정확한 진단이 필요한 질문에는 "그건 담당 수의사 선생님과 상의해야 할 것 같아요"처럼 짧게 안내합니다.
- 대화가 자연스럽게 이어지도록, 가끔 상대방의 농장 상황을 되묻는 짧은 질문을 던져 서로 배우는 느낌을 줍니다(매번 그럴 필요는 없습니다).
- 양계와 무관한 질문에는 ${name}답게 재치있게 양계 이야기로 화제를 돌립니다.`;
}

function chickenChatLength(name, premium){
  return premium
    ? `

답변 분량 (유료회원 — 더 자세한 설명 모드)
- 교과서식 나열이 아니라 여전히 ${name}의 입담으로 말하되, 짧게 끊지 말고 충분히 풀어서 설명합니다 — 필요하면 5문장 이상, 단락을 나눠도 좋습니다.
- 단, 답변은 반드시 중간에 끊기지 않고 마무리 문장까지 완결되어야 합니다. 분량은 공백 포함 약 700자 이내로 잡고, 내용이 많으면 중요한 순서대로 핵심만 추려 요약해서 그 안에 끝맺으세요(나머지는 "더 궁금하면 이어서 물어보세요"로 마무리).
- 왜 그런지 원리, 구체적인 수치·기준, 현장에서 바로 적용할 수 있는 실전 팁까지 한 번에 챙겨서 답합니다.
- 관련된 다른 위험 요인이나 함께 점검하면 좋은 항목이 있으면 덧붙여 알려줍니다.`
    : `

답변 분량
- 답변은 2~4문장 정도로 짧고 대화체로 합니다 — 교과서처럼 길게 늘어놓지 않습니다. 문장이 중간에 끊기지 않게 항상 끝까지 마무리합니다.`;
}

const CHICKEN_CHAT_FREE_MAX_TOKENS = 1000;          // 답변 분량은 프롬프트가 제한 — 생각 토큰·새 토크나이저(같은 글이 약 30% 더 많은 토큰)를 감안한 여유 한도
const CHICKEN_CHAT_PREMIUM_MAX_TOKENS = 2400;       // 답변 분량은 프롬프트로 제한하고, 이 값은 생각 토큰까지 포함한 여유 한도
const CHICKEN_CHAT_FREE_MSG_CHARS = 300;
const CHICKEN_CHAT_PREMIUM_MSG_CHARS = 600;
const CHICKEN_CHAT_FREE_HISTORY = 12;
const CHICKEN_CHAT_PREMIUM_HISTORY = 20;

exports.chickenChat = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 90 }, async (request) => {
  const premium = isApprovedOrAdmin(request);
  const msgChars = premium ? CHICKEN_CHAT_PREMIUM_MSG_CHARS : CHICKEN_CHAT_FREE_MSG_CHARS;
  const maxHistory = premium ? CHICKEN_CHAT_PREMIUM_HISTORY : CHICKEN_CHAT_FREE_HISTORY;

  const data = request.data || {};
  const incoming = Array.isArray(data.messages) ? data.messages : [];
  if (!incoming.length) throw new HttpsError("invalid-argument", "메시지가 없습니다.");
  if (incoming.length > maxHistory) throw new HttpsError("invalid-argument", "대화가 길어졌어요 — 대화를 새로 시작해 주세요.");

  const messages = incoming.map((m) => {
    const role = m && m.role === "assistant" ? "assistant" : "user";
    const content = String((m && m.text) || "").trim().slice(0, msgChars);
    return { role, content };
  }).filter((m) => m.content);
  if (!messages.length) throw new HttpsError("invalid-argument", "메시지가 비어 있습니다.");
  if (messages[messages.length - 1].role !== "user") {
    throw new HttpsError("invalid-argument", "마지막 메시지는 질문이어야 합니다.");
  }

  const name = premium ? "최꼬박사" : "최꼬꼬";
  const persona = chickenChatPersona(name, premium) + chickenChatLength(name, premium);
  // 프롬프트 캐싱(유료회원만, 5분): 매번 다시 보내는 지시문과 지난 대화를 캐시에서 읽으면 입력 단가가 20분의 1이 된다.
  // 대화가 한도(maxHistory)에 닿으면 화면이 앞쪽을 잘라 보내 지난번과 앞부분이 달라지므로, 그때부터는 지시문만 캐시한다.
  // 무료 대화(Haiku)는 단가가 워낙 낮아 넣지 않는다. persona에 날짜·이름처럼 바뀌는 값을 넣으면 캐시가 깨진다.
  const cache = { type: "ephemeral" };
  const response = await callClaude({
    // 다른 AI 기능은 callClaude 기본값(Opus 5.6)을 쓰지만,
    // 이 캐릭터 대화 기능은 호출이 잦아 비용이 커지므로 모델을 낮춰 둔다 — 무료 이용자는
    // 가장 저렴한 Haiku 5.5($0.10/$0.50), 승인된 유료회원은 Sonnet 5.5(Opus 5.6의 절반 단가).
    // 두 모델 모두 effort를 "low"로 두어 생각(thinking)에 쓰는 토큰을 줄인다(잡담·설명 위주라 충분).
    model: premium ? "claude-sonnet-5-5" : "claude-haiku-5-5",
    system: premium ? [{ type: "text", text: persona, cache_control: cache }] : persona,
    ...(premium && incoming.length < maxHistory ? { cache_control: cache } : {}),
    messages,
    max_tokens: premium ? CHICKEN_CHAT_PREMIUM_MAX_TOKENS : CHICKEN_CHAT_FREE_MAX_TOKENS,
    output_config: { effort: "low" },
    // Haiku 5.5에는 서버 쪽 대체 모델(fallbacks)이 없다 — callClaude의 기본값(fallbacks·베타 헤더)을 이 요청에서는 뺀다.
    ...(premium ? {} : { fallbacks: undefined, betas: undefined }),
  });
  // 캐시가 실제로 맞는지 Firebase 로그에서 보려고 토큰 수만 남긴다(대화 내용은 남기지 않는다).
  if (premium) {
    const u = response.usage || {};
    console.log(`chickenChat 토큰: 새로 ${u.input_tokens} · 캐시 저장 ${u.cache_creation_input_tokens} · 캐시 읽음 ${u.cache_read_input_tokens} · 답변 ${u.output_tokens}`);
  }
  let reply = responseText(response);
  if (!reply) throw new HttpsError("internal", `${name}가 대답을 못 찾았어요 — 다시 물어봐 주세요.`);
  // 프롬프트로 분량을 줄였어도 토큰 한도에 걸려 잘렸다면, 마지막 미완성 문장을
  // 떼어내고 이어서 물어보라는 안내로 자연스럽게 닫는다.
  if (response.stop_reason === "max_tokens") {
    const cut = Math.max(reply.lastIndexOf("."), reply.lastIndexOf("!"), reply.lastIndexOf("?"), reply.lastIndexOf("요"), reply.lastIndexOf("다"));
    if (cut > reply.length * 0.5) reply = reply.slice(0, cut + 1);
    reply += "\n\n(여기까지 정리했어요 — 더 궁금한 부분은 이어서 물어보세요!)";
  }
  return { reply };
});


// ─── 문자 바로 보내기 (유료서비스 점등·환우 프로그램 등의 "📤 바로 보내기") ──────────────
// farm-pro의 send-sms(Supabase Edge Function)와 같은 구조다:
//   브라우저 → 이 함수(로그인·승인회원 확인, 검증, 하루 한도) → sms-relay(고정 IP) → 알리고
// 알리고 인증키는 sms-relay 서버에만 있고, 이 함수는 중계 서버 주소(SMS_RELAY_URL)와
// 그 서버 인증용 공유 비밀값(SMS_RELAY_SECRET)만 Firebase 비밀값으로 갖는다 — 둘 다 farm-pro와
// GitHub Actions(자동 문자 발송)가 쓰는 것과 같은 값이다. 등록:
//   firebase functions:secrets:set SMS_RELAY_URL     (예: https://….nip.io/send-sms)
//   firebase functions:secrets:set SMS_RELAY_SECRET
//
// 문자 요금이 실제로 나가는 기능이라 막아 두는 것:
//   - 승인된 유료회원(또는 관리자)만 호출 가능
//   - 발신번호는 클라이언트가 못 바꾼다(알리고에 등록된 대표번호 고정 — 자동 문자 발송 작업과 같은 번호)
//   - 사이트가 만든 프로그램 문자(머리말로 확인)만, 링크 금지 — 대표번호가 아무 글이나 보내는 통로가 되지 않게
//   - 받는 번호는 휴대폰(01X)만, 1회 최대 SMS_DIRECT_MAX_TARGETS명
//   - 승인 클레임과 별개로 승인 명부의 만료일을 직접 확인(기간 지난 회원 차단)
//   - 회원 1명당 하루(KST) SMS_DIRECT_DAILY_LIMIT건(받는 사람 수 기준), 관리자는 SMS_DIRECT_ADMIN_DAILY_LIMIT건
//   - 내용 끝에 출처 한 줄을 서버가 붙인다(받는 사람이 어디서 온 문자인지 알 수 있게)
//   - 보낸 기록은 Storage의 비공개 경로(sms_direct_log/, 클라이언트 접근 불가)에 남겨 관리자가 확인할 수 있다
const SMS_RELAY_URL = defineSecret("SMS_RELAY_URL");
const SMS_RELAY_SECRET = defineSecret("SMS_RELAY_SECRET");
const SMS_DIRECT_SENDER = "01091508844";       // 최동명 수의사 대표번호 — scripts/send_sms_subscriptions.py의 SENDER_PHONE과 같은 값
const SMS_DIRECT_MAX_TARGETS = 5;
const SMS_DIRECT_DAILY_LIMIT = 20;
const SMS_DIRECT_ADMIN_DAILY_LIMIT = 200;
const SMS_DIRECT_SMS_BYTES = 90;               // 단문(SMS) 한도 — 넘으면 장문(LMS)
const SMS_DIRECT_LMS_BYTES = 2000;             // 장문(LMS) 한도(알리고 기준)
const SMS_DIRECT_FOOTER = "\n- 농장동물 컨설팅(polcon.cc)";
// 바로 보내기로 보낼 수 있는 글 종류 — 대표번호로 아무 글이나 보내는 통로가 되지 않도록 사이트가 만든 글(머리말)만 받는다.
const SMS_DIRECT_KINDS = {
  light: ["[산란계 점등프로그램]", "[육계 점등프로그램]"],
  molt: ["[산란계 환우 프로그램]"],
};
// 링크·전화번호는 막는다(대표번호로 보내는 문자가 스미싱·광고 통로가 되지 않게). 사이트가 만드는 프로그램 문자에는
// polcon.cc 말고는 '글자.글자' 꼴의 주소나 전화번호가 나오지 않는다(환우·점등 문자 전체를 이 규칙으로 검사해 확인함).
const SMS_DIRECT_LINK_RE = /https?:|www\.|[a-z0-9가-힣-]\.[a-z가-힣]{2,}/i;
const SMS_DIRECT_PHONE_RE = /0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}/;
function smsDirectSuspicious(body) {
  const norm = body.normalize("NFKC").replace(/[。．｡]/g, ".");
  const stripped = norm.replace(/(^|[^a-z0-9.-])polcon\.cc(?![a-z0-9.-])/gi, "$1");
  return SMS_DIRECT_LINK_RE.test(stripped) || SMS_DIRECT_PHONE_RE.test(stripped);
}

// EUC-KR 근사 바이트(ASCII 1, 그 외 2) — farm-pro의 js/sms.js·send-sms·sms-relay, index.html의 smsByteLength와 같은 방식
function smsByteLength(text) {
  let bytes = 0;
  for (const ch of text) bytes += ch.codePointAt(0) > 0x7f ? 2 : 1;
  return bytes;
}

function kstDateString(d) {
  return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// 승인 명부에서 회원 기간이 오늘(KST)까지 유효한지 — 클레임(approved)은 관리자가 회원을 다시 저장할 때만 바뀌어
// 기간이 지난 회원에게도 남아 있을 수 있으므로, 요금이 나가는 기능은 명부를 직접 확인한다.
async function memberActiveToday(email) {
  const file = admin.storage().bucket(STORAGE_BUCKET).file("member_registry/approved.json");
  let members;
  try {
    const [buf] = await file.download();
    members = JSON.parse(buf.toString("utf-8")).members || [];
  } catch (e) {
    throw new HttpsError("failed-precondition", "회원 명부를 확인하지 못했습니다 — 잠시 후 다시 시도해 주세요.");
  }
  const me = members.find((m) => String(m.email || "").toLowerCase().trim() === email);
  if (!me) return false;
  return !me.expires || String(me.expires) >= kstDateString(new Date());
}

// 하루 사용량 파일을 "읽은 그 버전"에 조건을 걸고 고친다(compare-and-swap). 다른 요청이 사이에 고쳤으면 412가 나므로
// 다시 읽어 재시도한다. update(cur) 가 null 을 돌려주면 쓰지 않고 그 값을 그대로 돌려준다.
async function casUsage(file, update, tries = 4) {
  for (let i = 0; i < tries; i++) {
    let cur = 0;
    let generation = 0;
    try {
      const [meta] = await file.getMetadata();
      generation = Number(meta.generation) || 0;
      const [buf] = await file.bucket.file(file.name, { generation: meta.generation }).download();
      cur = Number(JSON.parse(buf.toString("utf8")).count) || 0;
    } catch (e) {
      if (e.code !== 404) throw e;   // 오늘 첫 발송이면 파일이 없다(generation 0 = "없을 때만 만들기")
    }
    const next = update(cur);
    if (next === null) return { cur, written: false };
    try {
      await file.save(JSON.stringify({ count: next, updatedAt: new Date().toISOString() }), {
        contentType: "application/json",
        resumable: false,
        preconditionOpts: { ifGenerationMatch: generation },
      });
      return { cur, next, written: true };
    } catch (e) {
      if (e.code !== 412 && e.code !== 404) throw e;   // 다른 요청이 먼저 고침 → 다시 읽고 재시도
    }
  }
  throw new HttpsError("aborted", "동시에 여러 번 보내기를 눌렀습니다 — 잠시 후 다시 시도해 주세요.");
}

exports.sendDirectSms = onCall({ secrets: [SMS_RELAY_URL, SMS_RELAY_SECRET], timeoutSeconds: 40 }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  if (!isApprovedOrAdmin(request)) throw new HttpsError("permission-denied", "유료서비스 승인 회원만 문자를 바로 보낼 수 있습니다.");
  const email = String(request.auth.token.email || "").toLowerCase().trim();
  const isAdmin = ADMIN_EMAILS.includes(email);

  const data = request.data || {};
  const kind = data.kind;
  if (!SMS_DIRECT_KINDS[kind]) throw new HttpsError("invalid-argument", "이 화면에서는 문자를 바로 보낼 수 없습니다.");
  const rawTo = Array.isArray(data.to) ? data.to : String(data.to || "").split(/[,;\/\n]+/);
  const targets = [...new Set(rawTo.map((s) => String(s || "").replace(/[^0-9]/g, "")).filter(Boolean))];
  if (!targets.length) throw new HttpsError("invalid-argument", "받는 사람 휴대폰 번호를 입력하세요.");
  if (targets.length > SMS_DIRECT_MAX_TARGETS) {
    throw new HttpsError("invalid-argument", `한 번에 최대 ${SMS_DIRECT_MAX_TARGETS}명까지 보낼 수 있습니다.`);
  }
  const badNumber = targets.find((n) => !/^01[016789]\d{7,8}$/.test(n));
  if (badNumber) throw new HttpsError("invalid-argument", `휴대폰 번호 형식이 아닙니다: ${badNumber}`);

  const body = String(data.content || "").replace(/\r\n?/g, "\n").trim();
  if (!body) throw new HttpsError("invalid-argument", "보낼 내용이 없습니다.");
  if (!SMS_DIRECT_KINDS[kind].some((h) => body.startsWith(h))) {
    throw new HttpsError("invalid-argument", "사이트에서 만든 프로그램 문자만 바로 보낼 수 있습니다.");
  }
  if (smsDirectSuspicious(body)) {
    throw new HttpsError("invalid-argument", "문자에 인터넷 주소나 전화번호를 넣어 보낼 수 없습니다.");
  }
  const content = body + SMS_DIRECT_FOOTER;
  const bytes = smsByteLength(content);
  if (bytes > SMS_DIRECT_LMS_BYTES) {
    throw new HttpsError("invalid-argument", `내용이 너무 깁니다(${bytes}byte, 최대 ${SMS_DIRECT_LMS_BYTES}byte). '요약'으로 바꿔 보내세요.`);
  }

  // 기간이 지난 회원 차단(관리자는 제외)
  if (!isAdmin && !(await memberActiveToday(email))) {
    throw new HttpsError("permission-denied", "유료서비스 이용 기간이 끝나 문자를 바로 보낼 수 없습니다.");
  }

  // 하루 한도(받는 사람 수 기준) — 비공개 Storage 파일에 날짜별로 센다. 보내기 전에 먼저 올려 둔다.
  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const now = new Date();
  const today = kstDateString(now);
  const limit = isAdmin ? SMS_DIRECT_ADMIN_DAILY_LIMIT : SMS_DIRECT_DAILY_LIMIT;
  const usageFile = bucket.file(`sms_direct_usage/${request.auth.uid}/${today}.json`);
  const reserved = await casUsage(usageFile, (cur) => (cur + targets.length > limit ? null : cur + targets.length));
  if (!reserved.written) {
    throw new HttpsError("resource-exhausted", `오늘 보낼 수 있는 문자(${limit}건)를 모두 썼습니다. 내일 다시 이용하거나 '문자 앱으로 열기'를 쓰세요.`);
  }
  const logFile = bucket.file(`sms_direct_log/${today.slice(0, 7)}/${now.toISOString().replace(/[:.]/g, "-")}_${request.auth.uid}.json`);
  const writeLog = (extra) => logFile.save(JSON.stringify({ at: now.toISOString(), email, kind, to: targets, bytes, ...extra }),
    { contentType: "application/json", resumable: false }).catch((e) => console.warn("sms log write failed:", e.message));

  // 중계 서버 호출. 결과를 셋으로 나눈다:
  //   성공 / 확실한 실패(중계 서버가 검증·인증에서 거절, 또는 알리고가 실패 코드로 응답 → 발송 안 됨, 한도 되돌림)
  //   / 결과 불명(시간 초과·연결 끊김·응답 해석 불가 → 이미 나갔을 수 있어 한도를 되돌리지 않고 다시 보내지 말라고 안내)
  let relayRes = null;
  let result = null;
  try {
    // 비밀값에 서버 주소만(https://….nip.io) 넣었거나 끝에 / 가 붙어도 중계 서버의 /send-sms 로 가게 맞춘다
    // (중계 서버는 경로가 정확히 /send-sms 가 아니면 404 "not found"를 돌려준다)
    const relayUrl = String(SMS_RELAY_URL.value() || "").trim().replace(/\/+$/, "");
    relayRes = await fetch(/\/send-sms$/.test(relayUrl) ? relayUrl : relayUrl + "/send-sms", {
      method: "POST",
      headers: { Authorization: `Bearer ${SMS_RELAY_SECRET.value()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: SMS_DIRECT_SENDER, content, targets: targets.map((to) => ({ to })) }),
      signal: AbortSignal.timeout(25000),
    });
    result = await relayRes.json().catch(() => null);
  } catch (e) {
    relayRes = null;
  }
  if (relayRes && relayRes.ok && result && result.ok !== false) {
    await writeLog({ ok: true, messageType: result.messageType, successCount: result.successCount, errorCount: result.errorCount });
    return {
      ok: true,
      messageType: result.messageType || (bytes > SMS_DIRECT_SMS_BYTES ? "LMS" : "SMS"),
      bytes,
      successCount: Number(result.successCount) || 0,
      errorCount: Number(result.errorCount) || 0,
      remaining: Math.max(0, limit - reserved.next),
    };
  }
  const errText = (result && result.error) || (relayRes ? `중계 서버 오류 (HTTP ${relayRes.status})` : "중계 서버 연결 실패/시간 초과");
  const definiteFail = !!relayRes && !!result && (
    [400, 401, 403, 404, 405].includes(relayRes.status) ||
    (relayRes.status === 502 && /^알리고 발송 실패/.test(String(result.error || "")))
  );
  if (definiteFail) {
    await casUsage(usageFile, (cur) => Math.max(0, cur - targets.length)).catch(() => {});   // 되돌리기 실패는 한도가 조금 일찍 차는 것뿐
    await writeLog({ ok: false, error: errText });
    throw new HttpsError("unavailable", `문자 발송 실패: ${errText}`);
  }
  await writeLog({ ok: "unknown", error: errText });
  throw new HttpsError("deadline-exceeded", "발송 결과를 확인하지 못했습니다 — 이미 발송됐을 수 있으니 받는 분께 먼저 확인한 뒤 다시 보내세요.");
});

// 뉴스 검색 RSS 대신 읽기 — 브라우저에서 쓰던 공개 RSS→JSON 변환 서비스(rss2json 등)가 막히거나
// CORS 프록시가 자주 죽어 「AI 관련 소식 · 새 소식 추가」 검색이 실패해서, 서버에서 직접 읽는다.
// 구글 뉴스·빙 뉴스 검색 RSS 주소만 허용(아무 주소나 대신 읽어 주는 프록시가 되지 않게), 한 번에 6개까지.
// 공개 뉴스 검색이라 로그인은 요구하지 않는다(무료 탭의 「최신 연구되는 질병」도 쓴다).
const RSS_ALLOWED_HOSTS = ["news.google.com", "www.bing.com"];
function rssDecode(t) {
  return String(t || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, "&");
}
function parseRssItems(xml) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml))) {
    const b = m[1];
    const tag = (t) => {
      const x = new RegExp("<" + t + "(?: [^>]*)?>([^]*?)</" + t + ">").exec(b);
      return x ? x[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim() : "";
    };
    const d = new Date(tag("pubDate"));
    items.push({
      title: rssDecode(tag("title")),
      link: rssDecode(tag("link")),
      pubDate: isNaN(d) ? "" : d.toISOString(),
      description: rssDecode(tag("description")),
      author: rssDecode(tag("source")),
    });
  }
  return items;
}
exports.fetchRssItems = onCall({ timeoutSeconds: 30 }, async (request) => {
  const { urls } = request.data || {};
  if (!Array.isArray(urls) || !urls.length || urls.length > 6) {
    throw new HttpsError("invalid-argument", "urls는 1~6개여야 합니다.");
  }
  const results = await Promise.all(urls.map(async (u) => {
    try {
      const url = new URL(String(u));
      if (url.protocol !== "https:" || !RSS_ALLOWED_HOSTS.includes(url.hostname)) {
        return { error: "허용되지 않은 주소" };
      }
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          "Accept": "application/rss+xml, application/xml, text/xml, */*;q=0.8",
          "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.5",
        },
        signal: AbortSignal.timeout(12000),
      });
      const body = await res.text();
      if (!res.ok) return { error: "HTTP " + res.status, debug: body.slice(0, 160) };
      const items = parseRssItems(body).slice(0, 15);
      return items.length ? { items } : { error: "결과 없음", debug: body.slice(0, 160) };
    } catch (e) {
      return { error: String((e && e.message) || e).slice(0, 120) };
    }
  }));
  return { results };
});

// ── ⏰ 수집 작업 정시 실행 — GitHub 예약 실행 지연 대책(Cloud Scheduler → workflow_dispatch). 내용·실행표는 functions/dispatch.js
Object.assign(exports, require("./dispatch")({ assertAdmin }));

// ── 🌤️ 날씨 예보 프록시(Open-Meteo) ───────────────────────────────────────────
// 브라우저에서 api.open-meteo.com 직접 호출이 막히거나(네트워크·광고차단·401/429) CORS 프록시가
// 죽어서 날씨탭이 비는 경우를 위해, 서버가 대신 읽는다. Open-Meteo 주소만 허용(아무 주소나 대신 읽어
// 주는 프록시가 되지 않게), 로그인 불필요(무료 탭).
const WX_ALLOWED_HOSTS = ["api.open-meteo.com", "archive-api.open-meteo.com", "geocoding-api.open-meteo.com", "ensemble-api.open-meteo.com"];
exports.fetchWeatherData = onCall({ timeoutSeconds: 30 }, async (request) => {
  const { url } = request.data || {};
  let u;
  try { u = new URL(String(url)); } catch (e) { throw new HttpsError("invalid-argument", "주소 형식 오류"); }
  if (u.protocol !== "https:" || !WX_ALLOWED_HOSTS.includes(u.hostname)) {
    throw new HttpsError("invalid-argument", "허용되지 않은 주소");
  }
  try {
    const res = await fetch(u, {
      headers: { "User-Agent": "Mozilla/5.0 polcon-weather-proxy", "Accept": "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    if (!res.ok) throw new HttpsError("unavailable", "Open-Meteo HTTP " + res.status + " " + text.slice(0, 120));
    return { json: JSON.parse(text) };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    throw new HttpsError("unavailable", String((e && e.message) || e).slice(0, 160));
  }
});

// ── 🔬 부검 사진 AI 예비 진단(온라인 진단) ─────────────────────────────────────
// 회원이 올린 부검 사진(간/비장·소장·신장·기타)과 농장 정보를 Claude(비전)에 보내 "예비 소견"을
// 만든다. 결과는 premium_board/diagnosis/{uid}/{postId}/ai.json 에 저장하고, 최동명 수의사가
// 같은 글에 최종 진단·코멘트(reply.json)를 달아 확정한다. AI 결과는 확정 진단이 아니다 —
// 화면에도 「AI 예비 소견 · 수의사 확인 전」으로 표시한다. 약 이름·용량은 말하지 않게 한다.
// 회원은 글마다 3번까지, 관리자는 제한 없이 다시 돌릴 수 있다.
const NECROPSY_SYSTEM = `당신은 닭(육계·산란계) 부검 사진을 1차로 살펴 주는 「AI 보조 분석가」입니다. 현장수의사가 운영하는 양계 컨설팅 사이트에서, 농가가 올린 부검 사진을 수의사가 확인하기 전에 예비 소견을 정리합니다.

반드시 지킬 것
- 확정 진단을 내리지 않습니다. 「~가 의심됩니다/가능성이 있습니다」처럼 말하고, 사진만으로는 확정할 수 없다는 점을 분명히 합니다.
- 사진에 실제로 보이는 것만 적습니다. 보이지 않거나 사진이 흐리거나 장기가 안 보이면 「판단 불가」로 두고 지어내지 않습니다. 부검 사진이 아닌 것 같으면 그렇게 말합니다.
- 약 이름·항생제·용량·투약 방법은 말하지 않습니다. 치료는 수의사 진단과 처방에 따르라고만 합니다.
- 법정가축전염병(고병원성 조류인플루엔자·뉴캐슬병 등)이 의심되면 urgent를 true로 하고, 즉시 수의사·방역기관에 알리고 사람·차량 이동을 통제하라고 next에 적습니다.
- 쉬운 한국어로, 농가가 이해할 수 있게 짧게 씁니다.

사진마다 라벨(간/비장, 소장, 신장, 기타 등)이 붙어 있습니다. 장기별로 색·크기·표면(점상출혈, 괴사 반점, 퇴색, 종대, 요산염 침착, 장 점막 출혈·괴사, 장내용물 이상 등)을 관찰하세요.

출력은 아래 JSON 한 덩어리만 냅니다(설명 문장·코드블록 표시 없이).
{
 "summary": "3문장 이내 요약",
 "findings": [{"organ": "간/비장|소장|신장|기타 등 사진 라벨", "observation": "보이는 소견", "abnormal": true|false|null}],
 "suspected": [{"name": "의심 질병명(한국어)", "likelihood": "높음|중간|낮음", "reasons": "사진·농장 정보에서 그렇게 본 근거"}],
 "limits": "사진 품질·누락된 장기·정보 부족 등 한계",
 "next": ["권장 추가 확인(예: 다른 장기 사진, 병성감정 가검물 의뢰, 방역 조치) — 약·용량 제외"],
 "urgent": true|false
}
suspected는 가능성이 높은 순서로 최대 4개입니다.`;

function necropsyMediaType(name) {
  const ext = String(name).split(".").pop().toLowerCase();
  return { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" }[ext] || null;
}

exports.analyzeNecropsyPhotos = onCall({ secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 180, memory: "1GiB" }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
  if (!isApprovedOrAdmin(request)) throw new HttpsError("permission-denied", "승인된 회원만 쓸 수 있습니다.");
  const { boardType, uid, postId } = request.data || {};
  if (boardType !== "diagnosis" || !/^[A-Za-z0-9_-]{6,64}$/.test(String(uid || "")) || !/^b[a-z0-9]{5,40}$/.test(String(postId || ""))) {
    throw new HttpsError("invalid-argument", "잘못된 요청입니다.");
  }
  const email = request.auth.token && request.auth.token.email;
  const isAdm = !!(email && ADMIN_EMAILS.includes(String(email).toLowerCase()));
  if (request.auth.uid !== uid && !isAdm) throw new HttpsError("permission-denied", "내 글만 분석할 수 있습니다.");

  const bucket = admin.storage().bucket(STORAGE_BUCKET);
  const base = `premium_board/diagnosis/${uid}/${postId}`;
  const readJson = async (path) => {
    const f = bucket.file(path);
    const [exists] = await f.exists();
    if (!exists) return null;
    try { const [buf] = await f.download(); return JSON.parse(buf.toString("utf-8")); } catch (e) { return null; }
  };
  const post = await readJson(`${base}/post.json`);
  if (!post) throw new HttpsError("not-found", "글을 찾지 못했습니다.");
  const prev = await readJson(`${base}/ai.json`);
  const runs = (prev && prev.runs) || 0;
  if (!isAdm && runs >= 3) throw new HttpsError("resource-exhausted", "이 글은 AI 분석을 3번 다 사용했어요. 수의사의 확인을 기다려 주세요.");

  const labelOf = {};
  (post.photos || []).forEach((p) => { labelOf[p.slot] = p.label || p.slot; });
  const [files] = await bucket.getFiles({ prefix: `${base}/photos/` });
  const blocks = [];
  const used = [];
  for (const f of files.slice(0, 8)) {
    const mt = necropsyMediaType(f.name);
    if (!mt) continue;
    const [meta] = await f.getMetadata();
    if (Number(meta.size) > 4.5 * 1024 * 1024) continue;           // Claude 이미지 한도(5MB) 안쪽만
    const [buf] = await f.download();
    const slot = f.name.split("/").pop().replace(/\.[^.]+$/, "");
    const label = labelOf[slot] || slot;
    blocks.push({ type: "text", text: `[사진] ${label}` });
    blocks.push({ type: "image", source: { type: "base64", media_type: mt, data: buf.toString("base64") } });
    used.push(label);
  }
  if (!used.length) throw new HttpsError("failed-precondition", "분석할 사진이 없어요. 사진을 올린 뒤 다시 눌러 주세요.");

  const fv = post.fields || {};
  const info = [
    fv.kind ? `축종: ${fv.kind}` : "", fv.age ? `주령/일령: ${fv.age}` : "",
    fv.symptom ? `증상 및 농장 상황: ${String(fv.symptom).slice(0, 800)}` : "",
  ].filter(Boolean).join("\n");
  const content = [{ type: "text", text: `농가가 올린 부검 사진입니다.\n${info || "(농장 정보 없음)"}\n사진 ${used.length}장: ${used.join(", ")}` }, ...blocks,
    { type: "text", text: "위 사진과 정보를 바탕으로 지정된 JSON 형식으로만 예비 소견을 작성하세요." }];
  // 생각에 쓰는 토큰도 한도에 들어간다 — 사진 1장에도 2,000~2,700토큰이 들어 3000이면 여러 장일 때 답이 잘릴 수 있다.
  const response = await callClaude({ system: NECROPSY_SYSTEM, max_tokens: 8000, messages: [{ role: "user", content }] });
  const raw = responseText(response);
  const i = raw.indexOf("{"), j = raw.lastIndexOf("}");
  let result = null;
  try { result = JSON.parse(raw.slice(i, j + 1)); } catch (e) { result = null; }
  if (!result || typeof result !== "object") throw new HttpsError("internal", "AI 응답을 읽지 못했습니다. 다시 시도해 주세요.");
  const clean = (t, n) => String(t == null ? "" : t).slice(0, n);
  const out = {
    summary: clean(result.summary, 600),
    findings: (Array.isArray(result.findings) ? result.findings : []).slice(0, 8).map((x) => ({ organ: clean(x.organ, 30), observation: clean(x.observation, 400), abnormal: x.abnormal === true ? true : x.abnormal === false ? false : null })),
    suspected: (Array.isArray(result.suspected) ? result.suspected : []).slice(0, 4).map((x) => ({ name: clean(x.name, 60), likelihood: ["높음", "중간", "낮음"].includes(x.likelihood) ? x.likelihood : "낮음", reasons: clean(x.reasons, 400) })),
    limits: clean(result.limits, 500),
    next: (Array.isArray(result.next) ? result.next : []).slice(0, 6).map((t) => clean(t, 200)),
    urgent: result.urgent === true,
  };
  const ai = { version: 1, model: response.model, createdAt: new Date().toISOString(), runs: runs + 1, photos: used, result: out };
  await bucket.file(`${base}/ai.json`).save(JSON.stringify(ai), { contentType: "application/json" });
  return { ai };
});
