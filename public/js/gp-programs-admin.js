/* เกมเพลิน — หน้าผู้ดูแล แท็บ "🧩 ระบบอื่น ๆ" · V.1.6.53
 *
 * คำครู 15 ธ.ค. 2569: "หน้าเพิ่มเองมีรายละเอียดครบ (แนบรูปภาพ ลิงก์ดาวน์โหลด ลิงก์วิดีโอ ข้อความรายละเอียดโปรแกรม
 *   รายละเอียดอื่น ๆ ที่เพิ่มได้ แก้ไขรายละเอียดต่าง ๆ ได้"
 * เขียนผ่านคำสั่งของฐานเท่านั้น (rpc_admin_program_* · ฐานตรวจผู้ดูแลและตรวจทุกช่องซ้ำ) — หน้านี้ตรวจก่อนเพื่อบอกเป็นภาษาไทย
 * ภาพ: ย่อในเบราว์เซอร์ (ด้านยาว ≤ 1,600 px) แล้วบันทึกใหม่เป็น webp/jpg = ตัดข้อมูลแฝงของรูป (พิกัด · รุ่นมือถือ)
 *   → ที่เก็บ brand โฟลเดอร์ program/ ชื่อสุ่ม · ต้องติ๊กยืนยันว่าไม่มีภาพนักเรียนก่อนเลือกไฟล์ (อัปแล้วเปิดดูได้ทันที)
 * ⛔ ไม่มี innerHTML กับข้อมูลจากฐาน/ที่ผู้ดูแลพิมพ์ — ใช้ textContent/value ทั้งหมด
 */
