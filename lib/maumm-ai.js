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
  async function call(model, key, prompt, system) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system || SAFE }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 4096 } }),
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
        try { const t = await call(m, key, p, sys); if (m !== pref) set(MODEL_KEY, m); return t; }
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
.mai .ft{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.mai .ft button{flex:1;min-height:46px;border:0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer;background:var(--mai,#2F6B5E);color:#fff}.mai .ft button.g{background:#EEF2F0;color:#1B2623}
.mai .out.md{white-space:normal}.mai .out.md h3{font-size:15px;margin:10px 0 4px}.mai .out.md p{margin:4px 0}.mai .out.md ul,.mai .out.md ol{margin:4px 0 6px;padding-left:20px}.mai .out{white-space:pre-wrap;background:#F6F8F7;border-radius:12px;padding:12px;margin-top:10px;font-size:14.5px;line-height:1.65}.mai .note{background:#FFF8E6;border:1px solid #F0D9A0;border-radius:12px;padding:10px;font-size:13px;margin:10px 0}
.mai ol{padding-left:20px;margin:6px 0}.mai a{color:#2F6B5E;font-weight:700}.mai .spin{display:inline-block;width:16px;height:16px;border:2px solid #cfd8d3;border-top-color:#2F6B5E;border-radius:50%;animation:mai-s 1s linear infinite;vertical-align:-3px;margin-right:6px}@keyframes mai-s{to{transform:rotate(360deg)}}`;
  function sheet(html, color) {
    if (!document.getElementById('mai-css')) { const s = document.createElement('style'); s.id = 'mai-css'; s.textContent = CSS; document.head.appendChild(s); }
    let bg = document.getElementById('mai-bg');
    if (!bg) { bg = document.createElement('div'); bg.id = 'mai-bg'; bg.className = 'mai-bg'; bg.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === bg) close(); }); document.body.appendChild(bg); }
    bg.innerHTML = `<div class="mai" style="--mai:${esc(color || '#2F6B5E')}">${html}</div>`; return bg.firstChild;
  }
  function close() { const b = document.getElementById('mai-bg'); if (b) b.remove(); }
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
      <div class="ft"><button class="g" id="mai-x">닫기</button><button class="g" id="mai-cp">📋 복사</button><button class="g" id="mai-ex">📥 저장 · 공유</button>${opt.onUse ? `<button id="mai-use">${esc(opt.useLabel || '이 내용 넣기')}</button>` : ''}<button class="g" id="mai-re">다시</button></div>`, opt.color);
    const out = sh.querySelector('#mai-out'); let text = '';
    const run = async () => {
      out.innerHTML = '<span class="spin"></span>분석 중… (10~30초)'; text = '';
      try { const b = await opt.build(); if (!b || !b.prompt) { out.textContent = b && b.empty ? b.empty : '분석할 자료가 없어요.'; return; }
        text = await ask(b.prompt, { names: b.names || opt.names, system: b.system }); if (typeof (b.unmask || opt.unmask) === 'function') text = (b.unmask || opt.unmask)(text); out.innerHTML = toHtml(text); out.classList.add('md'); }
      catch (e) { out.textContent = '⚠️ ' + e.message; if (e.code === 'nokey') setup({ color: opt.color }); }
    };
    sh.querySelector('#mai-x').onclick = close;
    sh.querySelector('#mai-re').onclick = run;
    sh.querySelector('#mai-cp').onclick = () => { if (!text) return; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { sh.querySelector('#mai-cp').textContent = '✅ 복사함'; }, () => {}); };
    sh.querySelector('#mai-ex').onclick = async (ev) => { if (!text) return; const b = ev.currentTarget; b.disabled = true; try { await exportText(opt.title || 'AI 분석', text, opt.color); } catch (e) { toastLike(sh, '⚠️ ' + e.message); } b.disabled = false; };
    const u = sh.querySelector('#mai-use'); if (u) u.onclick = () => { if (text) { opt.onUse(text); close(); } };
    run();
  }
  window.MAI = { has: () => !!get(KEY), setup, ask, panel, redact, close, toHtml, exportText,
    button: (label, cls) => `<button type="button" class="${cls || ''}" data-mai="1">${label || '🤖 AI 분석'}</button>` };
})();
