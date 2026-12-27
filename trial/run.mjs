import Anthropic from "@anthropic-ai/sdk"; import fs from "fs";
const client = new Anthropic(); const used = {};
async function call(params){ const t=Date.now(); const r = await client.beta.messages.create({ model:"claude-opus-5-6", max_tokens:16000, betas:["server-side-fallback-2026-07-01"], fallbacks:"default", ...params });
  const u=r.usage; const a=used[r.model] ||= [0,0,0]; a[0]++; a[1]+=u.input_tokens+(u.cache_creation_input_tokens||0)+(u.cache_read_input_tokens||0); a[2]+=u.output_tokens;
  return { r, text:r.content.filter(b=>b.type==="text").map(b=>b.text).join("").trim(), info:`${r.model} ${((Date.now()-t)/1000).toFixed(1)}s stop=${r.stop_reason} in=${u.input_tokens} write=${u.cache_creation_input_tokens} read=${u.cache_read_input_tokens} out=${u.output_tokens}` }; }
const img=(f,m="image/jpeg")=>({type:"image",source:{type:"base64",media_type:m,data:fs.readFileSync(f).toString("base64")}});
const N=fs.readFileSync("trial/necropsy.txt","utf8"), P=fs.readFileSync("trial/persona.txt","utf8");
const nec=(photos,cfg,name)=>async()=>{ const x=await call({system:N,messages:[{role:"user",content:[{type:"text",text:`농가가 올린 부검 사진입니다.\n축종: 육계\n주령/일령: 20일령\n증상 및 농장 상황: 갑자기 폐사가 늘었어요\n사진 ${photos.length}장`},...photos.flatMap(([l,f])=>[{type:"text",text:`[사진] ${l}`},img(f)]),{type:"text",text:"위 사진과 정보를 바탕으로 지정된 JSON 형식으로만 예비 소견을 작성하세요."}]}],...cfg});
  let j=null; try{ j=JSON.parse(x.text.slice(x.text.indexOf("{"),x.text.lastIndexOf("}")+1)); }catch(e){}
  return `[부검 ${name}] ${x.info}\n  JSON=${!!j} ${j?`요약: ${j.summary}\n  의심: ${(j.suspected||[]).map(s=>s.name+"/"+s.likelihood).join(", ")} 긴급=${j.urgent}`:x.text.slice(-200)}`; };
const S1={type:"object",properties:{ok:{type:"boolean"},title:{type:"string"},text:{type:"string"},summary:{type:"string"}},required:["ok","title","text","summary"],additionalProperties:false};
const S2={type:"object",properties:{choice:{type:"integer"},reason:{type:"string"}},required:["choice","reason"],additionalProperties:false};
const ocr=(cfg,name)=>async()=>{ const x=await call({system:"양계 전문지 지면 사진의 글자를 그대로 옮겨 적습니다. title은 기사 제목, text는 본문을 인쇄된 순서대로, 광고·페이지 번호는 빼고, summary는 요점 2~4개를 '- '로 시작하는 짧은 구로. 읽을 수 없는 곳은 (판독 불가). 글자가 거의 없으면 ok=false.",messages:[{role:"user",content:[img("trial/ocr.png","image/png"),{type:"text",text:"이 지면(들)의 글자를 옮겨 적어 주세요."}]}],output_config:{format:{type:"json_schema",schema:S1}},...cfg});
  const j=JSON.parse(x.text), T=fs.readFileSync("trial/ocr.txt","utf8").split("\n"), sq=s=>s.replace(/\s+/g,""); return `[글 읽기 ${name}] ${x.info}\n  제목 ${sq(j.title)===sq(T[0])} 본문 ${T.slice(1).map(t=>sq(j.text).includes(sq(t)))} 광고포함=${j.text.includes("환풍기")} 요약=${JSON.stringify(j.summary)}`; };
const pick=(cfg,name)=>async()=>{ const f=["darkling","visceral-gout","red-mite","spotty-liver"]; const x=await call({system:"교육 자료에 붙일 대표 병변 사진을 후보 중 한 장 고릅니다. 알맞은 사진이 없으면 choice를 -1. reason은 한국어 한 문장.",messages:[{role:"user",content:[...f.flatMap((n,i)=>[{type:"text",text:`후보 ${i}`},img(`assets/dz/${n}.jpg`)]),{type:"text",text:"자료 내용\n질병: 닭진드기(와구모)"}]}],output_config:{format:{type:"json_schema",schema:S2}},...cfg}); return `[그림 고르기 ${name}] ${x.info}\n  정답 2 → ${x.text}`; };
const old={model:"claude-opus-5"};
const chat=async()=>{ const out=[]; const ms=[]; const qs=["겨울에 환기를 줄이면 왜 안 좋아요?","그럼 암모니아는 몇 ppm까지 괜찮아요?","깔짚이 젖었을 때는 어떻게 해요?"];
  for(const q of qs){ ms.push({role:"user",content:q}); const x=await call({model:"claude-sonnet-5-5",system:[{type:"text",text:P,cache_control:{type:"ephemeral"}}],messages:ms,max_tokens:2400,output_config:{effort:"low"},cache_control:{type:"ephemeral"}}); out.push(`[대화] ${x.info}`); ms.push({role:"assistant",content:x.text.slice(0,600)}); }
  const slid=[...ms.slice(1),{role:"user",content:"고마워요. 한 줄로 정리해 주세요."}];
  for(const [m,c] of [["claude-sonnet-5-5",{}],["claude-haiku-5-5",{fallbacks:undefined,betas:undefined}]]) try{ const x=await call({model:m,system:[{type:"text",text:P,cache_control:{type:"ephemeral"}}],messages:slid,max_tokens:1500,output_config:{effort:"low"},...c}); out.push(`[첫 줄이 닭의 답] 됨 ${x.info}`); }catch(e){ out.push(`[첫 줄이 닭의 답] ${m} 오류 ${e.status} ${e.message}`); }
  return out.join("\n"); };
const gout=[["간/비장","assets/dz/visceral-gout.jpg"]];
const ai=[["기타","assets/dz/hpai-signs.jpg"],["소장","assets/dz/hpai-pancreas.jpg"],["간/비장","assets/dz/hpai-fat.jpg"]];
const four=[["간/비장","assets/dz/spotty-liver.jpg"],["신장","assets/dz/visceral-gout.jpg"],["소장","assets/dz/gizzard-erosion.jpg"],["기타","assets/dz/hhs.jpg"]];
const jobs=[nec(ai,{...old,max_tokens:3000},"AI사진 3장 Opus5 3000"),nec(ai,{max_tokens:8000},"AI사진 3장 5.6 8000"),nec(ai.slice(0,1),{max_tokens:8000},"AI 겉모습 1장 5.6"),nec(four,{...old,max_tokens:3000},"4장 Opus5 3000"),nec(four,{max_tokens:8000},"4장 5.6 8000")];
for(const r of await Promise.allSettled(jobs.map(f=>f()))) console.log(r.status==="fulfilled"?r.value:"실패 "+(r.reason.status||"")+" "+r.reason.message);
console.log("CLAUDE_USAGE "+Object.entries(used).map(([m,a])=>`${m}=${a.join(",")}`).join(" "));
