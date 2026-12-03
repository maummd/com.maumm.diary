/* maumm-share.js — maumm.org 앱 소개하기 · 공유하기 (링크 · QR · 문자 · 카톡 · 메일)
   MShare.open({ app:'maummd', color }) — 앱 주소만 보내요. 내 기록 · 개인정보는 담지 않아요.
   MShare.button(app, color, label) → 버튼 HTML (data-mshare) */
(function () {
  'use strict';
  const HUB = 'https://maummd.github.io/';
  const APPS = {
    hub: { name: 'maumm.org 앱 모음', icon: '🌱', path: '', who: '정신건강 · 상담 · 간호 · 기관 운영에 관심 있는 분', intro: '맘디(가족치료) · 마샬(기관 행정) · 마비탁(탁구교실) · 너윤아(수간호사 인사평가) · 마음 다이어리 · 마음 이음(권리 안내)을 설치 없이 휴대폰 · 아이폰 · PC에서 바로 쓸 수 있어요.' },
    maummd: { name: '맘디 (마음엠디)', icon: '🌿', path: 'maummd/', who: '상담자 · 가족치료사', intro: 'CBT 가족치료 52주 프로그램을 운영하는 앱이에요. 회기 일정 · 상담 기록(SOAP) · 과제 · 심리검사 · 경과 보고서 · 상담료 계약서까지 한곳에서 관리하고, 가족은 초대 코드로 들어와 과제와 검사를 해요.' },
    purchase: { name: '마샬 (마음 살림)', icon: '🛒', path: 'purchase/', who: '병원 · 상담소 행정 담당', intro: '병원 · 상담소의 물품 구매(수요조사 → 검수 → 결재 → 구매 → 수령), 도시락 식단표, 정기 업무, 직원 게시판을 휴대폰으로 함께 관리하는 행정 앱이에요.' },
    pingpong: { name: '마비탁 (마음비타민 탁구)', icon: '🏓', path: 'pingpong/', who: '탁구교실 · 동호회', intro: '탁구교실 출석 · 승급 심사 · 월례 리그 · 세트 경기 점수판(단식 · 복식) · 간단 점수표 · 클럽 게시판을 한 번에! 코치와 회원이 같은 기록을 함께 봐요.' },
    'nurse-united': { name: '너윤아 (Nurse United)', icon: '🩺', path: 'nurse-united/', who: '수간호사 · 간호 관리자', intro: '병원 인사평가 규정에 맞춘 수간호사용 인사평가 · 면담 기록 앱이에요. 관찰 기록, 면담 질적분석, 평가 근거 정리, 직원 마음 검사(평가와 별개)를 도와요.' },
    diary: { name: '마음 다이어리', icon: '📔', path: 'diary/', who: '누구나', intro: '하루 한 줄로 마음을 기록하는 1년 다이어리예요. 기분 흐름을 돌아보고, 필요할 때 마음 검사도 해 볼 수 있어요.' },
    ieum: { name: '마음 이음', icon: '🤝', path: 'ieum/', who: '당사자 · 가족 · 실무자', intro: '정신건강 위기 대응, 입원과 환자 권리, 절차조력, 보호자 교실을 쉽게 안내하는 앱이에요. 회원가입 없이 바로 쓸 수 있어요.' },
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const urlOf = (k) => HUB + (APPS[k] ? APPS[k].path : '');
  const textOf = (k) => { const a = APPS[k] || { name: 'maumm.org 앱', intro: '' }; return `[${a.name}] ${a.intro}\n\n👉 바로 열기 (설치 없이 · 아이폰 · PC 가능): ${urlOf(k)}\n📲 안드로이드 앱: ${HUB}download/`; };
  const CSS = `.msh-bg{position:fixed;inset:0;z-index:2147482995;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;font:15px/1.6 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#222}
.msh{background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:520px;max-height:94vh;overflow:auto;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}
.msh h3{margin:0 0 6px;font-size:18px}.msh .who{font-size:12.5px;color:#777}.msh .intro{background:#F5F4F0;border-radius:12px;padding:10px 12px;font-size:14px;margin:10px 0}
.msh .qr{display:flex;justify-content:center;margin:8px 0}.msh .qr img,.msh .qr canvas{width:170px;height:170px;image-rendering:pixelated}
.msh .url{font-size:13px;color:#555;text-align:center;word-break:break-all;margin-bottom:8px}
.msh .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.msh .grid button{border:0;border-radius:14px;padding:12px 4px;background:#F1F1EE;font:inherit;font-size:13.5px;cursor:pointer;min-height:64px}
.msh .grid button b{display:block;font-size:22px;line-height:1.2}.msh .x{width:100%;margin-top:10px;border:0;border-radius:14px;min-height:46px;font:inherit;font-weight:700;background:var(--msh);color:#fff;cursor:pointer}
.msh .others{margin-top:12px;border-top:1px solid #EEE;padding-top:10px}.msh .others summary{cursor:pointer;color:#555;font-size:14px}.msh .others button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 2px;font:inherit;cursor:pointer}`;
  function toast(m) { const t = document.createElement('div'); t.textContent = m; t.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:12px;z-index:2147483001;font-size:14px'; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); }
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* */ } a.remove(); return ok; } }
  const go = (href) => { const a = document.createElement('a'); a.href = href; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
  function qrLib() { if (window.qrcode) return Promise.resolve(window.qrcode); return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'; s.onload = () => (window.qrcode ? res(window.qrcode) : rej()); s.onerror = rej; document.head.appendChild(s); }); }
  function close() { const b = document.getElementById('msh-bg'); if (b) b.remove(); }
  function open(opt) {
    opt = typeof opt === 'string' ? { app: opt } : (opt || {});
    const k = APPS[opt.app] ? opt.app : 'maummd', a = APPS[k], url = urlOf(k), text = textOf(k), color = opt.color || '#2F6B5E';
    if (!document.getElementById('msh-css')) { const s = document.createElement('style'); s.id = 'msh-css'; s.textContent = CSS; document.head.appendChild(s); }
    close();
    const bg = document.createElement('div'); bg.id = 'msh-bg'; bg.className = 'msh-bg'; bg.style.setProperty('--msh', color);
    bg.innerHTML = `<div class="msh"><h3>📣 ${a.icon} ${esc(a.name)} 소개하기</h3><div class="who">이런 분께 좋아요: ${esc(a.who)}</div>
      <div class="intro">${esc(a.intro)}</div>
      <div class="qr" id="msh-qr"><span style="color:#999;font-size:13px">QR 만드는 중…</span></div><div class="url">${esc(url)}</div>
      <div class="grid">
        <button data-m="share"><b>📤</b>공유하기</button><button data-m="kakao"><b>💬</b>카카오톡</button><button data-m="sms"><b>📱</b>문자</button>
        <button data-m="mail"><b>✉️</b>이메일</button><button data-m="copy"><b>📋</b>소개글 복사</button><button data-m="qr"><b>🔳</b>QR 저장</button>
      </div>
      <p style="font-size:12px;color:#888;margin:8px 0 0">앱 주소와 소개글만 보내요. 내 기록 · 개인정보는 담기지 않아요.</p>
      <details class="others"><summary>다른 maumm.org 앱도 소개하기</summary>${Object.entries(APPS).filter(([x]) => x !== k).map(([x, v]) => `<button data-o="${x}">${v.icon} ${esc(v.name)} <span style="color:#888;font-size:12.5px">· ${esc(v.who)}</span></button>`).join('')}</details>
      <button class="x" id="msh-x">닫기</button></div>`;
    bg.onclick = (e) => { if (e.target === bg) close(); };
    document.body.appendChild(bg);
    let qrUrl = '';
    qrLib().then((Q) => { const q = Q(0, 'M'); q.addData(url); q.make(); qrUrl = q.createDataURL(8, 2); const box = bg.querySelector('#msh-qr'); if (box) box.innerHTML = `<img src="${qrUrl}" alt="${esc(a.name)} QR 코드">`; }).catch(() => { const box = bg.querySelector('#msh-qr'); if (box) box.innerHTML = ''; });
    const native = window.NUAndroid || window.AdminAndroid || window.DiaryAndroid || window.IeumAndroid || window.NativeDoc || window.PPAndroid;
    bg.querySelectorAll('[data-m]').forEach((b) => b.onclick = async () => {
      const m = b.dataset.m;
      if (m === 'share') {
        if (native && typeof native.shareIntro === 'function') { native.shareIntro(a.name, text); return; }
        if (navigator.share) { try { await navigator.share({ title: a.name, text, url }); } catch (e) { /* 취소 */ } return; }
        if (await copy(text)) toast('소개글을 복사했어요 — 원하는 곳에 붙여 넣으세요'); return;
      }
      if (m === 'kakao') {
        if (native && typeof native.shareIntro === 'function') { native.shareIntro(a.name, text); return; }
        if (navigator.share) { try { await navigator.share({ title: a.name, text, url }); } catch (e) { /* */ } return; }
        if (await copy(text)) toast('소개글을 복사했어요 — 카카오톡 대화방에 붙여 넣으세요'); return;
      }
      if (m === 'sms') { go(`sms:${/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(text)}`); return; }
      if (m === 'mail') { go(`mailto:?subject=${encodeURIComponent(a.name + ' 소개')}&body=${encodeURIComponent(text)}`); return; }
      if (m === 'copy') { toast((await copy(text)) ? '소개글을 복사했어요' : '복사하지 못했어요'); return; }
      if (m === 'qr') {
        if (!qrUrl) { toast('QR을 아직 만들지 못했어요 — 인터넷 연결을 확인해 주세요'); return; }
        const name = `${a.name.replace(/[\s()]+/g, '')}_QR.gif`, b64 = qrUrl.split(',')[1];
        if (native && typeof native.shareFile === 'function') { native.shareFile(name, 'image/gif', b64); return; }
        const l = document.createElement('a'); l.href = qrUrl; l.download = name; document.body.appendChild(l); l.click(); l.remove(); toast('QR 그림을 저장했어요 — 인쇄해서 붙여 두세요');
      }
    });
    bg.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => open({ app: b.dataset.o, color }));
    bg.querySelector('#msh-x').onclick = close;
  }
  const button = (app, color, label) => `<button type="button" data-mshare="${esc(app)}" data-mcolor="${esc(color || '')}" style="width:100%;min-height:46px;border-radius:14px;border:1.5px solid ${esc(color || '#2F6B5E')};background:#fff;color:${esc(color || '#2F6B5E')};font:inherit;font-weight:700;cursor:pointer">${esc(label || '📣 이 앱 다른 사람에게 소개하기')}</button>`;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-mshare]'); if (b) { e.preventDefault(); open({ app: b.dataset.mshare, color: b.dataset.mcolor || undefined }); } });
  window.MShare = { open, close, button, apps: APPS, url: urlOf, text: textOf };
})();
