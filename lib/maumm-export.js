/* maumm-export.js — 보고서 · 문서를 여러 형식으로 내려받기 · 공유 (maumm.org 앱 공용)
   MExport.open(html, name, { color, title }) → PDF · 사진(JPG) · 워드(.doc) · 엑셀(.xlsx, 표가 있을 때) · HTML · 인쇄
   - 안드로이드 앱(APK): 기기 shareFile 브리지로 저장 · 카톡 · 메일 · 드라이브 보내기
   - 휴대폰 브라우저: 공유하기(navigator.share) 또는 내려받기
   PDF · 사진 · 엑셀 도구는 처음 쓸 때만 불러와요 (jsdelivr). */
(function () {
  'use strict';
  const CDN = {
    h2c: 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
    pdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
    xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const loaded = {};
  function load(src) { if (loaded[src]) return loaded[src]; loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('도구를 불러오지 못했어요 — 인터넷 연결을 확인해 주세요')); }; document.head.appendChild(s); }); return loaded[src]; }
  const bridge = () => ['NUAndroid', 'AdminAndroid', 'DiaryAndroid', 'IeumAndroid', 'NativeDoc'].map((k) => window[k]).find((b) => b && typeof b.shareFile === 'function');
  const printer = () => ['NUAndroid', 'AdminAndroid', 'DiaryAndroid', 'IeumAndroid', 'NativeDoc'].map((k) => window[k]).find((b) => b && typeof b.printHtml === 'function');
  const safeName = (n) => String(n || '문서').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').slice(0, 80);
  function full(html, title) { return /<html[\s>]/i.test(html) ? html : `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title || '')}</title></head><body>${html}</body></html>`; }

  // 화면 밖 iframe 에 그려서 캔버스로 바꿔요 (A4 폭 794px)
  async function toCanvas(html) {
    await load(CDN.h2c);
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;visibility:hidden';
    document.body.appendChild(f);
    try {
      await new Promise((res) => { f.onload = res; f.srcdoc = html; setTimeout(res, 4000); });
      const d = f.contentDocument; const ps = d.createElement('style'); ps.textContent = 'html{background:#fff}body{margin:0!important;padding:28px 34px!important;box-sizing:border-box;width:794px}'; (d.head || d.body).appendChild(ps); if (d.fonts && d.fonts.ready) { try { await d.fonts.ready; } catch (e) { /* */ } }
      await new Promise((r) => setTimeout(r, 250));
      const body = d.body, h = Math.max(body.scrollHeight, d.documentElement.scrollHeight);
      f.style.height = h + 'px';
      const scale = Math.max(1, Math.min(2, 15000 / Math.max(h, 1)));
      return await window.html2canvas(body, { scale, backgroundColor: '#ffffff', useCORS: true, windowWidth: 794, width: 794, height: h });
    } finally { f.remove(); }
  }
  const blobOf = (cv, type, q) => new Promise((res) => cv.toBlob(res, type, q));
  async function makePdf(html) {
    const cv = await toCanvas(html); await load(CDN.pdf);
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pw = 210, ph = 297, m = 8, iw = pw - m * 2, pxPerMm = cv.width / iw, pageHpx = Math.floor((ph - m * 2) * pxPerMm);
    for (let y = 0, i = 0; y < cv.height; y += pageHpx, i++) {
      const h = Math.min(pageHpx, cv.height - y), c = document.createElement('canvas'); c.width = cv.width; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, h); g.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
      if (i) doc.addPage();
      doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, iw, h / pxPerMm);
    }
    return doc.output('blob');
  }
  async function makeJpg(html) { return blobOf(await toCanvas(html), 'image/jpeg', 0.92); }
  function makeDoc(html, title) {
    const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [, html])[1], style = (html.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || []).join('');
    const w = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title>${style}<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--></head><body>${body}</body></html>`;
    return new Blob(['﻿', w], { type: 'application/msword' });
  }
  async function makeXlsx(html) {
    if (!window.XLSX) await load(CDN.xlsx);
    const d = new DOMParser().parseFromString(html, 'text/html'), tables = [...d.querySelectorAll('table')];
    if (!tables.length) throw new Error('이 문서에는 표가 없어요');
    const wb = XLSX.utils.book_new(), used = new Set();
    tables.forEach((t, i) => {
      let nm = ((t.previousElementSibling && /^H[1-4]$/.test(t.previousElementSibling.tagName) ? t.previousElementSibling.textContent : '') || ('표' + (i + 1))).replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28) || ('표' + (i + 1));
      while (used.has(nm)) nm = nm.slice(0, 25) + '_' + i; used.add(nm);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(t, { raw: false }), nm);
    });
    return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  // 카카오톡 · 네이버 · 인스타 등 앱 안 브라우저: 파일 내려받기 · 공유 · 구글 로그인이 막혀 있어요 → 크롬(사파리)으로 열기
  const UA = navigator.userAgent || '';
  const INAPP = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|BAND\//i.test(UA) && !bridge();
  const IS_AND = /Android/i.test(UA);
  function openExternal(url) {
    url = url || location.href;
    if (/KAKAOTALK/i.test(UA)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return; }
    if (IS_AND) { const u = url.replace(/^https?:\/\//, ''); location.href = 'intent://' + u + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url) + ';end'; return; }
    try { navigator.clipboard.writeText(url); } catch (e) { /* */ }
    alert('주소를 복사했어요. 사파리를 열고 주소창에 붙여 넣어 주세요.');
  }
  const extLabel = () => IS_AND ? '크롬으로 열기' : '사파리로 열기';
  function inappSheet(blob, file) {
    const img = /^image\//.test(blob.type), url = URL.createObjectURL(blob);
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;font-family:inherit';
    w.innerHTML = `<div style="background:#fff;border-radius:18px 18px 0 0;padding:18px 18px 22px;width:100%;max-width:560px;max-height:88vh;overflow:auto;box-sizing:border-box">
      <h3 style="margin:0 0 6px;font-size:18px">📱 이 화면(카톡 등 앱 안 브라우저)은 파일 저장이 안 돼요</h3>
      <p style="margin:0 0 10px;color:#555;font-size:14.5px;line-height:1.5">${img ? '아래 사진을 <b>꾹 눌러 저장</b>하거나, ' : ''}<b>${extLabel()}</b>를 누른 뒤 같은 화면에서 다시 내려받기 · 공유를 눌러 주세요.</p>
      ${img ? `<img src="${url}" alt="${esc(file)}" style="width:100%;border:1px solid #ddd;border-radius:10px;margin-bottom:10px">` : ''}
      <div style="display:flex;gap:8px"><button data-x="ext" style="flex:1;min-height:48px;border:0;border-radius:12px;background:#2D6CDF;color:#fff;font-size:16px;font-weight:700">🌐 ${extLabel()}</button><button data-x="close" style="min-height:48px;padding:0 18px;border:1px solid #ccc;border-radius:12px;background:#fff;font-size:16px">닫기</button></div></div>`;
    document.body.appendChild(w);
    w.onclick = (e) => { const x = e.target.closest('[data-x]'); if (e.target === w || (x && x.dataset.x === 'close')) { w.remove(); URL.revokeObjectURL(url); } else if (x && x.dataset.x === 'ext') openExternal(); };
  }
  // 앱 안 브라우저면 맨 위에 한 번 안내 (로그인 · 내려받기가 막히니까)
  function inappBanner() {
    if (!INAPP || sessionStorage.getItem('mx-inapp-x')) return;
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:2147483645;background:#1F2A37;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:8px;align-items:center;font-size:14px;line-height:1.4;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    b.innerHTML = `<span style="flex:1">📱 카톡 등 앱 안에서 열렸어요. 로그인 · 내려받기 · 공유가 안 될 수 있어요.</span><button data-x="ext" style="border:0;border-radius:10px;background:#FEE500;color:#191919;font-weight:700;padding:8px 10px;white-space:nowrap">${extLabel()}</button><button data-x="close" aria-label="닫기" style="border:0;background:none;color:#fff;font-size:18px;padding:4px 6px">✕</button>`;
    b.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'ext') openExternal(); else { b.remove(); try { sessionStorage.setItem('mx-inapp-x', '1'); } catch (er) { /* */ } } };
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inappBanner); else setTimeout(inappBanner, 0);
  function b64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); }); }
  async function deliver(blob, file, how) {
    const B = bridge();
    if (B) { B.shareFile(file, blob.type, await b64(blob)); return '저장 · 보내기 화면을 열었어요'; }
    if (INAPP) { inappSheet(blob, file); return ''; }
    if (how === 'share') {
      const f = new File([blob], file, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: file }); return '공유했어요'; } catch (e) { if (e && e.name === 'AbortError') return ''; } }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return how === 'share' ? '이 브라우저는 파일 공유가 안 돼서 내려받았어요 — 받은 파일을 카톡 · 메일로 보내 주세요' : '내려받았어요 (다운로드 폴더)';
  }
  function printIt(html, title) {
    const P = printer(); if (P) { P.printHtml(title, html); return; }
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* */ } setTimeout(() => f.remove(), 60000); }; f.srcdoc = html;
  }

  const CSS = `.mx-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(20,30,28,.45);display:flex;align-items:flex-end;justify-content:center;font:15px/1.5 'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif;color:#1B2623}