(function () {
  'use strict';
  const G = window.GP, C = window.GP_CONFIG, P = window.GPProg, el = P.el;
  const EMOJI = ['🧩', '🌐', '⬇️', '🗓️', '📚', '📝', '🧮', '📊', '🎨', '🖨️', '🎬', '🔬', '🗺️', '🏅', '💡', '🧰'];
  const LIM = { name: 80, summary: 300, body: 8000, images: 12, videos: 6, downloads: 8, more: 12, label: 60, note: 200, alt: 200, vtitle: 120, h: 80, t: 4000 };
  let root = null, items = [], form = null, busy = false, loadErr = '';

  function $(id) { return document.getElementById(id); }
  function btn(label, cls, fn, title) {
    const b = el('button', 'btn btn-sm' + (cls ? ' ' + cls : ''), label); b.type = 'button';
    if (title) b.title = title, b.setAttribute('aria-label', title);
    b.addEventListener('click', fn); return b;
  }
  function msg(t, bad) {
    const m = $('pa-status'); if (!m) return;
    m.textContent = t || ''; m.className = 'err-box' + (t ? ' on' : '');
    m.style.borderColor = bad === false ? 'var(--good-text)' : '';
  }
  function toast() { const s = $('saved'); if (!s) return; s.classList.remove('hidden'); setTimeout(function () { s.classList.add('hidden'); }, 1600); }
  function errText(e) { return (e && e.message) || 'ทำรายการไม่สำเร็จ — ลองใหม่อีกครั้ง'; }
  function seeTh(s) { return s === 'all' ? 'ทุกคนเห็น' : s === 'tea' ? 'เฉพาะครู' : 'ยังไม่ขึ้นเว็บ'; }

  async function call(name, body) {
    if (busy) throw new Error('กำลังทำรายการก่อนหน้า รอสักครู่');
    busy = true;
    try { return await G.rpc(name, body); } finally { busy = false; }
  }
  async function reload() {
    try {
      items = await G.rpc('rpc_admin_programs', {}) || [];
      loadErr = '';
    } catch (e) {
      items = null;
      loadErr = (/rpc_admin_programs|PGRST202/.test(String((e && (e.detail || e.code)) || '')) || (e && e.status === 404))
        ? 'ฐานข้อมูลยังไม่มีส่วนของ "ระบบและโปรแกรม" — ต้องรันไฟล์ SQL 116 ก่อน (ตามใบครูทำ)' : 'โหลดรายการไม่สำเร็จ: ' + errText(e);
    }
    drawList();
  }

  /* ───────────── รายการ ───────────── */
  function drawList() {
    root.textContent = '';
    const card = el('div', 'card');
    const top = el('div'); top.style.cssText = 'display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:8px';
    const tt = el('div'); tt.style.flex = '1 1 260px';
    tt.appendChild(el('h2', '', 'ระบบและโปรแกรม บนหน้าแรก')).style.cssText = 'margin:0 0 4px;font-size:18px';
    tt.appendChild(el('div', 'muted small', 'เรียงตามลำดับนี้ · แก้แล้วหน้าแรกเปลี่ยนทันที ไม่ต้องอัปเว็บใหม่ · ระบบของเกมเพลินกดแล้วเปิดใช้ทันที เว็บภายนอกมีกล่องบอกก่อนออก'));
    top.appendChild(tt);
    if (items) top.appendChild(btn('+ เพิ่มระบบหรือโปรแกรม', 'btn-primary', function () { openForm(null); }));
    card.appendChild(top);
    const st = el('div', 'err-box'); st.id = 'pa-status'; st.setAttribute('role', 'alert'); card.appendChild(st);
    root.appendChild(card);
    if (loadErr) msg(loadErr);
    if (!items) return;

    const live = items.filter(function (x) { return !x.deleted_at; });
    const trash = items.filter(function (x) { return x.deleted_at; });
    const list = el('div');
    if (!live.length) list.appendChild(el('p', 'muted', 'ยังไม่มีรายการ'));
    live.forEach(function (x, i) { list.appendChild(row(x, i, live)); });
    card.appendChild(list);

    if (trash.length) {
      const tc = el('div', 'card'); tc.style.marginTop = '14px';
      tc.appendChild(el('h3', '', '🗑 ถังขยะ (' + trash.length + ')')).style.cssText = 'margin:0 0 4px;font-size:16px';
      tc.appendChild(el('div', 'muted small', 'ไม่ขึ้นหน้าเว็บ · กู้คืนแล้วจะเป็น "ยังไม่ขึ้นเว็บ" ให้ตรวจก่อนเปิดเอง'));
      trash.forEach(function (x) {
        const r = el('div', 'pa-row');
        r.appendChild(thumb(x));
        const n = el('div', 'pa-name'); n.appendChild(el('b', '', x.name)); r.appendChild(n);
        const a = el('div', 'pa-act');
        a.appendChild(btn('↩ กู้คืน', '', function () { act(x, 'restore'); }));
        const del = btn('ลบถาวร', '', function () {
          if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'กดอีกครั้งเพื่อลบถาวร (กู้ไม่ได้)'; return; }
          act(x, 'purge');
        });
        a.appendChild(del); r.appendChild(a); tc.appendChild(r);
      });
      root.appendChild(tc);
    }
  }
  function thumb(x) {
    const t = el('div', 'pa-thumb');
    const im = x.detail && x.detail.images && x.detail.images[0];
    const src = im && P.imgSrc(im.src);
    if (src) { const i = el('img'); i.src = src; i.alt = ''; t.appendChild(i); } else t.textContent = x.emoji || '🧩';
    return t;
  }
  function row(x, i, live) {
    const r = el('div', 'pa-row');
    r.appendChild(thumb(x));
    const n = el('div', 'pa-name');
    n.appendChild(el('b', '', x.name));
    n.appendChild(el('span', 'pa-tag ' + x.see, seeTh(x.see)));
    const k = P.kindOf(x.url);
    const dl = (x.detail && x.detail.downloads || []).length;
    n.appendChild(el('span', 'muted', (k ? (k.kind === 'own' ? 'ระบบของเกมเพลิน · gameplearn.com' + x.url : 'เว็บภายนอก · ' + k.host) : 'มีแต่ไฟล์ดาวน์โหลด')
      + (dl ? ' · ดาวน์โหลด ' + dl + ' ไฟล์' : '') + (x.locked ? ' · 🔒 ลิงก์ล็อก ลบไม่ได้' : '')));
    r.appendChild(n);
    const a = el('div', 'pa-act');
    a.appendChild(btn('✏️ แก้ไข', '', function () { openForm(x); }));
    const view = el('a', 'btn btn-sm', '👁 ดูหน้า'); view.href = 'program.html?p=' + encodeURIComponent(x.code); view.target = '_blank'; view.rel = 'noopener';
    a.appendChild(view);
    a.appendChild(btn('🔗 คัดลอกลิงก์', '', function (ev) {
      const link = location.origin + '/program.html?p=' + encodeURIComponent(x.code);
      const b = ev.currentTarget;
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { b.textContent = '✓ คัดลอกแล้ว'; },
        function () { b.textContent = link; }).then(function () { setTimeout(function () { b.textContent = '🔗 คัดลอกลิงก์'; }, 2500); });
    }, 'คัดลอกลิงก์หน้ารายละเอียดของ ' + x.name));
    a.appendChild(btn(x.see === 'hid' ? '👁 ขึ้นเว็บ (ทุกคน)' : '🙈 ซ่อน', '', function () { act(x, x.see === 'hid' ? 'see_all' : 'see_hid', x.see); }));
    if (x.has_prev) a.appendChild(btn('↶ เลิกทำ', '', function () { act(x, 'undo'); }, 'กลับไปฉบับก่อนแก้ครั้งล่าสุด'));
    const up = btn('⬆', '', function () { move(live, i, -1); }, 'เลื่อนขึ้น'); up.disabled = i === 0; a.appendChild(up);
    const dn = btn('⬇', '', function () { move(live, i, 1); }, 'เลื่อนลง'); dn.disabled = i === live.length - 1; a.appendChild(dn);
    if (!x.locked) a.appendChild(btn('🗑', '', function () { act(x, 'trash'); }, 'ย้าย ' + x.name + ' ไปถังขยะ'));
    r.appendChild(a);
    return r;
  }
  let lastUndo = null;
  async function act(x, what, before) {
    try {
      await call('rpc_admin_program_do', { p_code: x.code, p_act: what });
      toast();
      await reload();
      if (what === 'see_hid' || what === 'see_all' || what === 'trash') {
        lastUndo = { code: x.code, act: what === 'trash' ? 'restore' : 'see_' + before };
        msg((what === 'trash' ? 'ย้าย "' + x.name + '" ไปถังขยะแล้ว' : (what === 'see_hid' ? 'ซ่อน "' : 'เปิด "') + x.name + '" แล้ว'), false);
        const m = $('pa-status');
        if (m) m.appendChild(btn('เลิกทำ', '', async function () {
          const u = lastUndo; lastUndo = null;
          try { await call('rpc_admin_program_do', { p_code: u.code, p_act: u.act }); toast(); await reload(); } catch (e) { msg(errText(e)); }
        }));
      }
    } catch (e) { msg(errText(e)); }
  }
  async function move(live, i, d) {
    const codes = live.map(function (x) { return x.code; });
    const j = i + d; if (j < 0 || j >= codes.length) return;
    const t = codes[i]; codes[i] = codes[j]; codes[j] = t;
    try { items = await call('rpc_admin_program_order', { p_codes: codes }); drawList(); } catch (e) { msg(errText(e)); await reload(); }
  }

  /* ───────────── ฟอร์มเพิ่ม/แก้ ───────────── */
  function blank() { return { code: null, name: '', summary: '', url: '', emoji: '🧩', see: 'all', locked: false, detail: { body: '', images: [], videos: [], downloads: [], more: [] } }; }
  function openForm(x) {
    const s = JSON.parse(JSON.stringify(x || blank()));
    s.detail = Object.assign({ body: '', images: [], videos: [], downloads: [], more: [] }, s.detail || {});
    form = { s: s, v: x ? x.updated_at : null, dirty: false };
    drawForm();
    root.scrollIntoView({ block: 'start' });
  }
  function field(label, req, hint) {
    const f = el('div', 'pa-f');
    const l = el('div', 'lab', label);
    if (req) { const r = el('span', 'req', ' *'); l.appendChild(r); }
    if (hint) { const h = el('span', 'muted small', ' ' + hint); h.style.fontWeight = '400'; l.appendChild(h); }
    f.appendChild(l); return f;
  }
  function input(val, max, ph, onIn, multi) {
    const i = el(multi ? 'textarea' : 'input');
    if (!multi) i.type = 'text';
    i.value = val || ''; i.maxLength = max; if (ph) i.placeholder = ph;
    i.addEventListener('input', function () { onIn(i.value); form.dirty = true; preview(); });
    return i;
  }
  function counter(i, max) {
    const c = el('div', 'muted small'); c.style.textAlign = 'right';
    const up = function () { c.textContent = i.value.length.toLocaleString('th-TH') + ' / ' + max.toLocaleString('th-TH'); };
    i.addEventListener('input', up); up(); return c;
  }
  function linkMsg(m, v, allowEmpty) {
    if (!v.trim()) { m.textContent = allowEmpty ? '' : 'ยังไม่ได้ใส่ลิงก์'; m.className = 'pa-msg' + (allowEmpty ? '' : ' bad'); return true; }
    try {
      const c = P.checkLink(v);
      m.textContent = c.kind === 'own' ? '✓ ระบบของเกมเพลิน — ปุ่มบนการ์ดเปิดใช้ทันที (' + c.href + ')'
        : '✓ ' + (c.site ? c.site + ' · ' : '') + c.host + (c.host === 'drive.google.com' || c.host === 'docs.google.com' ? ' — ตรวจว่าแชร์เป็น "ทุกคนที่มีลิงก์" แล้ว (ลองเปิดในหน้าต่างไม่ระบุตัวตน)' : '');
      m.className = 'pa-msg ok'; return true;
    } catch (e) { m.textContent = e.message; m.className = 'pa-msg bad'; return false; }
  }

  function drawForm() {
    const s = form.s, d = s.detail;
    root.textContent = '';
    const card = el('div', 'card');
    card.appendChild(el('h2', '', s.code ? 'แก้ไข: ' + s.name : 'เพิ่มระบบหรือโปรแกรม')).style.cssText = 'margin:0 0 12px;font-size:18px';
    const st = el('div', 'err-box'); st.id = 'pa-status'; st.setAttribute('role', 'alert'); card.appendChild(st);
    const grid = el('div', 'pa-form');
    const L = el('div'), R = el('div', 'pa-prev');
    grid.appendChild(L); grid.appendChild(R); card.appendChild(grid);

    /* 1 ชื่อ */
    let f = field('1 · ชื่อบนการ์ด', true);
    const iName = input(s.name, LIM.name, 'เช่น โปรแกรมจัดตารางสอน', function (v) { s.name = v; });
    f.appendChild(iName); L.appendChild(f);
    /* 2 ใช้ทำอะไร */
    f = field('2 · ใช้ทำอะไร', true, 'ขึ้นบนการ์ด 2–3 บรรทัด');
    const iSum = input(s.summary, LIM.summary, 'อธิบายสั้น ๆ ว่าช่วยครูหรือนักเรียนทำอะไร', function (v) { s.summary = v; }, true);
    f.appendChild(iSum); f.appendChild(counter(iSum, LIM.summary)); L.appendChild(f);
    /* 3 ลิงก์เปิดเว็บ */
    f = field('3 · ลิงก์เปิดเว็บ', false, s.locked ? '🔒 ระบบนี้ล็อกลิงก์ไว้' : 'เว้นว่างได้ถ้ามีแต่ไฟล์ดาวน์โหลด');
    const iUrl = input(s.url, 2000, 'https://… หรือลิงก์ในเว็บเกมเพลิน เช่น /cert/admin', function (v) { s.url = v; linkMsg(mUrl, v, true); });
    iUrl.disabled = !!s.locked;
    const mUrl = el('div', 'pa-msg'); linkMsg(mUrl, s.url, true);
    f.appendChild(iUrl); f.appendChild(mUrl); L.appendChild(f);
    /* 4 ดาวน์โหลด */
    f = field('4 · ลิงก์ดาวน์โหลด', false, 'สูงสุด ' + LIM.downloads + ' ไฟล์ · ลิงก์จากปุ่ม "แชร์" ของ Google Drive/OneDrive ได้');
    const dlBox = el('div', 'pa-list'); f.appendChild(dlBox);
    const drawDl = function () {
      dlBox.textContent = '';
      d.downloads.forEach(function (x, i) {
        const r = el('div'); const sub = el('div', 'pa-sub');
        sub.appendChild(input(x.label, LIM.label, 'ชื่อไฟล์ เช่น สำหรับ Windows', function (v) { x.label = v; }));
        const m = el('div', 'pa-msg');
        sub.appendChild(input(x.url, 2000, 'https://…', function (v) { x.url = v; linkMsg(m, v); }));
        sub.appendChild(m); linkMsg(m, x.url || '');
        sub.appendChild(input(x.note, LIM.note, 'หมายเหตุ (ไม่บังคับ) เช่น ใช้กับ Windows 10 ขึ้นไป · ขนาด 25 MB', function (v) { x.note = v; }));
        r.appendChild(sub); r.appendChild(rowBtns(d.downloads, i, drawDl)); dlBox.appendChild(r);
      });
      addBtn.disabled = d.downloads.length >= LIM.downloads; preview();
    };
    const addBtn = btn('+ เพิ่มลิงก์ดาวน์โหลด', '', function () { d.downloads.push({ label: '', url: '', note: '' }); drawDl(); });
    f.appendChild(addBtn); L.appendChild(f); drawDl();
    /* 5 ภาพ */
    f = field('5 · รูปภาพ', false, 'ภาพแรก = ปกบนการ์ด · สูงสุด ' + LIM.images + ' ภาพ · png/jpg/webp');
    const imBox = el('div', 'pa-imgs'); f.appendChild(imBox);
    const drawIm = function () {
      imBox.textContent = '';
      d.images.forEach(function (x, i) {
        const c = el('div', 'pa-img'); const im = el('img'); im.src = P.imgSrc(x.src); im.alt = ''; c.appendChild(im);
        const sub = el('div', 'pa-sub');
        if (i === 0) sub.appendChild(el('span', 'prog-badge', 'ปก'));
        sub.appendChild(input(x.alt, LIM.alt, 'คำบรรยายภาพ (ช่วยผู้ใช้โปรแกรมอ่านจอ)', function (v) { x.alt = v; }));
        sub.appendChild(rowBtns(d.images, i, drawIm, true)); c.appendChild(sub); imBox.appendChild(c);
      });
      upWrap.hidden = d.images.length >= LIM.images; preview();
    };
    const upWrap = el('div'); upWrap.style.marginTop = '8px';
    const ok = el('label'); ok.style.cssText = 'display:flex;gap:8px;align-items:flex-start;font-size:14px';
    const cb = el('input'); cb.type = 'checkbox'; ok.appendChild(cb);
    ok.appendChild(el('span', '', 'ภาพที่จะอัปไม่มีชื่อ ใบหน้า หรือคะแนนของนักเรียน (ภาพที่อัปแล้วเปิดดูได้ทันทีแม้รายการยังไม่ขึ้นเว็บ)'));
    const file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp'; file.multiple = true; file.disabled = true;
    file.className = 'sr-only'; file.id = 'pa-file';
    /* ปุ่มเลือกไฟล์ของเบราว์เซอร์ขึ้นภาษาอังกฤษ — ซ่อนไว้แล้วใช้ป้ายภาษาไทยแทน (กดป้าย = กดปุ่มเลือกไฟล์) */
    const pick = el('label', 'btn btn-sm', '📁 เลือกภาพจากเครื่อง'); pick.htmlFor = 'pa-file'; pick.setAttribute('aria-disabled', 'true'); pick.style.opacity = '.5';
    pick.addEventListener('click', function (ev) { if (file.disabled) ev.preventDefault(); });
    cb.addEventListener('change', function () { file.disabled = !cb.checked; pick.setAttribute('aria-disabled', String(!cb.checked)); pick.style.opacity = cb.checked ? '' : '.5'; });
    const upMsg = el('div', 'pa-msg');
    file.addEventListener('change', async function () {
      const fs = Array.prototype.slice.call(file.files || []); file.value = '';
      for (const fl of fs) {
        if (d.images.length >= LIM.images) { upMsg.textContent = 'ครบ ' + LIM.images + ' ภาพแล้ว'; upMsg.className = 'pa-msg bad'; break; }
        upMsg.textContent = 'กำลังย่อและอัปโหลด ' + fl.name + '…'; upMsg.className = 'pa-msg';
        try { const src = await upload(fl); d.images.push({ src: src, alt: '' }); form.dirty = true; drawIm(); upMsg.textContent = '✓ อัปโหลดแล้ว — กด "บันทึก" ด้านล่างเพื่อใช้ภาพนี้'; upMsg.className = 'pa-msg ok'; }
        catch (e) { upMsg.textContent = fl.name + ': ' + errText(e); upMsg.className = 'pa-msg bad'; break; }
      }
    });
    upWrap.appendChild(ok); upWrap.appendChild(file); upWrap.appendChild(pick); upWrap.appendChild(upMsg);
    f.appendChild(upWrap);
    const emoL = el('div', 'muted small', 'ไม่มีภาพ = ใช้รูปสัญลักษณ์บนการ์ด:'); emoL.style.marginTop = '10px'; f.appendChild(emoL);
    const emo = el('div', 'pa-emo');
    EMOJI.forEach(function (e) {
      const b = el('button', '', e); b.type = 'button'; b.setAttribute('aria-pressed', String(s.emoji === e)); b.setAttribute('aria-label', 'ใช้รูปสัญลักษณ์ ' + e);
      b.addEventListener('click', function () { s.emoji = e; form.dirty = true; Array.prototype.forEach.call(emo.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); preview(); });
      emo.appendChild(b);
    });
    f.appendChild(emo); L.appendChild(f); drawIm();
    /* 6 วิดีโอ */
    f = field('6 · ลิงก์วิดีโอ', false, 'YouTube เล่นในหน้าเว็บได้เลย · เว็บอื่นเป็นปุ่มลิงก์ · สูงสุด ' + LIM.videos + ' รายการ');
    const vBox = el('div', 'pa-list'); f.appendChild(vBox);
    const drawV = function () {
      vBox.textContent = '';
      d.videos.forEach(function (x, i) {
        const r = el('div'); const sub = el('div', 'pa-sub');
        sub.appendChild(input(x.title, LIM.vtitle, 'ชื่อวิดีโอ เช่น วิธีติดตั้ง', function (v) { x.title = v; }));
        const m = el('div', 'pa-msg');
        sub.appendChild(input(x.url, 2000, 'https://www.youtube.com/watch?v=…', function (v) { x.url = v; linkMsg(m, v); }));
        sub.appendChild(m); linkMsg(m, x.url || '');
        r.appendChild(sub); r.appendChild(rowBtns(d.videos, i, drawV)); vBox.appendChild(r);
      });
      vAdd.disabled = d.videos.length >= LIM.videos; preview();
    };
    const vAdd = btn('+ เพิ่มลิงก์วิดีโอ', '', function () { d.videos.push({ url: '', title: '' }); drawV(); });
    f.appendChild(vAdd); L.appendChild(f); drawV();
    /* 7 รายละเอียดโปรแกรม */
    f = field('7 · ข้อความรายละเอียดโปรแกรม', false, 'เว้นบรรทัดว่าง = ย่อหน้าใหม่ · ขึ้นบรรทัดด้วย "- " = รายการ · **ข้อความ** = ตัวหนา · วางลิงก์ https:// แล้วกดได้');
    const iBody = input(d.body, LIM.body, 'โปรแกรมนี้ทำอะไรได้บ้าง เหมาะกับใคร เริ่มใช้อย่างไร', function (v) { d.body = v; }, true);
    iBody.style.minHeight = '140px';
    f.appendChild(iBody); f.appendChild(counter(iBody, LIM.body)); L.appendChild(f);
    /* 8 หัวข้ออื่น ๆ */
    f = field('8 · รายละเอียดอื่น ๆ', false, 'เพิ่มหัวข้อเองได้ เช่น วิธีติดตั้ง · ความต้องการของเครื่อง · ผู้พัฒนา · ติดต่อ · ข้อความใช้รูปแบบเดียวกับข้อ 7');
    const mBox = el('div', 'pa-list'); f.appendChild(mBox);
    const drawM = function () {
      mBox.textContent = '';
      d.more.forEach(function (x, i) {
        const r = el('div'); const sub = el('div', 'pa-sub');
        sub.appendChild(input(x.h, LIM.h, 'ชื่อหัวข้อ', function (v) { x.h = v; }));
        sub.appendChild(input(x.t, LIM.t, 'ข้อความ', function (v) { x.t = v; }, true));
        r.appendChild(sub); r.appendChild(rowBtns(d.more, i, drawM)); mBox.appendChild(r);
      });
      mAdd.disabled = d.more.length >= LIM.more; preview();
    };
    const mAdd = btn('+ เพิ่มหัวข้อ', '', function () { d.more.push({ h: '', t: '' }); drawM(); });
    f.appendChild(mAdd); L.appendChild(f); drawM();
    /* 9 ใครเห็น */
    f = field('9 · ใครเห็นได้บ้าง', true);
    const see = el('div', 'pa-see'); see.setAttribute('role', 'radiogroup');
    [['all', 'ทุกคน', 'ขึ้นหน้าแรกทันที'], ['tea', 'เฉพาะครู', 'ขึ้นเมื่อเข้าสู่ระบบด้วย Google แล้ว (ซ่อนแค่การ์ด คนที่มีลิงก์ปลายทางยังเปิดได้)'], ['hid', 'ยังไม่ขึ้นเว็บ', 'เก็บไว้แก้ต่อ']].forEach(function (o) {
      const l = el('label'); const r = el('input'); r.type = 'radio'; r.name = 'pa-see'; r.value = o[0]; r.checked = s.see === o[0];
      r.addEventListener('change', function () { s.see = o[0]; form.dirty = true; preview(); });
      l.appendChild(r); l.appendChild(document.createTextNode(' ' + o[1])); l.appendChild(el('span', '', o[2])); see.appendChild(l);
    });
    f.appendChild(see); L.appendChild(f);

    /* ปุ่มบันทึก */
    const bar = el('div', 'pa-bar');
    const save = btn('💾 บันทึก', 'btn-primary', function () { doSave(save); });
    save.classList.remove('btn-sm');
    bar.appendChild(save);
    bar.appendChild(btn('ยกเลิก', '', function () {
      if (form.dirty && bar.dataset.sure !== '1') { bar.dataset.sure = '1'; msg('มีส่วนที่แก้แล้วยังไม่บันทึก — กด "ยกเลิก" อีกครั้งเพื่อทิ้ง'); return; }
      form = null; reload();
    }));
    L.appendChild(bar);

    R.appendChild(el('div', 'muted small', 'ตัวอย่างการ์ด — เปลี่ยนตามที่พิมพ์')).style.marginBottom = '6px';
    const pv = el('div'); pv.id = 'pa-preview'; pv.setAttribute('data-preview', ''); R.appendChild(pv);
    root.appendChild(card);
    preview();
  }
  function rowBtns(arr, i, redraw, horiz) {
    const x = el('div', 'pa-x');
    const up = btn('⬆', '', function () { const t = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = t; form.dirty = true; redraw(); }, 'เลื่อนขึ้น'); up.disabled = i === 0;
    const dn = btn('⬇', '', function () { const t = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = t; form.dirty = true; redraw(); }, 'เลื่อนลง'); dn.disabled = i === arr.length - 1;
    const rm = btn('✕', '', function () { arr.splice(i, 1); form.dirty = true; redraw(); }, 'เอาออก');
    x.appendChild(up); x.appendChild(dn); x.appendChild(rm);
    return x;
  }
  function payload() {
    const s = form.s, d = s.detail, t = function (v) { return String(v || '').trim(); };
    let url = t(s.url);
    if (url && !s.locked) url = P.checkLink(url).href;
    return {
      code: s.code || undefined, v: form.v || undefined, name: t(s.name), summary: t(s.summary), url: url, emoji: s.emoji || '', see: s.see,
      detail: {
        body: String(d.body || '').trim(),
        images: d.images.map(function (x) { return { src: x.src, alt: t(x.alt) }; }),
        videos: d.videos.filter(function (x) { return t(x.url) || t(x.title); }).map(function (x) { return { url: P.checkLink(t(x.url)).href, title: t(x.title) }; }),
        downloads: d.downloads.filter(function (x) { return t(x.url) || t(x.label); }).map(function (x) {
          const c = P.checkLink(t(x.url)); if (c.kind !== 'ext') throw new Error('ลิงก์ดาวน์โหลดต้องเป็นลิงก์ภายนอก https://');
          return { label: t(x.label), url: c.href, note: t(x.note) };
        }),
        more: d.more.filter(function (x) { return t(x.h) || t(x.t); }).map(function (x) { return { h: t(x.h), t: String(x.t || '').trim() }; }),
      },
    };
  }
  function check(p) {
    if (!p.name) return 'ยังไม่ได้ใส่ชื่อ (ข้อ 1)';
    if (!p.summary) return 'ยังไม่ได้ใส่ "ใช้ทำอะไร" (ข้อ 2)';
    if (P.hasBad(p.name, true)) return 'ชื่อมีอักขระพิเศษที่ใช้ไม่ได้';
    if (!p.url && !p.detail.downloads.length) return 'ใส่ลิงก์เปิดเว็บ (ข้อ 3) หรือลิงก์ดาวน์โหลด (ข้อ 4) อย่างน้อยหนึ่งอย่าง';
    for (let i = 0; i < p.detail.downloads.length; i++) if (!p.detail.downloads[i].label) return 'ดาวน์โหลดที่ ' + (i + 1) + ' ยังไม่มีชื่อไฟล์';
    for (let i = 0; i < p.detail.more.length; i++) if (!p.detail.more[i].h) return 'หัวข้อที่ ' + (i + 1) + ' ยังไม่มีชื่อหัวข้อ';
    return '';
  }
  async function doSave(b) {
    let p;
    try { p = payload(); } catch (e) { msg(errText(e)); return; }
    const bad = check(p); if (bad) { msg(bad); return; }
    b.disabled = true; b.textContent = 'กำลังบันทึก…';
    try {
      await call('rpc_admin_program_save', { p: p });
      toast(); form = null; await reload();
      msg('บันทึกแล้ว · ' + (p.see === 'hid' ? 'ยังไม่ขึ้นเว็บ' : 'หน้าแรกเปลี่ยนแล้ว'), false);
    } catch (e) {
      b.disabled = false; b.textContent = '💾 บันทึก'; msg('บันทึกไม่สำเร็จ: ' + errText(e));
    }
  }
  function preview() {
    const pv = $('pa-preview'); if (!pv || !form) return;
    const s = form.s, d = s.detail;
    const k = P.kindOf(String(s.url || '').trim());
    const card = {
      code: s.code, name: s.name.trim() || 'ยังไม่ได้ใส่ชื่อ', summary: s.summary, url: k ? k.href : '', emoji: s.emoji, see: s.see, locked: s.locked,
      cover: d.images[0] || null,
      downloads: d.downloads.filter(function (x) { return P.kindOf(String(x.url || '').trim()); }).map(function (x) { return { label: x.label, url: P.kindOf(x.url.trim()).href, note: x.note }; }),
      has_detail: !!(String(d.body || '').trim() || d.images.length > 1 || d.videos.length || d.more.length),
    };
    pv.textContent = ''; pv.appendChild(P.card(card, { preview: true, admin: true }));
  }

  /* ───────────── อัปโหลดภาพ ───────────── */
  function rnd() { const a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function toBlob(cv, type, q) { return new Promise(function (res) { cv.toBlob(res, type, q); }); }
  async function upload(fl) {
    if (!/^image\/(png|jpeg|webp)$/.test(fl.type)) throw new Error('รับเฉพาะภาพ png jpg หรือ webp');
    if (fl.size > 10 * 1024 * 1024) throw new Error('ไฟล์ใหญ่เกิน 10 MB');
    const bmp = await createImageBitmap(fl).catch(function () { throw new Error('เปิดภาพนี้ไม่ได้'); });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    let blob = await toBlob(cv, 'image/webp', 0.85), ext = 'webp';
    if (!blob || blob.type !== 'image/webp') { blob = await toBlob(cv, 'image/jpeg', 0.85); ext = 'jpg'; }
    if (!blob) throw new Error('แปลงภาพไม่สำเร็จ');
    const path = 'program/' + rnd() + '.' + ext;
    const sess = G.session(); await G.ensure();
    let r;
    try {
      r = await fetch(C.SB_URL + '/storage/v1/object/brand/' + path, { method: 'POST',
        headers: { apikey: C.SB_ANON, Authorization: 'Bearer ' + ((G.session() || sess || {}).access_token || ''), 'Content-Type': blob.type, 'x-upsert': 'false' }, body: blob });
    } catch (e) { throw new Error('เชื่อมต่อไม่สำเร็จ — ตรวจอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'); }
    if (!r.ok) { let t = ''; try { t = await r.text(); } catch (e2) {} console.error('[upload-program]', r.status, t.slice(0, 300)); throw new Error('อัปโหลดไม่สำเร็จ (รหัส ' + r.status + ')'); }
    return path;
  }

  window.GPProgAdmin = {
    open: function (box) { root = box; if (form) { drawForm(); return; } reload(); },
  };
})();
