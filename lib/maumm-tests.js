/* 마음엠 공용 심리 선별검사 (MTests)
   공개되어 자유롭게 쓸 수 있는 표준 선별 도구만 담았어요. 문항은 원문을 한국어로 옮긴 것이라
   표준화된 한국판과 표현이 조금 다를 수 있어요. 모든 결과는 '선별'이며 진단이 아니에요.
   - PHQ-9 우울 (Kroenke, Spitzer, Williams · Pfizer 공개)        - GAD-7 불안 (Spitzer 외 · Pfizer 공개)
   - PSS-10 지각된 스트레스 (Cohen · 비영리 사용 허용)              - ASRS v1.1 선별 6문항 성인 ADHD (WHO · 하버드 의대)
   - K-6 심리적 고통 (Kessler · 공개)                               - WHO-5 웰빙 지수 (WHO · 공개)
   - CBI 코펜하겐 소진 척도: 개인 · 업무 소진 (Kristensen 외 · 공개)

   MTests.open({ app, color, tests:[...ids], selfUse, who:[{id,name}], whoLabel, onSave(rec), history:{load, remove}, crisis:fn, note })
   MTests.history({...})   MTests.summary(rec)   MTests.TESTS
*/
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : '';
  const PAGE = 'https://maummd.github.io/test/';
  function reader() { if (window.MReader) return Promise.resolve(window.MReader); return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = BASE + 'maumm-reader.js'; sc.onload = () => res(window.MReader); sc.onerror = () => rej(new Error('보내기 도구를 불러오지 못했어요')); document.head.appendChild(sc); }); }
  function aiLib() { if (window.MAI) return Promise.resolve(window.MAI); return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = BASE + 'maumm-ai.js'; sc.onload = () => res(window.MAI); sc.onerror = () => rej(new Error('AI 도구를 불러오지 못했어요')); document.head.appendChild(sc); }); }
  function aiDetail(r) { const T = TESTS[r.test] || {}; return `[${T.title || r.title} (${T.name || ''})] ${r.date || ''}\n총점 ${r.total}${T.suffix || '점'} — ${r.band}${r.crisis ? ' (위기 문항 응답 있음)' : ''}${r.sub ? '\n하위: ' + JSON.stringify(r.sub) : ''}\n문항별 응답:\n` + (T.items || []).map((q, i) => `${i + 1}. ${q} → ${(T.opts || [])[(r.items || [])[i]] ?? '-'}`).join('\n'); }
  async function aiOpen(opt, title, build) { try { const M = await aiLib(); close(); M.panel({ title, color: C, intro: '선별 검사 결과를 해석하고 다음 단계를 제안해요. 진단이 아니에요.', build, onUse: null }); } catch (e) { toast(e.message); } }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const F4 = ['전혀 아니다', '며칠 동안', '일주일 이상', '거의 매일'];
  const PSS = ['전혀 없었다', '거의 없었다', '때때로 있었다', '자주 있었다', '매우 자주 있었다'];
  const K6 = ['전혀 없었다', '조금', '가끔', '자주', '항상'];
  const W5 = ['전혀 없었다', '가끔', '절반 이하', '절반 이상', '대부분', '항상'];
  const AS = ['전혀 없음', '드물게', '가끔', '자주', '매우 자주'];
  const CB = ['전혀 · 거의 없음', '드물게', '가끔', '자주', '항상'];
  const sum = (a) => a.reduce((s, v) => s + (+v || 0), 0);
  const band = (bands, t) => (bands.find(([a, z]) => t >= a && t <= z) || [0, 0, '', 0])[2];
  const lvl = (bands, t) => (bands.find(([a, z]) => t >= a && t <= z) || [0, 0, '', 0])[3];

  const TESTS = {
    phq9: { id: 'phq9', name: 'PHQ-9', title: '우울', icon: '🌧️', period: '지난 2주 동안, 다음 문제들로 얼마나 자주 불편을 겪으셨나요?', opts: F4, min: 0,
      items: ['일을 하는 것에 흥미나 즐거움이 거의 없다', '기분이 가라앉거나, 우울하거나, 희망이 없다고 느낀다', '잠들기 어렵거나 자주 깬다, 또는 너무 많이 잔다', '피곤하다고 느끼거나 기운이 거의 없다', '입맛이 없거나 너무 많이 먹는다', '내가 실패자라고 느끼거나, 나 자신이나 가족을 실망시켰다고 느낀다', '신문을 읽거나 TV를 보는 것 같은 일에 집중하기 어렵다', '다른 사람이 알아챌 만큼 말이나 행동이 느려졌다. 또는 반대로 너무 안절부절못해서 평소보다 많이 움직였다', '차라리 죽는 것이 낫겠다는 생각, 또는 어떻게든 나를 해치려는 생각을 했다'],
      bands: [[0, 4, '정상 범위', 0], [5, 9, '가벼운 우울', 1], [10, 14, '중간 정도 우울', 2], [15, 19, '중간 이상 우울', 3], [20, 27, '심한 우울', 4]], max: 27,
      crisis: (a) => +a[8] >= 1, crisisMsg: '9번 문항(죽음 · 자해에 대한 생각)에 응답했어요.',
      advice: ['5~9점: 생활 리듬 · 휴식을 살피고 2주 뒤 다시 해 보세요.', '10점 이상: 상담이나 정신건강의학과 진료로 정확한 평가를 받아 보시길 권해요.'], ref: 'Kroenke K, Spitzer RL, Williams JBW. PHQ-9 (2001) · Pfizer 공개' },
    gad7: { id: 'gad7', name: 'GAD-7', title: '불안', icon: '🌪️', period: '지난 2주 동안, 다음 문제들로 얼마나 자주 불편을 겪으셨나요?', opts: F4, min: 0,
      items: ['초조하거나 불안하거나 조마조마하게 느낀다', '걱정하는 것을 멈추거나 조절할 수가 없다', '여러 가지 것들에 대해 걱정을 너무 많이 한다', '편하게 있기가 어렵다', '너무 안절부절못해서 가만히 있기가 힘들다', '쉽게 짜증이 나거나 쉽게 화가 난다', '마치 끔찍한 일이 생길 것처럼 두렵게 느껴진다'],
      bands: [[0, 4, '정상 범위', 0], [5, 9, '가벼운 불안', 1], [10, 14, '중간 정도 불안', 2], [15, 21, '심한 불안', 4]], max: 21,
      advice: ['10점 이상: 불안 증상에 대해 전문가 평가를 받아 보시길 권해요.'], ref: 'Spitzer RL 외. GAD-7 (2006) · Pfizer 공개' },
    pss10: { id: 'pss10', name: 'PSS-10', title: '스트레스', icon: '🔥', period: '지난 한 달 동안, 다음과 같은 일이 얼마나 자주 있었나요?', opts: PSS, min: 0,
      items: ['예상치 못한 일이 생겨서 기분이 상한 적이', '살면서 중요한 일들을 내가 조절할 수 없다고 느낀 적이', '신경이 예민해지고 스트레스를 받고 있다고 느낀 적이', '개인적인 문제를 다루는 내 능력에 자신감을 느낀 적이', '일이 내 뜻대로 되어 가고 있다고 느낀 적이', '내가 해야 할 일들을 감당할 수 없다고 느낀 적이', '일상에서 짜증 나는 일들을 잘 다스릴 수 있었던 적이', '내가 상황을 잘 장악하고 있다고 느낀 적이', '내가 어쩔 수 없는 일 때문에 화가 난 적이', '어려운 일들이 너무 많이 쌓여서 이겨 낼 수 없다고 느낀 적이'],
      reverse: [3, 4, 6, 7], bands: [[0, 13, '낮은 스트레스', 0], [14, 26, '중간 스트레스', 2], [27, 40, '높은 스트레스', 4]], max: 40,
      advice: ['4 · 5 · 7 · 8번은 거꾸로 계산해요(자주 있을수록 점수가 낮아요).', '27점 이상: 스트레스를 줄일 방법과 도움을 함께 찾아보세요.'], ref: 'Cohen S, Kamarck T, Mermelstein R. Perceived Stress Scale (1983) · 비영리 · 교육용 사용 허용' },
    asrs6: { id: 'asrs6', name: 'ASRS 선별', title: '성인 ADHD', icon: '⚡', period: '지난 6개월 동안 얼마나 자주 그랬는지 골라 주세요. (만 18세 이상)', opts: AS, min: 0,
      items: ['일의 어려운 부분을 끝낸 뒤, 마무리 짓는 데 어려움을 겪은 적이', '정리 정돈이 필요한 일을 할 때, 순서대로 해 나가기 어려웠던 적이', '약속이나 해야 할 일을 기억하는 데 어려움을 겪은 적이', '생각을 많이 해야 하는 일을 피하거나 미룬 적이', '오래 앉아 있어야 할 때 손발을 꼼지락거리거나 몸을 비튼 적이', '마치 모터가 달린 것처럼 지나치게 활동적이거나 무언가를 해야만 할 것처럼 느낀 적이'],
      score: (a) => a.reduce((n, v, i) => n + ((i < 3 ? +v >= 2 : +v >= 3) ? 1 : 0), 0), unit: '6문항 중 해당 문항 수', suffix: '개', max: 6,
      bands: [[0, 3, 'ADHD 가능성 낮음', 0], [4, 6, 'ADHD 가능성 있음 — 전문 평가 권장', 3]],
      advice: ['1~3번은 ‘가끔’ 이상, 4~6번은 ‘자주’ 이상이면 해당 문항으로 세요. 4개 이상이면 성인 ADHD 가능성이 있어요.', '아동 · 청소년은 이 검사를 쓰지 않아요 — 소아청소년 전문 평가를 받으세요.'], ref: 'WHO Adult ADHD Self-Report Scale v1.1 Screener (Kessler 외, 2005)' },
    k6: { id: 'k6', name: 'K-6', title: '심리적 고통', icon: '🌫️', period: '지난 30일 동안, 다음과 같이 느낀 적이 얼마나 자주 있었나요?', opts: K6, min: 0,
      items: ['신경이 예민하다고 느꼈다', '절망적이라고 느꼈다', '안절부절못하거나 가만히 있지 못했다', '너무 우울해서 기운을 낼 수 없었다', '모든 일이 힘들게 느껴졌다', '내가 쓸모없는 사람이라고 느꼈다'],
      bands: [[0, 4, '낮은 수준', 0], [5, 12, '중간 정도의 고통', 2], [13, 24, '심한 고통', 4]], max: 24, crisis: (a) => sum(a) >= 13, crisisMsg: '심한 심리적 고통 범위예요.',
      advice: ['13점 이상: 전문가 상담을 꼭 받아 보세요.'], ref: 'Kessler RC 외. K6 (2002) · 공개' },
    who5: { id: 'who5', name: 'WHO-5', title: '웰빙(마음 건강)', icon: '🌱', period: '지난 2주 동안 얼마나 자주 그랬나요?', opts: W5, min: 0, higherBetter: true,
      items: ['즐겁고 기분이 좋았다', '차분하고 편안했다', '활기차고 활동적이었다', '상쾌하게 잠에서 깼다', '일상이 흥미로운 일들로 채워져 있었다'],
      score: (a) => sum(a) * 4, unit: '100점 만점 (원점수 × 4)', max: 100,
      bands: [[0, 28, '낮은 웰빙 — 우울 평가 권장', 4], [29, 50, '웰빙이 낮은 편', 2], [51, 100, '양호', 0]],
      advice: ['높을수록 좋아요. 50점 이하면 우울 선별(PHQ-9)도 함께 해 보세요.'], ref: 'WHO-5 Well-Being Index (WHO, 1998) · 공개' },
    cbi: { id: 'cbi', name: 'CBI', title: '소진(번아웃)', icon: '🕯️', period: '요즘 얼마나 자주 그런가요?', opts: CB, min: 0,
      items: ['피곤하다고 느낀다', '몸이 지쳤다고 느낀다', '마음이 지쳤다고 느낀다', '“더 이상은 못 하겠다”고 생각한다', '기진맥진하다고 느낀다', '몸이 약해져서 병에 걸리기 쉽다고 느낀다',
        '일 때문에 마음이 지친다', '일 때문에 녹초가 된다', '일 때문에 좌절감을 느낀다', '근무가 끝나면 기진맥진하다', '아침에 또 하루 일할 생각만 해도 지친다', '근무 시간의 매 순간이 힘들게 느껴진다', '쉬는 시간에 가족이나 친구를 위해 쓸 기운이 충분하다'],
      reverse: [12], score: (a) => { const v = (i) => (a[i] * 25); const p = [0, 1, 2, 3, 4, 5].reduce((s, i) => s + v(i), 0) / 6, w = [6, 7, 8, 9, 10, 11, 12].reduce((s, i) => s + v(i), 0) / 7; return Math.round(Math.max(p, w)); },
      sub: (a) => { const v = (i) => (a[i] * 25); return { '개인 소진': Math.round([0, 1, 2, 3, 4, 5].reduce((s, i) => s + v(i), 0) / 6), '업무 소진': Math.round([6, 7, 8, 9, 10, 11, 12].reduce((s, i) => s + v(i), 0) / 7) }; },
      unit: '100점 만점 · 개인 · 업무 소진 중 높은 쪽', max: 100, bands: [[0, 49, '낮음', 0], [50, 74, '중간 소진', 2], [75, 99, '높은 소진', 3], [100, 100, '심한 소진', 4]],
      advice: ['50점 이상이면 소진 신호예요. 휴식 · 업무 조정 · 상담을 함께 살펴보세요.'], ref: 'Kristensen TS 외. Copenhagen Burnout Inventory (2005) · 공개' },
  };
  function scoreOf(T, ans) {
    const a = ans.map((v, i) => (T.reverse && T.reverse.includes(i) ? (T.opts.length - 1 - v) : v));
    const total = T.score ? T.score(a) : sum(a);
    return { total, band: band(T.bands, total), level: lvl(T.bands, total), sub: T.sub ? T.sub(a) : null, crisis: !!(T.crisis && T.crisis(ans)) };
  }
  const CRISIS_SELF = '많이 힘드셨겠어요. 혼자 견디지 마세요. 지금 이야기 나눌 수 있어요 — 자살예방상담 109 (24시간), 정신건강위기상담 1577-0199. 위급하면 119.';
  const CRISIS_PRO = '오늘 안에 안전(자살 · 자해 위험) 평가를 하고, 필요하면 109 · 1577-0199 · 지역 정신건강복지센터로 연결하세요.';
  const LV = ['#2E9E6B', '#7DB33F', '#E3A21A', '#E2702A', '#C8423A'];

  // ---- 화면 ----
  const CSS = `.mt5-bg{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9998;display:flex;align-items:flex-end;justify-content:center;font-family:inherit}
.mt5{background:#fff;color:#1B2623;width:100%;max-width:620px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 22px;font-size:16px;line-height:1.55}
@media(min-width:700px){.mt5-bg{align-items:center}.mt5{border-radius:22px}}
.mt5 h3{margin:0 0 4px;font-size:20px}.mt5 .m{color:#5B6762;font-size:14px;margin:2px 0}.mt5 button{font:inherit;cursor:pointer}
.mt5 .b{background:var(--mt5,#2F6B5E);color:#fff;border:0;border-radius:14px;padding:12px 16px;font-weight:700}.mt5 .b.g{background:#EDF2EF;color:#24433B}.mt5 .b.r{background:#FBE7E5;color:#A33A30}
.mt5 .tg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}.mt5 .tc{border:1px solid #E1E6DF;border-radius:16px;padding:12px;background:#FBFCFA;text-align:left}.mt5 .tc i{font-style:normal;font-size:26px}.mt5 .tc b{display:block;font-size:16px}.mt5 .tc span{font-size:12.5px;color:#5B6762}
.mt5 .pg{height:8px;background:#E7ECE6;border-radius:9px;overflow:hidden;margin:10px 0 14px}.mt5 .pg i{display:block;height:100%;background:var(--mt5,#2F6B5E);transition:width .2s}
.mt5 .q{font-size:19px;font-weight:700;margin:6px 0 14px;line-height:1.45;min-height:56px}.mt5 .op{display:grid;gap:8px}.mt5 .op button{border:2px solid #DDE3DC;background:#fff;border-radius:14px;padding:14px;text-align:left;font-size:17px;display:flex;gap:10px;align-items:center}
.mt5 .op button.on{border-color:var(--mt5,#2F6B5E);background:#EEF6F2;font-weight:700}.mt5 .op button small{margin-left:auto;color:#8A938E;font-size:13px}
.mt5 .res{border-radius:18px;padding:16px;margin:10px 0;color:#fff}.mt5 .res b{font-size:34px;display:block;line-height:1.1}.mt5 .res span{font-size:17px;font-weight:700}
.mt5 .scale{display:flex;height:10px;border-radius:9px;overflow:hidden;margin:10px 0 4px}.mt5 .scale i{flex:1}.mt5 .mk{position:relative;height:14px}.mt5 .mk i{position:absolute;top:0;width:3px;height:14px;background:#1B2623;border-radius:2px}
.mt5 .alert{background:#FDE8E6;color:#8E2C22;border-radius:14px;padding:12px;font-weight:700;margin:10px 0}.mt5 .alert a{color:#8E2C22}.mt5 .note{background:#F3F6F2;border-radius:12px;padding:10px 12px;font-size:14px;color:#43514B;margin:8px 0}
.mt5 .ft{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:14px}.mt5 select{font:inherit;font-size:16px;padding:9px 10px;border:1px solid #D3D9D2;border-radius:12px;width:100%}
.mt5 .hi{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #E3E7E1;border-radius:14px;margin:6px 0;cursor:pointer;background:#FBFCFA}.mt5 .hi .t{flex:1}.mt5 .hi .t span{display:block;font-size:13px;color:#5B6762}.mt5 .dot{width:12px;height:12px;border-radius:50%;flex:none}`;
  let C = '#2F6B5E';
  function sheet(html) {
    if (!document.getElementById('mt5-css')) { const s = document.createElement('style'); s.id = 'mt5-css'; s.textContent = CSS; document.head.appendChild(s); }
    let bg = document.getElementById('mt5-bg'); if (!bg) { bg = document.createElement('div'); bg.id = 'mt5-bg'; bg.className = 'mt5-bg'; bg.addEventListener('click', (e) => e.stopPropagation()); document.body.appendChild(bg); }
    bg.innerHTML = `<div class="mt5" style="--mt5:${esc(C)}">${html}</div>`; bg.firstChild.scrollTop = 0; return bg.firstChild;
  }
  function close() { const bg = document.getElementById('mt5-bg'); if (bg) bg.remove(); }
  function toast(m) { let t = document.getElementById('mt5-t'); if (!t) { t = document.createElement('div'); t.id = 'mt5-t'; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1B2623;color:#fff;padding:10px 16px;border-radius:12px;z-index:10002;font-size:15px;max-width:86vw;text-align:center'; document.body.appendChild(t); } t.textContent = m; t.style.display = 'block'; clearTimeout(t._t); t._t = setTimeout(() => { t.style.display = 'none'; }, 2600); }

  function open(opt) {
    opt = Object.assign({ tests: Object.keys(TESTS) }, opt); if (opt.color) C = opt.color;
    const list = opt.tests.map((k) => TESTS[k]).filter(Boolean);
    const sh = sheet(`<h3>🩺 마음 검사</h3><p class="m">${esc(opt.note || '지금 내 마음 상태를 간단히 살펴봐요. 결과는 선별 참고용이며 진단이 아니에요.')}</p>
      <div class="tg">${list.map((T) => `<button class="tc" data-t="${T.id}"><i>${T.icon}</i><b>${esc(T.title)}</b><span>${esc(T.name)} · ${T.items.length}문항 · 약 ${Math.max(1, Math.round(T.items.length / 4))}분</span></button>`).join('')}</div>
      ${opt.send !== false ? `<div class="note" style="margin-top:12px">📤 <b>${esc(opt.sendLabel || '회원에게 보내기')}</b>: 검사 링크를 문자 · 카카오톡 · 메일로 보내면 회원이 자기 휴대폰에서 검사하고, 결과를 다시 보내 줘요.${opt.onSave && !opt.anonymous ? ' 받은 결과는 <b>📥 받은 결과 넣기</b>로 저장해요.' : ''}</div>` : ''}
      <div class="ft">${opt.send !== false ? `<button class="b" id="mt5-snd">📤 ${esc(opt.sendLabel || '회원에게 보내기')}</button>` : ''}${opt.onSave && !opt.anonymous && opt.send !== false ? '<button class="b g" id="mt5-rcv">📥 받은 결과 넣기</button>' : ''}${opt.history ? '<button class="b g" id="mt5-h">🗂️ 지난 결과</button>' : ''}<button class="b g" id="mt5-x">닫기</button></div>`);
    sh.querySelector('#mt5-x').onclick = close;
    const sn = sh.querySelector('#mt5-snd'); if (sn) sn.onclick = () => sendSheet(opt);
    const rv = sh.querySelector('#mt5-rcv'); if (rv) rv.onclick = () => receive(opt);
    const h = sh.querySelector('#mt5-h'); if (h) h.onclick = () => history(Object.assign({}, opt.history, { color: opt.color, selfUse: opt.selfUse, back: () => open(opt) }));
    sh.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => intro(opt, TESTS[b.dataset.t]); });
  }
  function intro(opt, T) {
    const st = { who: opt.who && opt.who.length === 1 ? opt.who[0].id : '' };
    const sh = sheet(`<h3>${T.icon} ${esc(T.title)} 검사 <span class="m">${esc(T.name)}</span></h3><p class="m">${esc(T.period)}</p>
      <div class="note">${T.items.length}문항이에요. 한 문항씩 떠오르는 대로 답해 주세요. 정답은 없어요.${T.id === 'asrs6' ? '<br>만 18세 이상 성인용이에요.' : ''}</div>
      ${opt.who && opt.who.length > 1 ? `<label class="m" style="display:block;margin-top:8px">${esc(opt.whoLabel || '검사하는 사람')}</label><select id="mt5-w"><option value="">고르기</option>${opt.who.map((w) => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('')}</select>` : ''}
      <div class="ft"><button class="b g" id="mt5-bk">‹ 검사 목록</button><button class="b" id="mt5-go">시작하기</button></div>`);
    sh.querySelector('#mt5-bk').onclick = () => (opt.queue ? opt.onBack && opt.onBack() : open(opt));
    if (opt.queue) sh.querySelector('#mt5-bk').textContent = '‹ 처음으로';
    sh.querySelector('#mt5-go').onclick = () => { const w = sh.querySelector('#mt5-w'); if (w) { st.who = w.value; if (!st.who) { toast((opt.whoLabel || '검사하는 사람') + '을 골라 주세요'); return; } } ask(opt, T, Array(T.items.length).fill(null), 0, st); };
  }
  function ask(opt, T, ans, i, st) {
    const n = T.items.length;
    const sh = sheet(`<div class="m">${T.icon} ${esc(T.title)} · ${i + 1} / ${n}</div><div class="pg"><i style="width:${Math.round(i / n * 100)}%"></i></div>
      <p class="m" style="margin-bottom:0">${esc(T.period)}</p><div class="q">${esc(T.items[i])}</div>
      <div class="op">${T.opts.map((o, v) => `<button data-mtv="${v}" class="${ans[i] === v ? 'on' : ''}"><span>${esc(o)}</span><small>${T.reverse || T.score ? '' : v + '점'}</small></button>`).join('')}</div>
      <div class="ft" style="justify-content:space-between"><button class="b g" id="mt5-p">${i ? '‹ 이전 문항' : '‹ 그만하기'}</button>${ans[i] != null && i < n - 1 ? '<button class="b g" id="mt5-n">다음 ›</button>' : ''}</div>`);
    sh.querySelectorAll('[data-mtv]').forEach((b) => { b.onclick = () => { ans[i] = +b.dataset.mtv; b.classList.add('on'); setTimeout(() => (i < n - 1 ? ask(opt, T, ans, i + 1, st) : result(opt, T, ans, st)), 170); }; });
    sh.querySelector('#mt5-p').onclick = () => (i ? ask(opt, T, ans, i - 1, st) : intro(opt, T));
    const nx = sh.querySelector('#mt5-n'); if (nx) nx.onclick = () => ask(opt, T, ans, i + 1, st);
  }
  function resultHtml(T, r, opt) {
    const color = LV[Math.min(4, r.level)], pct = Math.max(0, Math.min(100, r.total / T.max * 100));
    const seg = T.bands.map(([a, z, , l]) => `<i style="background:${LV[Math.min(4, l)]};flex:${z - a + 1}"></i>`).join('');
    return `<div class="res" style="background:${color}"><b>${r.total}${T.suffix || '점'}</b><span>${esc(r.band)}</span><div style="font-size:13px;opacity:.9">${esc(T.name)} ${T.title} · ${T.unit ? esc(T.unit) : `${T.max}점 만점`}</div></div>
      <div class="scale">${seg}</div><div class="mk"><i style="left:calc(${pct}% - 1px)"></i></div>
      ${r.sub ? `<p class="m">${Object.entries(r.sub).map(([k, v]) => `${esc(k)} <b>${v}</b>`).join(' · ')}</p>` : ''}
      ${r.crisis ? `<div class="alert">⚠️ ${esc(T.crisisMsg || '')} ${esc(opt.selfUse ? CRISIS_SELF : CRISIS_PRO)}${opt.selfUse ? '<br><a href="tel:109">📞 109 전화하기</a> · <a href="tel:15770199">📞 1577-0199</a>' : ''}</div>` : ''}
      <div class="note">${T.advice.map(esc).join('<br>')}<br><b>선별 검사예요. 진단은 전문가 면담으로 해요.</b></div>
      <p class="m" style="font-size:12px">출처: ${esc(T.ref)}</p>`;
  }
  function result(opt, T, ans, st) {
    const r = scoreOf(T, ans), w = (opt.who || []).find((x) => x.id === st.who);
    const rec = { id: 't' + Date.now().toString(36), test: T.id, name: T.name, title: T.title, date: today(), at: new Date().toISOString(), items: ans.slice(), total: r.total, band: r.band, level: r.level, sub: r.sub, crisis: r.crisis, who: w ? { id: w.id, name: w.name } : null };
    if (opt.queue) {
      opt.done = (opt.done || []).filter((x) => x.test !== T.id).concat([rec]);
      const next = opt.queue.find((k) => !opt.done.some((x) => x.test === k));
      const s2 = sheet(`<div class="m">${opt.done.length} / ${opt.queue.length} 검사 끝</div><h3>${T.icon} ${esc(T.title)} 결과</h3>${resultHtml(T, r, opt)}
        <div class="ft"><button class="b g" id="mt5-again">다시 하기</button>${next ? `<button class="b" id="mt5-next">다음 검사: ${esc(TESTS[next].title)} ›</button>` : '<button class="b" id="mt5-fin">✅ 다 했어요 · 결과 보내기 ›</button>'}</div>`);
      s2.querySelector('#mt5-again').onclick = () => ask(opt, T, Array(T.items.length).fill(null), 0, st);
      const nx = s2.querySelector('#mt5-next'); if (nx) nx.onclick = () => intro(opt, TESTS[next]);
      const fn = s2.querySelector('#mt5-fin'); if (fn) fn.onclick = () => opt.onAllDone(opt.done);
      return;
    }
    const sh = sheet(`<h3>${T.icon} ${esc(T.title)} 결과${w ? ` · ${esc(w.name)}` : ''}</h3>${resultHtml(T, r, opt)}
      <div class="ft"><button class="b g" id="mt5-again">다시 하기</button><button class="b g" id="mt5-list">다른 검사</button>${opt.onSave ? '<button class="b" id="mt5-s">💾 결과 저장</button>' : ''}</div>`);
    sh.querySelector('#mt5-again').onclick = () => ask(opt, T, Array(T.items.length).fill(null), 0, st);
    sh.querySelector('#mt5-list').onclick = () => open(opt);
    const sv = sh.querySelector('#mt5-s');
    if (sv) sv.onclick = async () => { sv.disabled = true; try { await opt.onSave(rec); toast(opt.doneMsg || '결과를 저장했어요'); sv.textContent = '✅ 저장했어요'; } catch (e) { sv.disabled = false; toast('저장하지 못했어요 — ' + (e.message || e)); } };
  }
  function summary(rec) {
    const T = TESTS[rec.test] || { name: rec.name, title: rec.title, items: [] };
    return [`[${T.name} ${T.title}] ${rec.date}${rec.who ? ' · ' + rec.who.name : ''}`, `결과: ${rec.total}${T.suffix === '개' ? '개 문항 해당' : '점'} — ${rec.band}`, rec.sub ? Object.entries(rec.sub).map(([k, v]) => `${k} ${v}`).join(' · ') : '', `문항: ${(rec.items || []).map((v, i) => `${i + 1})${v}`).join(' ')}`, rec.crisis ? '※ 안전 확인이 필요한 응답이 있어요' : '', '선별 검사 결과이며 진단이 아닙니다.'].filter(Boolean).join('\n');
  }
  async function history(opt) {
    opt = opt || {}; if (opt.color) C = opt.color; let recs = []; try { recs = (await opt.load()) || []; } catch (e) { recs = []; }
    recs = recs.slice().sort((a, b) => String(b.at || b.date).localeCompare(String(a.at || a.date)));
    const by = {}; recs.slice().reverse().forEach((r) => { const k = r.test + '|' + (r.who ? r.who.id : ''); (by[k] = by[k] || []).push(r); });
    const trend = (r) => { const l = by[r.test + '|' + (r.who ? r.who.id : '')] || [], i = l.indexOf(r); if (i < 1) return ''; const d = r.total - l[i - 1].total, T = TESTS[r.test] || {}; if (!d) return ' · 지난번과 같음'; const better = T.higherBetter ? d > 0 : d < 0; return ` · 지난번보다 ${d > 0 ? '+' : ''}${d} ${better ? '🙂' : '⚠️'}`; };
    const sh = sheet(`<h3>🗂️ ${esc(opt.title || '지난 검사 결과')}</h3>${recs.length ? recs.map((r, i) => `<div class="hi" data-r="${i}"><span class="dot" style="background:${LV[Math.min(4, r.level || 0)]}"></span><div class="t"><b>${esc((TESTS[r.test] || {}).title || r.title || r.name)} ${r.total}</b><span>${esc(r.date)}${r.who ? ' · ' + esc(r.who.name) : ''} · ${esc(r.band)}${trend(r)}${r.crisis ? ' · <b style="color:#B03A3A">안전 확인</b>' : ''}</span></div><span>›</span></div>`).join('') : '<p class="m">아직 저장한 결과가 없어요.</p>'}
      <div class="ft">${recs.length && opt.ai !== false ? '<button class="b g" id="mt5-ai">🤖 AI 종합</button>' : ''}${opt.back ? '<button class="b g" id="mt5-bk">‹ 검사 목록</button>' : ''}<button class="b" id="mt5-x">닫기</button></div>`);
    sh.querySelector('#mt5-x').onclick = close; const bk = sh.querySelector('#mt5-bk'); if (bk) bk.onclick = opt.back;
    const ai = sh.querySelector('#mt5-ai'); if (ai) ai.onclick = () => { const names = [...new Set(recs.map((r) => r.who && r.who.name).filter(Boolean))]; const code = new Map(names.map((n, i) => [n, '대상' + String.fromCharCode(65 + (i % 26))]));
      aiOpen(opt, 'AI 검사 결과 종합', () => ({ names: names.map((n) => ({ name: n, code: code.get(n) })), prompt: `아래는 한 기관에서 실시한 심리 선별검사 결과 목록입니다 (최근순, 최대 60건). 다음을 정리하세요.\n1) 사람별 · 검사별 현재 상태와 변화 추세 (좋아짐/나빠짐)\n2) 우선 확인이 필요한 사람 (위기 문항, 높은 단계, 악화) — 이유와 함께\n3) 기관 차원에서 해볼 지원 (교육 · 면담 · 연계) 3~5개\n\n` + recs.slice(0, 60).map((r) => `- ${r.date} ${r.who ? code.get(r.who.name) || '대상' : '본인'} · ${(TESTS[r.test] || {}).title || r.title}: ${r.total}${(TESTS[r.test] || {}).suffix || '점'} ${r.band}${r.crisis ? ' ⚠️위기문항' : ''}`).join('\n') })); };
    sh.querySelectorAll('[data-r]').forEach((d) => { d.onclick = () => { const r = recs[d.dataset.r], T = TESTS[r.test];
      const s2 = sheet(`<h3>${T ? T.icon : '🩺'} ${esc(T ? T.title : r.name)} · ${esc(r.date)}${r.who ? ' · ' + esc(r.who.name) : ''}</h3>${T ? resultHtml(T, r, opt) : ''}
        <div class="ft">${opt.remove ? '<button class="b r" id="mt5-del" style="margin-right:auto">지우기</button>' : ''}${opt.ai !== false ? '<button class="b g" id="mt5-ai1">🤖 AI 해석</button>' : ''}<button class="b g" id="mt5-snd">📤 보내기</button><button class="b g" id="mt5-bl">‹ 목록</button></div>`);
      s2.querySelector('#mt5-bl').onclick = () => history(opt);
      const a1 = s2.querySelector('#mt5-ai1'); if (a1) a1.onclick = () => { const prev = (by[r.test + '|' + (r.who ? r.who.id : '')] || []).filter((x) => x !== r).slice(-4);
        aiOpen(opt, 'AI 검사 해석', () => ({ names: r.who ? [{ name: r.who.name, code: '대상자' }] : [], prompt: `아래 선별검사 결과를 해석하세요.\n1) 점수와 단계의 의미 (쉬운 말로)\n2) 문항 응답에서 두드러진 부분 (어떤 증상 · 영역이 높은지)\n3) ${prev.length ? '이전 결과와 비교한 변화\n4) ' : ''}면담에서 물어볼 질문 3개와 다음 단계 (재검 시기, 연계 기준)\n\n${aiDetail(r)}${prev.length ? '\n\n이전 결과: ' + prev.map((x) => `${x.date} ${x.total}점 ${x.band}`).join(' / ') : ''}` })); };
      const sn = s2.querySelector('#mt5-snd'); if (sn) sn.onclick = async () => { try { const M = await reader(); M.send({ title: r.name, text: summary(r), subject: `${r.name} ${r.date}` }); } catch (e) { toast(e.message); } };
      const dl = s2.querySelector('#mt5-del'); if (dl) dl.onclick = async () => { if (!confirm('이 결과를 지울까요?')) return; await opt.remove(r); toast('지웠어요'); history(opt); };
    }; });
  }
  // ---- 결과 코드: 회신 문자에 함께 넣어, 앱에 붙여 넣으면 그대로 저장돼요 ----
  // 예) [결과코드] MT1|하늘|2026-11-30|phq9=1.2.0.1.1.0.0.0.0|gad7=2.1.1.0.0.1.0
  function code(recs, name) { return `[결과코드] MT1|${String(name || '').replace(/[|\n]/g, ' ').trim()}|${today()}|` + recs.map((r) => `${r.test}=${r.items.join('.')}`).join('|'); }
  function parse(text) {
    const out = []; const re = /MT1\|([^|\n]*)\|(\d{4}-\d{2}-\d{2})\|([^\n]+)/g; let m;
    while ((m = re.exec(String(text || '')))) {
      const name = m[1].trim(), date = m[2];
      m[3].split('|').forEach((seg) => { const [t, v] = seg.split('='); const T = TESTS[(t || '').trim()]; if (!T || !v) return;
        const items = v.trim().split('.').map(Number); if (items.length !== T.items.length || items.some((x) => !(x >= 0 && x < T.opts.length))) return;
        const r = scoreOf(T, items); out.push({ id: 't' + Date.now().toString(36) + out.length, test: T.id, name: T.name, title: T.title, date, at: new Date().toISOString(), items, total: r.total, band: r.band, level: r.level, sub: r.sub, crisis: r.crisis, who: name ? { id: '', name } : null, src: 'link' }); });
    }
    return out;
  }
  function resultMessage(recs, name, from) {
    return [`[마음 검사 결과]${name ? ' ' + name : ''}${from ? ` → ${from}` : ''}`, ...recs.map((r) => `· ${(TESTS[r.test] || {}).title} (${(TESTS[r.test] || {}).name}): ${r.total}${(TESTS[r.test] || {}).suffix || '점'} — ${r.band}${r.crisis ? ' ⚠️안전 확인 필요' : ''}`), '선별 검사 결과이며 진단이 아닙니다.', code(recs, name)].join('\n');
  }
  const RKEY = (app) => 'mtests-reply:' + (app || 'app');
  function sendSheet(opt) {
    const pick = new Set(opt.sendDefault || ['phq9', 'gad7']); const list = opt.tests.map((k) => TESTS[k]).filter(Boolean);
    let reply = '', fromS = ''; try { reply = localStorage.getItem(RKEY(opt.app)) || ''; fromS = localStorage.getItem(RKEY(opt.app) + ':from') || ''; } catch (e) { /* */ }
    if (opt.fromDraft != null) fromS = opt.fromDraft; else if (!fromS) fromS = opt.from || '';
    const sh = sheet(`<h3>📤 검사 링크 보내기</h3><p class="m">고른 검사 링크를 보내요. 받는 분은 앱 없이 휴대폰 브라우저에서 검사해요.</p>
      <label class="m" style="display:block;margin-top:8px">보낼 검사</label><div class="tg" style="margin-top:4px">${list.map((T) => `<button class="tc ${pick.has(T.id) ? 'on' : ''}" data-p="${T.id}" style="${pick.has(T.id) ? 'border:2px solid var(--mt5);background:#EEF6F2' : ''}"><i>${T.icon}</i><b>${pick.has(T.id) ? '✅ ' : ''}${esc(T.title)}</b><span>${esc(T.name)} · ${T.items.length}문항</span></button>`).join('')}</div>
      ${(opt.who || []).length ? `<label class="m" style="display:block;margin-top:12px">받는 분 고르기 (연락처가 저장된 분은 번호 · 메일이 채워져요)</label><select id="mt5-pick" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D3D9D2;border-radius:12px"><option value="">직접 입력</option>${opt.who.map((w, i) => `<option value="${i}" ${opt._pick === String(i) ? 'selected' : ''}>${esc(w.name)}${w.phone ? ' · 📞' : ''}${w.email ? ' · 📧' : ''}</option>`).join('')}</select>` : ''}
      <label class="m" style="display:block;margin-top:12px">보내는 곳 (기관 · 내 이름)</label><input id="mt5-from" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D3D9D2;border-radius:12px" placeholder="예: 햇살 상담센터 김OO" value="${esc(fromS)}">
      <label class="m" style="display:block;margin-top:10px">받는 분 이름 · 별칭 (결과에 함께 적혀 와요)</label><input id="mt5-to" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D3D9D2;border-radius:12px" placeholder="예: 하늘, 회원A" value="${esc(opt.toName || '')}">
      <label class="m" style="display:block;margin-top:10px">받는 분 휴대폰 (문자로 보낼 때 · 안 써도 돼요)</label><input id="mt5-tonum" type="tel" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D3D9D2;border-radius:12px" placeholder="010-0000-0000" value="${esc(opt._num || '')}">
      ${opt.anonymous ? '<div class="note">🔒 익명 점검이에요. 결과는 받는 분 휴대폰에만 나오고 보낸 사람에게 돌아오지 않아요.</div>' : `<label class="m" style="display:block;margin-top:10px">결과를 돌려받을 곳 (내 휴대폰 번호나 이메일)</label><input id="mt5-reply" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D3D9D2;border-radius:12px" placeholder="010-0000-0000 또는 이름@메일" value="${esc(reply)}"><p class="m" style="font-size:12.5px">비우면 회원이 결과를 직접 골라 보내요. 이 번호 · 메일은 이 기기에만 기억돼요.</p>`}
      <div class="ft"><button class="b g" id="mt5-bk">‹ 검사 목록</button><button class="b" id="mt5-go">📤 보내기 (문자 · 카톡 · 메일)</button></div>`);
    sh.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { const k = b.dataset.p; if (pick.has(k)) pick.delete(k); else pick.add(k); opt.sendDefault = [...pick]; opt.toName = sh.querySelector('#mt5-to').value; opt._num = sh.querySelector('#mt5-tonum').value; opt.fromDraft = sh.querySelector('#mt5-from').value; sendSheet(opt); }; });
    sh.querySelector('#mt5-bk').onclick = () => open(opt);
    const pk = sh.querySelector('#mt5-pick');
    if (pk) pk.onchange = () => { opt._pick = pk.value; const w = opt.who[+pk.value]; if (pk.value === '' || !w) { opt._email = ''; return; } sh.querySelector('#mt5-to').value = w.alias || w.name; sh.querySelector('#mt5-tonum').value = w.phone || ''; opt._email = w.email || ''; };
    sh.querySelector('#mt5-go').onclick = async () => {
      if (!pick.size) { toast('보낼 검사를 하나 이상 골라 주세요'); return; }
      const to = sh.querySelector('#mt5-to').value.trim(), num = sh.querySelector('#mt5-tonum').value.trim(), rp = sh.querySelector('#mt5-reply') ? sh.querySelector('#mt5-reply').value.trim() : '';
      const from = sh.querySelector('#mt5-from').value.trim();
      try { localStorage.setItem(RKEY(opt.app), rp); localStorage.setItem(RKEY(opt.app) + ':from', from); } catch (e) { /* */ }
      const tests = opt.tests.filter((k) => pick.has(k));
      let ex = null;
      if (opt.serverLink) {
        let w = opt._pick !== undefined && opt._pick !== '' && opt.who ? opt.who[+opt._pick] : null;
        if (!w && opt.serverAnyName && to) w = { id: '', name: to };
        if (!w) { toast(opt.serverAnyName ? '받는 분 이름을 적거나 골라 주세요 — 결과가 그 이름으로 저장돼요' : '받는 구성원을 골라 주세요 — 결과가 그 사람 기록에 바로 저장돼요'); return; }
        try { ex = await opt.serverLink(tests, w); } catch (e) { toast('검사 링크를 만들지 못했어요 — ' + (e.message || e)); return; }
      }
      const q = new URLSearchParams({ t: tests.join(',') });
      if (ex) { q.set('s', ex.s); q.set('k', ex.k); if (ex.p) q.set('p', ex.p); } if (from) q.set('f', from); if (to) q.set('n', to); if (rp) q.set('r', rp); if (opt.anonymous) q.set('a', '1');
      const link = PAGE + '?' + q.toString(), mins = Math.max(2, Math.round(tests.reduce((s2, k) => s2 + TESTS[k].items.length, 0) / 4));
      const text = `${to ? to + '님, ' : ''}안녕하세요${from ? `. ${from}입니다` : ''}.\n마음 상태를 살펴보는 간단한 검사(${tests.map((k) => TESTS[k].title).join(' · ')}, 약 ${mins}분)를 보내 드려요.\n아래 링크를 눌러 휴대폰에서 바로 할 수 있어요.${opt.anonymous ? '\n결과는 본인 휴대폰에만 나오고, 어디에도 저장되지 않아요.' : ex ? '\n끝까지 답하면 결과가 선생님께 바로 저장돼요 (따로 보내지 않아도 돼요).' : '\n끝나면 ‘결과 보내기’를 눌러 주세요.'}`;
      try { const M = await reader(); M.send({ title: '마음 검사 보내기', text, link, num, email: opt._email || '', subject: `${from || '마음 검사'} — 마음 검사 안내` }); } catch (e) { toast(e.message); }
    };
  }
  function receive(opt) {
    const sh = sheet(`<h3>📥 받은 결과 넣기</h3><p class="m">회원이 보낸 결과 문자 · 카톡 · 메일을 통째로 복사해 붙여 넣어 주세요. ‘[결과코드]’ 줄을 읽어 저장해요.</p>
      <textarea id="mt5-in" style="width:100%;box-sizing:border-box;min-height:130px;font:inherit;font-size:14px;padding:10px;border:1px solid #D3D9D2;border-radius:12px" placeholder="[마음 검사 결과] … [결과코드] MT1|…"></textarea><div id="mt5-pv"></div>
      <div class="ft"><button class="b g" id="mt5-bk">‹ 검사 목록</button><button class="b" id="mt5-ok" disabled>💾 저장</button></div>`);
    const ta = sh.querySelector('#mt5-in'), pv = sh.querySelector('#mt5-pv'), ok = sh.querySelector('#mt5-ok'); let recs = [];
    const draw = () => { recs = parse(ta.value); ok.disabled = !recs.length;
      const nm = recs[0] && recs[0].who ? recs[0].who.name : '', guess = opt.who && nm ? (opt.who.find((w) => w.name === nm) || opt.who.find((w) => nm.includes(w.name) || w.name.includes(nm))) : null;
      pv.innerHTML = recs.length ? `<div class="note">${recs.map((r) => `<b>${esc(TESTS[r.test].title)}</b> ${r.total}${TESTS[r.test].suffix || '점'} — ${esc(r.band)}${r.crisis ? ' <b style="color:#B03A3A">⚠️ 안전 확인</b>' : ''}`).join('<br>')}<br><span class="m">${esc(recs[0].date)}${nm ? ' · ' + esc(nm) : ''}</span></div>
        ${opt.who ? `<label class="m" style="display:block">누구의 결과인가요?</label><select id="mt5-rw"><option value="">고르기</option>${opt.who.map((w) => `<option value="${esc(w.id)}" ${guess && guess.id === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select>` : ''}`
        : (ta.value.trim() ? '<p class="m" style="color:#A33A30">결과코드를 찾지 못했어요. ‘[결과코드] MT1|…’ 줄이 들어 있는지 확인해 주세요.</p>' : ''); };
    ta.oninput = draw;
    sh.querySelector('#mt5-bk').onclick = () => open(opt);
    ok.onclick = async () => {
      const sel = sh.querySelector('#mt5-rw'); let who = recs[0].who;
      if (opt.who) { if (!sel.value) { toast('누구의 결과인지 골라 주세요'); return; } const w = opt.who.find((x) => x.id === sel.value); who = { id: w.id, name: w.name }; }
      ok.disabled = true;
      try { for (const r of recs) await opt.onSave(Object.assign({}, r, { who })); toast(`결과 ${recs.length}개를 저장했어요`); if (opt.history) history(Object.assign({}, opt.history, { color: opt.color, back: () => open(opt) })); else open(opt); }
      catch (e) { ok.disabled = false; toast('저장하지 못했어요 — ' + (e.message || e)); }
    };
  }
  // ---- 링크로 연 검사 페이지 (maummd.github.io/test/) ----
  function page() {
    const q = new URLSearchParams(location.search), tests = (q.get('t') || '').split(',').filter((k) => TESTS[k]), from = q.get('f') || '', name = q.get('n') || '', rp = q.get('r') || '', anon = q.get('a') === '1';
    const srv = q.get('s') || '', key = q.get('k') || '', path = q.get('p') || '', submit = srv && key && window.MT_SUBMIT && window.MT_SUBMIT[srv];
    C = '#2F6B5E';
    const list = tests.length ? tests : ['phq9', 'gad7', 'pss10', 'k6', 'who5', 'asrs6'];
    const start = () => {
      const sh = sheet(`<h3>🩺 마음 검사</h3><p class="m">${from ? `<b>${esc(from)}</b>에서 보낸 검사예요. ` : ''}${name ? esc(name) + '님, ' : ''}지금 내 마음 상태를 간단히 살펴봐요.</p>
        <div class="note">${list.map((k) => `${TESTS[k].icon} ${esc(TESTS[k].title)} <span class="m">(${TESTS[k].name} · ${TESTS[k].items.length}문항)</span>`).join('<br>')}<br><br>· 약 ${Math.max(2, Math.round(list.reduce((s2, k) => s2 + TESTS[k].items.length, 0) / 4))}분 걸려요. 정답은 없어요.<br>${submit ? '· 끝까지 답하면 결과가 <b>선생님께 바로 저장</b>돼요. 휴대폰에는 남지 않아요.' : '· 이 페이지는 답을 어디에도 저장하지 않아요.'}${anon ? '<br>· 결과는 이 휴대폰 화면에만 나와요.' : submit ? '' : '<br>· 끝나면 <b>결과 보내기</b>를 눌러야 전달돼요.'}<br>· 선별 검사이며 진단이 아니에요.</div>
        <div class="ft"><button class="b" id="mt5-st">시작하기</button></div>`);
      sh.querySelector('#mt5-st').onclick = () => { const o = { app: 'page', color: C, selfUse: true, queue: list, done: [], onBack: start, onAllDone: finish }; intro(o, TESTS[list[0]]); };
    };
    const finish = (recs) => {
      const msg = resultMessage(recs, name, from), crisis = recs.some((r) => r.crisis);
      const sh = sheet(`<h3>✅ 검사를 마쳤어요</h3>${recs.map((r) => `<div class="hi"><span class="dot" style="background:${LV[Math.min(4, r.level || 0)]}"></span><div class="t"><b>${esc(TESTS[r.test].title)} ${r.total}${TESTS[r.test].suffix || '점'}</b><span>${esc(r.band)}</span></div></div>`).join('')}
        ${crisis ? `<div class="alert">⚠️ ${esc(CRISIS_SELF)}<br><a href="tel:109">📞 109 전화하기</a> · <a href="tel:15770199">📞 1577-0199</a></div>` : ''}
        ${submit ? '<div class="note" id="mt5-sv">☁️ 선생님께 저장하는 중…</div>' : ''}
        ${anon ? '<div class="note">🔒 결과는 이 화면에만 있어요. 필요하면 직접 캡처하거나 믿을 만한 사람에게 보내세요.</div>' : submit ? '' : `<div class="note">아래 <b>결과 보내기</b>를 누르면 ${from ? esc(from) + '에' : '보낸 분께'} 결과가 전달돼요.${rp ? '' : ' 받을 사람을 골라 보내 주세요.'}</div>`}
        <div class="ft"><button class="b g" id="mt5-re">처음부터 다시</button>${anon ? '' : '<button class="b" id="mt5-sd">📤 결과 보내기</button>'}<button class="b g" id="mt5-cp">📋 결과 복사</button></div>`);
      sh.querySelector('#mt5-re').onclick = start;
      if (submit) {
        const sv = sh.querySelector('#mt5-sv'), sd0 = sh.querySelector('#mt5-sd');
        if (sd0) sd0.style.display = 'none';
        Promise.resolve().then(() => submit(key, recs.map((r) => ({ test: r.test, items: r.items, date: r.date })), name, path))
          .then(() => { sv.innerHTML = '✅ <b>선생님께 저장했어요.</b> 이 창을 닫아도 돼요.'; })
          .catch((e) => { sv.innerHTML = '⚠️ 저장하지 못했어요' + (e && e.code === 'permission-denied' ? ' (링크가 만료됐거나 잘못됐어요)' : ' (인터넷 연결 확인)') + '. 아래 <b>결과 보내기</b>로 보내 주세요.'; if (sd0) sd0.style.display = ''; });
      }
      sh.querySelector('#mt5-cp').onclick = async () => { try { const M = await reader(); toast((await M.copyText(msg)) ? '복사했어요' : '복사하지 못했어요'); } catch (e) { toast(e.message); } };
      const sd = sh.querySelector('#mt5-sd'); if (sd) sd.onclick = async () => { try { const M = await reader(); const isMail = /@/.test(rp); M.send({ title: '결과 보내기', text: msg, num: isMail ? '' : rp, email: isMail ? rp : '', subject: `[마음 검사 결과] ${name}` }); } catch (e) { toast(e.message); } };
    };
    start();
  }
  window.MTests = { TESTS, open, history, summary, score: (id, ans) => scoreOf(TESTS[id], ans), close, parse, code, resultMessage, page, sendSheet, receive };
})();