.mx{background:#fff;border-radius:20px 20px 0 0;max-width:560px;width:100%;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));max-height:92vh;overflow:auto}
.mx h3{margin:0 0 4px;font-size:18px}.mx .m{color:#5B6B66;font-size:13px;margin:0 0 12px}
.mx .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mx .f{border:2px solid #E1E7E4;background:#fff;border-radius:14px;padding:10px 4px;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:inherit}
.mx .f i{font-style:normal;font-size:24px}.mx .f b{font-size:14px}.mx .f small{font-size:11px;color:#6B7A74}.mx .f.on{border-color:var(--mx);background:#F2F7F5}.mx .f:disabled{opacity:.4}
.mx .ft{display:flex;gap:8px;margin-top:14px}.mx .ft button{flex:1;min-height:48px;border:0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer;background:var(--mx);color:#fff}.mx .ft button.l{background:#EEF2F0;color:#1B2623}.mx .ft button:disabled{opacity:.6}
.mx .st{margin-top:10px;font-size:13.5px;color:#2F6B5E;min-height:20px}`;
  function open(html, name, opt) {
    opt = opt || {}; const title = opt.title || name, doc = full(html, title), hasTable = /<table[\s>]/i.test(doc), base = safeName(name);
    if (!document.getElementById('mx-css')) { const s = document.createElement('style'); s.id = 'mx-css'; s.textContent = CSS; document.head.appendChild(s); }
    const old = document.getElementById('mx-bg'); if (old) old.remove();
    const bg = document.createElement('div'); bg.id = 'mx-bg'; bg.className = 'mx-bg';
    const F = [['pdf', '📄', 'PDF', '인쇄 · 보관'], ['jpg', '🖼️', '사진 JPG', '카톡 · 문자'], ['doc', '📝', '워드', '.doc 고치기'], ['xlsx', '📊', '엑셀', hasTable ? '.xlsx 표' : '표 없음'], ['html', '🌐', 'HTML', '웹 문서'], ['print', '🖨️', '인쇄', '프린터 · PDF']];
    let fmt = 'pdf';
    bg.innerHTML = `<div class="mx" style="--mx:${esc(opt.color || '#2F6B5E')}"><h3>📤 ${esc(title)}</h3><p class="m">형식을 고르고 내려받거나, 카톡 · 메일 · 드라이브로 바로 보내요.</p>
      <div class="g">${F.map(([k, i, b, s]) => `<button type="button" class="f ${k === fmt ? 'on' : ''}" data-f="${k}" ${k === 'xlsx' && !hasTable ? 'disabled' : ''}><i>${i}</i><b>${b}</b><small>${s}</small></button>`).join('')}</div>
      <div class="ft"><button type="button" class="l" id="mx-x">닫기</button><button type="button" class="l" id="mx-dl">⬇️ 내려받기</button><button type="button" id="mx-sh">📤 공유하기</button></div><div class="st" id="mx-st" role="status"></div></div>`;
    bg.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === bg) bg.remove(); });
    document.body.appendChild(bg);
    const st = bg.querySelector('#mx-st'), btns = [bg.querySelector('#mx-dl'), bg.querySelector('#mx-sh')];
    bg.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { fmt = b.dataset.f; bg.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); if (fmt === 'print') { printIt(doc, title); st.textContent = '인쇄 화면을 열었어요 — 프린터 대신 ‘PDF로 저장’도 고를 수 있어요'; } }; });
    bg.querySelector('#mx-x').onclick = () => bg.remove();
    const go = async (how) => {
      if (fmt === 'print') { printIt(doc, title); return; }
      btns.forEach((b) => { b.disabled = true; }); st.textContent = fmt === 'pdf' || fmt === 'jpg' ? '만드는 중… (몇 초 걸려요)' : '만드는 중…';
      try {
        const blob = fmt === 'pdf' ? await makePdf(doc) : fmt === 'jpg' ? await makeJpg(doc) : fmt === 'doc' ? makeDoc(doc, title) : fmt === 'xlsx' ? await makeXlsx(doc) : new Blob([doc], { type: 'text/html' });
        const msg = await deliver(blob, `${base}.${fmt === 'jpg' ? 'jpg' : fmt}`, how); st.textContent = msg ? '✅ ' + msg : '';
      } catch (e) { console.error(e); st.textContent = '⚠️ ' + (e.message || '만들지 못했어요'); }
      finally { btns.forEach((b) => { b.disabled = false; }); }
    };
    btns[0].onclick = () => go('download'); btns[1].onclick = () => go('share');
  }
  window.MExport = { open, makePdf, makeJpg, makeXlsx, makeDoc, deliver, openExternal, INAPP };
})();
