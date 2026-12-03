/* maumm-ai.js — AI 분석 공용 도구 (구글 Gemini 무료 키)
   - 키는 각 기기 브라우저에만 저장돼요 (앱 코드 · 서버에 넣지 않음). maummd.github.io 의 앱끼리는 한 번 넣으면 같이 써요.
   - 보내기 전에 이름 · 전화 · 이메일 · 주민번호를 가려요 (MAI.redact).
   - 무료 등급은 구글이 입력 내용을 서비스 개선에 쓸 수 있어요 → 실명 · 연락처는 절대 보내지 않아요.
   API: MAI.has() · MAI.setup() · MAI.ask(prompt,{system,names}) · MAI.panel({title,color,intro,build,names,unmask}) · MAI.redact(text,names) */
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : new URL('lib/', location.href).href;
  const KEY = 'maumm-ai-key', MODEL_KEY = 'maumm-ai-model';
  const MODELS = ['gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];
  const busy = (e) => e && (e.status === 503 || e.status === 500 || e.status === 502 || e.status === 504 || /high demand|overloaded|UNAVAILABLE|try again later/i.test(e.message || ''));
  const get = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const set = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { /* */ } };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SAFE = '당신은 한국의 정신건강 · 간호 · 사회복지 현장을 돕는 보조자입니다. 한국어로, 짧은 문단과 목록으로 답하세요. 주어진 자료에 없는 사실은 지어내지 말고, 진단을 내리지 말고 “선별 · 참고”임을 지키세요. 자해 · 자살 위험 신호가 보이면 맨 앞에 안전 확인(면담, 정신건강위기상담 109, 응급 119)을 먼저 적으세요. 가려진 이름(○○, 회원A 등)은 그대로 쓰세요.';

  function redact(text, names) {
    let t = String(text ?? '');
    t = t.replace(/\d{6}\s*-\s*[1-4]\d{6}/g, '[주민번호]').replace(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '[전화]').replace(/0\d{1,2}-\d{3,4}-\d{4}/g, '[전화]').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[이메일]');
    (names || []).filter((n) => n && String(n).trim().length >= 2).sort((a, b) => String(b).length - String(a).length).forEach((n, i) => {
      const code = typeof n === 'object' ? n.code : null, nm = typeof n === 'object' ? n.name : n;
      if (!nm || String(nm).length < 2) return;
      t = t.split(String(nm)).join(code || ('구성원' + String.fromCharCode(65 + (i % 26))));
    });
    return t;
  }
  async function call(model, key, prompt, system, extra) {
    extra = extra || {};
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system || SAFE }] }, contents: [{ role: 'user', parts: [...(extra.parts || []), { text: prompt }] }], generationConfig: { temperature: extra.temperature != null ? extra.temperature : 0.4, maxOutputTokens: extra.maxTokens || 4096 } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    const c = (j.candidates || [])[0];
    const txt = c && c.content && (c.content.parts || []).map((p) => p.text || '').join('').trim();
    if (!txt) { const e = new Error(c && c.finishReason === 'SAFETY' ? '안전 정책 때문에 답을 만들지 않았어요' : '빈 답이 왔어요'); e.status = 0; throw e; }
    return txt;
  }
  async function ask(prompt, opt) {
    opt = opt || {};
    const key = get(KEY); if (!key) { const e = new Error('AI 키가 없어요 — 설정에서 🤖 AI 연결을 해 주세요'); e.code = 'nokey'; throw e; }
    const p = redact(prompt, opt.names), sys = opt.system ? SAFE + '\n' + opt.system : SAFE;
    const pref = get(MODEL_KEY), list = [pref, ...MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
    let last;
    // 붐비거나(503) 없는 모델(404)이면 다음 무료 모델로, 한 바퀴 돌고도 붐비면 잠깐 쉬었다 한 번 더
    for (let round = 0; round < 2; round++) {
      for (const m of list) {
        try { const t = await call(m, key, p, sys, opt.extra); if (m !== pref) set(MODEL_KEY, m); return t; }
        catch (e) { last = e; if (e.status === 404 || (e.status === 400 && /model|not found|unsupported/i.test(e.message)) || busy(e) || (e.status === 429 && /model|quota.*model|per model/i.test(e.message))) continue; throw friendly(e); }
      }
      if (!busy(last)) break;
      await new Promise((r) => setTimeout(r, 2500));
    }
    throw friendly(last);
  }
  function friendly(e) {
    const m = String(e && e.message || e), s = e && e.status;
    const out = new Error(busy(e) ? '구글 AI가 지금 붐벼요 (키는 정상이에요). 1~2분 뒤 다시 눌러 주세요.' : s === 429 ? '무료 사용량을 잠시 다 썼어요. 1분쯤 뒤(하루 한도면 내일) 다시 해 주세요.' : (s === 400 && /api key|API_KEY/i.test(m)) || s === 403 ? 'AI 키가 맞지 않아요. 설정 → 🤖 AI 연결에서 키를 다시 넣어 주세요.' : /Failed to fetch|NetworkError/i.test(m) ? '인터넷 연결을 확인해 주세요.' : 'AI 분석에 실패했어요 — ' + m.slice(0, 120));
    out.status = s; return out;
  }

  const CSS = `.mai-bg{position:fixed;inset:0;z-index:2147482990;background:rgba(20,30,28,.45);display:flex;align-items:flex-end;justify-content:center;font:15px/1.6 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#1B2623}
.mai{background:#fff;border-radius:20px 20px 0 0;max-width:620px;width:100%;max-height:92vh;overflow:auto;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px))}
.mai h3{margin:0 0 8px;font-size:18px}.mai .m{color:#5B6B66;font-size:13px}.mai input{width:100%;box-sizing:border-box;font:inherit;padding:11px;border:1.5px solid #CFD8D3;border-radius:12px}
.mai .ft{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.mai .ft button{flex:1 1 calc(33% - 8px);min-width:84px;white-space:normal;word-break:keep-all;line-height:1.3;padding:8px 6px;min-height:46px;border:0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer;background:var(--mai,#2F6B5E);color:#fff}.mai .ft button.g{background:#EEF2F0;color:#1B2623}.mai .ft button.main{flex:1 1 100%;order:-1;font-size:16px}
.mai .out.md{white-space:normal}.mai .out.md h3{font-size:15px;margin:10px 0 4px}.mai .out.md p{margin:4px 0}.mai .out.md ul,.mai .out.md ol{margin:4px 0 6px;padding-left:20px}.mai .out{white-space:pre-wrap;background:#F6F8F7;border-radius:12px;padding:12px;margin-top:10px;font-size:14.5px;line-height:1.65}.mai .note{background:#FFF8E6;border:1px solid #F0D9A0;border-radius:12px;padding:10px;font-size:13px;margin:10px 0}
.mai ol{padding-left:20px;margin:6px 0}.mai a{color:#2F6B5E;font-weight:700}.mai .spin{display:inline-block;width:16px;height:16px;border:2px solid #cfd8d3;border-top-color:#2F6B5E;border-radius:50%;animation:mai-s 1s linear infinite;vertical-align:-3px;margin-right:6px}@keyframes mai-s{to{transform:rotate(360deg)}}`;
  function sheet(html, color) {
    if (!document.getElementById('mai-css')) { const s = document.createElement('style'); s.id = 'mai-css'; s.textContent = CSS; document.head.appendChild(s); }
    let bg = document.getElementById('mai-bg');
    if (!bg) { bg = document.createElement('div'); bg.id = 'mai-bg'; bg.className = 'mai-bg'; bg.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === bg) close(); }); document.body.appendChild(bg);
      // 휴대폰 '뒤로'를 누르면 아래 화면이 바뀌지 않고 이 창만 닫혀요
      try { history.pushState({ mai: 1 }, ''); bg._pushed = true; } catch (e) { /* */ }
      bg._pop = () => { if (skipPop > 0) { skipPop--; return; } bg._pushed = false; close(); }; window.addEventListener('popstate', bg._pop); }
    bg.innerHTML = `<div class="mai" style="--mai:${esc(color || '#2F6B5E')}">${html}</div>`; return bg.firstChild;
  }
  let skipPop = 0;
  function close() { const b = document.getElementById('mai-bg'); if (!b) return; window.removeEventListener('popstate', b._pop); b.remove(); if (b._pushed) { skipPop++; setTimeout(() => { skipPop = Math.max(0, skipPop - 1); }, 1500); try { history.back(); } catch (e) { /* */ } } }
  function toastLike(sh, msg) { const p = sh.querySelector('#mai-msg'); if (p) p.textContent = msg; }

  function setup(opt) {
    opt = opt || {}; const has = !!get(KEY);
    const sh = sheet(`<h3>🤖 AI 연결 (구글 Gemini 무료)</h3>
      <p class="m">${has ? '✅ 이 기기에 AI 키가 저장돼 있어요.' : 'AI 분석을 쓰려면 무료 키를 한 번 넣어 주세요. 키는 이 기기에만 저장돼요.'}</p>
      <ol style="font-size:14px"><li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>를 열고 구글 계정으로 로그인해요</li><li><b>Create API key</b>(API 키 만들기)를 눌러요</li><li>만들어진 키(AQ.… 또는 AIza…로 시작) 옆 <b>복사 📋</b>를 눌러 아래에 붙여 넣어요</li></ol>
      <input id="mai-k" type="password" autocomplete="off" placeholder="AQ.… 또는 AIza…" value="${has ? '••••••••••••' : ''}">
      <div class="note">🔒 무료 등급에서는 구글이 보낸 내용을 서비스 개선에 쓸 수 있어요. 그래서 앱이 보내기 전에 <b>이름 · 전화 · 이메일 · 주민번호를 자동으로 가려요.</b> 그래도 민감한 내용은 꼭 필요한 만큼만 분석해 주세요.</div>
      <p class="m" id="mai-msg"></p>
      <div class="ft">${has ? '<button class="g" id="mai-del">키 지우기</button>' : ''}<button class="g" id="mai-x">닫기</button><button id="mai-save">저장하고 시험하기</button></div>`, opt.color);
    sh.querySelector('#mai-x').onclick = close;
    const d = sh.querySelector('#mai-del'); if (d) d.onclick = () => { set(KEY, ''); set(MODEL_KEY, ''); close(); if (opt.onChange) opt.onChange(false); };
    sh.querySelector('#mai-save').onclick = async (e) => {
      const v = sh.querySelector('#mai-k').value.trim(); const b = e.currentTarget;
      if (v && !/^•+$/.test(v)) { if (!/^[\w.\-]{20,}$/.test(v)) { toastLike(sh, '키 전체를 복사해 붙여 넣어 주세요 (AQ. 또는 AIza로 시작해요). 앞뒤 빈칸 · 줄바꿈 없이요.'); return; } set(KEY, v); }
      if (!get(KEY)) { toastLike(sh, '키를 붙여 넣어 주세요.'); return; }
      b.disabled = true; b.innerHTML = '<span class="spin"></span>시험 중…';
      try { await ask('“연결 성공”이라고만 답하세요.'); toastLike(sh, '✅ 연결됐어요! 이제 AI 분석 버튼을 쓸 수 있어요.'); b.textContent = '완료'; b.disabled = false; b.onclick = close; if (opt.onChange) opt.onChange(true); }
      catch (x) { toastLike(sh, '⚠️ ' + x.message); b.disabled = false; b.textContent = '저장하고 시험하기'; }
    };
  }
  // AI 답(간단한 마크다운) → 문서용 HTML
  function toHtml(text) {
    const inl = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
    const out = []; let list = null;
    const flush = () => { if (list) { out.push(`<${list.t}>${list.i.map((x) => `<li>${x}</li>`).join('')}</${list.t}>`); list = null; } };
    String(text || '').split(/\r?\n/).forEach((ln) => {
      let m;
      if ((m = ln.match(/^\s*#{1,6}\s+(.*)/))) { flush(); out.push(`<h3>${inl(m[1])}</h3>`); }
      else if ((m = ln.match(/^\s*[-*•]\s+(.*)/))) { if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', i: [] }; } list.i.push(inl(m[1])); }
      else if ((m = ln.match(/^\s*\d+[.)]\s+(.*)/))) { if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', i: [] }; } list.i.push(inl(m[1])); }
      else if (!ln.trim()) flush();
      else { flush(); out.push(`<p>${inl(ln)}</p>`); }
    });
    flush(); return out.join('\n');
  }
  function docHtml(title, text, color) {
    const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    return `<style>body{font-family:'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#222;line-height:1.7;font-size:14px}h2{color:${color || '#2F6B5E'};border-bottom:2px solid ${color || '#2F6B5E'};padding-bottom:6px;margin:0 0 4px}h3{font-size:15.5px;margin:16px 0 6px;color:${color || '#2F6B5E'}}p{margin:6px 0}ul,ol{margin:4px 0 8px;padding-left:22px}.meta{color:#777;font-size:12px;margin-bottom:12px}.note{margin-top:18px;padding:8px 10px;background:#F6F6F2;border-radius:8px;color:#666;font-size:12px}</style>
<h2>🤖 ${esc(title)}</h2><div class="meta">작성일 ${ds} · AI(구글 Gemini) 참고용 초안</div>${toHtml(text)}
<div class="note">AI가 만든 참고용 초안이에요. 사실 · 표현은 담당자가 확인한 뒤 사용해 주세요. 이름 · 연락처는 가린 상태로 분석했어요.</div>`;
  }
  function exportLib() { if (window.MExport) return Promise.resolve(window.MExport); return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = BASE + 'maumm-export.js'; sc.onload = () => window.MExport ? res(window.MExport) : rej(new Error('내려받기 도구를 불러오지 못했어요')); sc.onerror = () => rej(new Error('내려받기 도구를 불러오지 못했어요')); document.head.appendChild(sc); }); }
  async function exportText(title, text, color) {
    const M = await exportLib(); const d = new Date();
    M.open(docHtml(title, text, color), `${title}_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`, { color, title: (title || 'AI 분석') + ' 저장 · 공유' });
  }
  // 분석 창: build() → {prompt, names, system}
  function panel(opt) {
    if (!get(KEY)) { setup({ color: opt.color, onChange: (ok) => ok && panel(opt) }); return; }
    const sh = sheet(`<h3>🤖 ${esc(opt.title || 'AI 분석')}</h3>${opt.intro ? `<p class="m">${esc(opt.intro)}</p>` : ''}
      <div class="out" id="mai-out"><span class="spin"></span>분석 중… (10~30초)</div>
      <p class="m" id="mai-msg" style="color:#B3261E"></p><p class="m" style="margin-top:8px">AI가 만든 참고용 초안이에요. 사실 · 표현을 꼭 확인해 주세요. 이름 · 연락처는 가리고 보냈어요.</p>
      <div class="ft">${opt.onUse ? `<button class="main" id="mai-use">✅ ${esc(opt.useLabel || '이 내용 넣기')}</button>` : ''}<button class="g" id="mai-cp">📋 복사</button><button class="g" id="mai-ex">📥 저장·공유</button><button class="g" id="mai-re">🔄 다시</button><button class="g" id="mai-x" style="flex-basis:100%">닫기</button></div>`, opt.color);
    const out = sh.querySelector('#mai-out'); let text = '';
    const run = async () => {
      out.innerHTML = '<span class="spin"></span>분석 중… (10~30초)'; text = '';
      try { const b = await opt.build(); if (!b || !b.prompt) { out.textContent = b && b.empty ? b.empty : '분석할 자료가 없어요.'; return; }
        text = await ask(b.prompt, { names: b.names || opt.names, system: b.system, extra: b.extra }); if (typeof (b.unmask || opt.unmask) === 'function') text = (b.unmask || opt.unmask)(text); out.innerHTML = toHtml(text); out.classList.add('md'); }
      catch (e) { out.textContent = '⚠️ ' + e.message; if (e.code === 'nokey') setup({ color: opt.color }); }
    };
    sh.querySelector('#mai-x').onclick = close;
    sh.querySelector('#mai-re').onclick = run;
    sh.querySelector('#mai-cp').onclick = () => { if (!text) return; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { sh.querySelector('#mai-cp').textContent = '✅ 복사함'; }, () => {}); };
    sh.querySelector('#mai-ex').onclick = async (ev) => { if (!text) return; const b = ev.currentTarget; b.disabled = true; try { await exportText(opt.title || 'AI 분석', text, opt.color); } catch (e) { toastLike(sh, '⚠️ ' + e.message); } b.disabled = false; };
    const u = sh.querySelector('#mai-use'); if (u) u.onclick = () => { if (text) { opt.onUse(text); close(); } };
    run();
  }
  // ---------- 🎙 녹음 · 음성 파일 → 받아쓰기 ----------
  // 15MB 이하는 요청에 바로 담고, 더 크면 구글 Files API에 잠깐 올렸다가 받아쓰기 뒤 바로 지워요(지우지 못해도 48시간 뒤 자동 삭제).
  const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  async function uploadFile(key, blob, mime, onStep) {
    onStep && onStep('파일 올리는 중…');
    const st = await fetch('https://generativelanguage.googleapis.com/upload/v1beta/files', { method: 'POST', headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(blob.size), 'X-Goog-Upload-Header-Content-Type': mime, 'Content-Type': 'application/json' }, body: JSON.stringify({ file: { display_name: 'maumm-audio' } }) });
    const url = st.headers.get('x-goog-upload-url'); if (!st.ok || !url) { const e = new Error('파일을 올리지 못했어요 (' + st.status + ')'); e.status = st.status; throw e; }
    const up = await fetch(url, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: blob });
    const j = await up.json().catch(() => ({})); const f = j.file; if (!f) throw new Error('파일을 올리지 못했어요');
    for (let i = 0; i < 60 && f.state === 'PROCESSING'; i++) { onStep && onStep('구글이 파일을 준비하는 중…'); await new Promise((r) => setTimeout(r, 3000)); const g = await (await fetch(`https://generativelanguage.googleapis.com/v1beta/${f.name}`, { headers: { 'x-goog-api-key': key } })).json().catch(() => ({})); if (g.state) f.state = g.state; }
    if (f.state === 'FAILED') throw new Error('구글이 이 파일을 읽지 못했어요 (형식을 확인해 주세요)');
    return f;
  }
  const delFile = (key, f) => f && fetch(`https://generativelanguage.googleapis.com/v1beta/${f.name}`, { method: 'DELETE', headers: { 'x-goog-api-key': key } }).catch(() => {});
  function audioMime(blob) { const t = (blob.type || '').split(';')[0]; if (t) return t.replace('audio/x-m4a', 'audio/mp4').replace('video/mp4', 'audio/mp4'); const n = (blob.name || '').toLowerCase(); return /\.mp3$/.test(n) ? 'audio/mp3' : /\.wav$/.test(n) ? 'audio/wav' : /\.(m4a|mp4|aac)$/.test(n) ? 'audio/mp4' : /\.ogg$/.test(n) ? 'audio/ogg' : /\.webm$/.test(n) ? 'audio/webm' : /\.flac$/.test(n) ? 'audio/flac' : 'audio/mpeg'; }
  async function transcribe(blob, opt) {
    opt = opt || {}; const key = get(KEY); if (!key) { const e = new Error('AI 키가 없어요 — 🤖 AI 연결을 먼저 해 주세요'); e.code = 'nokey'; throw e; }
    if (blob.size > 1.8e9) throw new Error('파일이 너무 커요 (2GB 이하)');
    const mime = audioMime(blob); let part, f = null;
    if (blob.size <= 15e6) { opt.onStep && opt.onStep('녹음을 보내는 중…'); part = { inline_data: { mime_type: mime, data: await b64(blob) } }; }
    else { f = await uploadFile(key, blob, mime, opt.onStep); part = { file_data: { mime_type: f.mimeType || mime, file_uri: f.uri } }; }
    opt.onStep && opt.onStep('받아쓰는 중… (녹음 길이에 따라 1~3분)');
    try {
      return await ask(`이 ${opt.kind || '상담 · 면담'} 녹음을 한국어로 빠짐없이 받아써 주세요.
규칙:
- 요약하거나 다듬지 말고 말한 그대로 쓰기 (말버릇 · 망설임은 줄여도 됨)
- 줄마다 [mm:ss] 시작 시각과 화자를 붙이기. 화자는 ${opt.speakers || '상담자, 내담자1, 내담자2 …'}처럼 역할로 구분하고, 확실하지 않으면 화자A · 화자B
- 사람 이름 · 전화번호 · 주소 · 학교 · 직장 이름은 [이름] · [연락처] · [주소] · [기관]으로 바꿔 쓰기
- 들리지 않는 부분은 [불명확]
- 받아쓴 내용 말고 다른 설명은 쓰지 않기`, { system: '전문 속기사입니다. 상담 녹취록을 정확하게 작성합니다.', extra: { parts: [part], maxTokens: 60000, temperature: 0.1 } });
    } finally { delFile(key, f); }
  }
  // 녹음하거나 파일을 고른 뒤 받아쓰기 → onText(받아쓴 글)
  function audio(opt) {
    opt = opt || {}; let rec = null, chunks = [], blob = null, t0 = 0, tick = null, stream = null;
    const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const sh = sheet(`<h3>🎙 ${esc(opt.title || '녹음 · 음성 파일 받아쓰기')}</h3>
      <p class="m">녹음하거나 휴대폰에 있는 음성 파일(m4a · mp3 · wav · 녹음기 앱 파일 등)을 올리면 AI가 화자별로 받아써요. 녹음 파일은 서버에 저장하지 않아요.</p>
      <div class="out" style="background:#FFF7E8;white-space:normal;font-size:13px">⚠️ <b>먼저 꼭 확인해 주세요</b><br>· 녹음은 <b>내담자(면담 대상자)의 동의</b>를 받은 경우에만 해 주세요.<br>· 녹음은 구글 Gemini로 보내져 받아쓰기돼요. <b>무료 키</b>는 구글이 서비스 개선에 쓰거나 사람이 검토할 수 있어요. 민감한 상담은 결제 등록된 키(유료 등급)를 쓰거나, 받아쓰기 대신 직접 요약해 주세요.<br>· 받아쓴 글에서 이름 · 연락처는 [이름]처럼 가려져요.</div>
      <label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0;font-size:14px"><input type="checkbox" id="mau-ok" style="width:auto;margin-top:4px"> 녹음 대상자의 동의를 받았고, 위 내용을 확인했어요.</label>
      <div class="ft"><button id="mau-rec">🎙 녹음 시작</button><button class="g" id="mau-file">📁 음성 파일 고르기</button></div>
      <input type="file" id="mau-in" accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.aac,.ogg,.webm,.flac,.amr,.3gp" hidden>
      <p class="m" id="mau-st" style="margin-top:8px"></p>
      <div id="mau-res" hidden><textarea id="mau-tx" style="width:100%;box-sizing:border-box;min-height:200px;font:inherit;font-size:14px;padding:10px;border:1.5px solid #CFD8D3;border-radius:12px"></textarea>
        <div class="ft"><button id="mau-use">${esc(opt.useLabel || '기록에 넣기')}</button>${opt.onAnalyze ? '<button class="g" id="mau-an">🔎 질적분석</button>' : ''}<button class="g" id="mau-dl">🎧 녹음 내려받기</button></div></div>
      <p class="m" id="mai-msg" style="color:#B3261E"></p>
      <div class="ft"><button class="g" id="mau-x">닫기</button></div>`, opt.color);
    const $q = (s) => sh.querySelector(s), st = (m) => { $q('#mau-st').innerHTML = m; };
    const ok = () => { if (!$q('#mau-ok').checked) { toastLike(sh, '동의 · 안내 확인에 체크해 주세요'); return false; } toastLike(sh, ''); if (!get(KEY)) { setup({ color: opt.color, onChange: () => audio(opt) }); return false; } return true; };
    const stop = () => { clearInterval(tick); try { stream && stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* */ } };
    const run = async (b) => {
      blob = b; $q('#mau-rec').disabled = $q('#mau-file').disabled = true;
      st(`<span class="spin"></span> ${b.size > 1e6 ? (b.size / 1e6).toFixed(1) + 'MB · ' : ''}준비 중…`);
      try {
        let tx = await transcribe(b, { kind: opt.kind, speakers: opt.speakers, onStep: (m) => st(`<span class="spin"></span> ${esc(m)}`) });
        tx = redact(tx, opt.names);
        $q('#mau-tx').value = tx; $q('#mau-res').hidden = false; st('✅ 받아쓰기 끝 — 틀린 곳을 고친 뒤 넣어 주세요. 이름은 가렸어요.');
      } catch (e) { st(''); toastLike(sh, '⚠️ ' + (e.message || e)); }
      $q('#mau-rec').disabled = $q('#mau-file').disabled = false;
    };
    $q('#mau-file').onclick = () => { if (ok()) $q('#mau-in').click(); };
    $q('#mau-in').onchange = (e) => { const f = e.target.files[0]; if (f) run(f); };
    $q('#mau-rec').onclick = async () => {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      if (!ok()) return;
      if (!navigator.mediaDevices || !window.MediaRecorder) { toastLike(sh, '이 브라우저는 녹음을 지원하지 않아요 — 휴대폰 녹음기 앱으로 녹음한 뒤 파일을 올려 주세요'); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { toastLike(sh, '마이크를 쓸 수 없어요 — 브라우저 · 앱의 마이크 권한을 허용해 주세요'); return; }
      const mt = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
      chunks = []; rec = new MediaRecorder(stream, mt ? { mimeType: mt, audioBitsPerSecond: 32000 } : undefined);
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => { stop(); $q('#mau-rec').textContent = '🎙 다시 녹음'; const b = new Blob(chunks, { type: (rec.mimeType || 'audio/webm').split(';')[0] }); run(b); };
      rec.start(1000); t0 = Date.now(); $q('#mau-rec').textContent = '⏹ 녹음 멈추고 받아쓰기';
      tick = setInterval(() => st(`🔴 녹음 중 ${fmtT((Date.now() - t0) / 1000)} · 화면을 켜 둔 채로 두세요`), 500);
    };
    $q('#mau-dl').onclick = () => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); const ext = (audioMime(blob).split('/')[1] || 'webm').replace('mpeg', 'mp3'); a.download = (blob.name || `녹음_${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.${ext}`); document.body.appendChild(a); a.click(); a.remove(); };
    $q('#mau-use').onclick = () => { const t = $q('#mau-tx').value.trim(); if (!t) return; stop(); close(); opt.onText && opt.onText(t); };
    const an = $q('#mau-an'); if (an) an.onclick = () => { const t = $q('#mau-tx').value.trim(); if (!t) return; stop(); opt.onAnalyze(t); };
    $q('#mau-x').onclick = () => { if (rec && rec.state === 'recording' && !confirm('녹음 중이에요. 멈추고 닫을까요?')) return; try { rec && rec.state === 'recording' && (rec.onstop = null, rec.stop()); } catch (e) { /* */ } stop(); close(); };
  }
  // 질적분석 (주제 분석) 프롬프트 — 상담 · 면담 기록 공용
  function qualPrompt(text, ctx) {
    return `다음은 ${ctx || '상담 · 면담'} 기록(녹취 · 메모)입니다. 질적 연구 방법(주제 분석, Braun & Clarke)에 따라 분석해 주세요.

## 형식
1. **한눈에 보기** — 3~4줄 요약
2. **코딩 → 범주 → 주제** — 표(주제 | 범주 | 대표 코드 | 근거 인용(짧게, [mm:ss] 있으면 함께))로 3~5개 주제
3. **정서 · 관계 패턴** — 반복되는 감정, 상호작용(누가 누구에게 어떻게), 가족 · 조직 체계 관점
4. **강점 · 자원 · 변화 대화** — 변화 의지(change talk), 이전보다 나아진 점
5. **위험 신호** — 자해 · 자살 · 폭력 · 학대 · 급성 악화 언급이 있으면 맨 위에 ⚠️로 먼저 쓰고 구체적 확인 질문 제시. 없으면 "뚜렷한 위험 언급 없음"
6. **개입 돌아보기** — 상담자(면담자)의 개입 중 효과적이었던 것과 놓친 지점
7. **다음 회기 제안** — 탐색할 질문 3개, 과제 · 개입 아이디어 2개
8. **SOAP 초안** — S / O / A / P 각 2~3줄
진단을 내리지 말고, 근거 없는 추측은 "가설"로 표시하세요.

## 기록
${text}`;
  }
  window.MAI = { has: () => !!get(KEY), setup, ask, panel, redact, close, toHtml, exportText, transcribe, audio, qualPrompt,
    button: (label, cls) => `<button type="button" class="${cls || ''}" data-mai="1">${label || '🤖 AI 분석'}</button>` };
})();
