/* เกมเพลิน — "ระบบอื่น ๆ" ส่วนกลาง · V.1.6.53
 *
 * ใช้ร่วม 3 หน้า: หน้าแรก (การ์ด) · program.html (หน้ารายละเอียด) · admin.html (ตัวอย่างการ์ด + ตรวจลิงก์ก่อนบันทึก)
 *   รายการอยู่ในฐาน (ตาราง hub_programs · ไฟล์ SQL 116) อ่านผ่าน rpc_programs / rpc_program เท่านั้น
 *   ฐานตรวจทุกช่องซ้ำเองตอนบันทึก — กติกาในไฟล์นี้มีไว้บอกผู้ดูแลเป็นภาษาไทยก่อนกดบันทึก
 *
 * ชนิดรายการตัดสินจากลิงก์ (ครูไม่ต้องเลือกเอง):
 *   '/…'        = ระบบของเกมเพลิน → ปุ่ม "เปิดใช้งาน" เปิดแท็บใหม่ทันที ไม่มีกล่อง
 *   'https://…' = เว็บภายนอก → กล่องบอกก่อนว่ากำลังจะไปเว็บไหน
 *   ''          = ไม่มีเว็บ มีแต่ลิงก์ดาวน์โหลด
 * ⛔ ไม่มี innerHTML ในไฟล์นี้ — ทุกข้อความจากฐานใส่ด้วย textContent (ชุด t_prog53 นับให้)
 */
(function () {
  'use strict';

  /* ระบบเกียรติบัตร — ใช้เมื่ออ่านฐานไม่ได้ (เน็ต/ฐานล่ม) ให้หมวดยังมีของที่ใช้ได้ */
  var FALLBACK = [{ code: 'cert', name: 'ระบบเกียรติบัตร', summary: 'สร้างเกียรติบัตรออนไลน์ แล้วให้ผู้ร่วมงานสแกน QR รับเองได้ · สำหรับครูและผู้จัดงาน',
    url: '/cert/admin', emoji: '🏅', see: 'all', locked: true, cover: { src: '/img/cert_cover.jpg', alt: 'ภาพปกระบบเกียรติบัตร' }, downloads: [], has_detail: false }];

  /* ลิงก์ย่อ = มองไม่เห็นปลายทางจริง (ฐานมีรายการเดียวกัน) */
  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 's.id', 'shorturl.at', 'rb.gy',
    't.ly', 'tiny.cc', 'lnkd.in', 'shorturl.asia', 'lin.ee', 'qrco.de'];
  var SITES = [
    [/^drive\.google\.com$/, 'Google Drive'], [/^docs\.google\.com$/, 'Google Docs'], [/^sites\.google\.com$/, 'Google Sites'],
    [/^forms\.(gle|google\.com)$/, 'Google Forms'], [/^script\.google\.com$/, 'Google Apps Script'],
    [/^(www\.)?github\.com$/, 'GitHub'], [/^[a-z0-9-]+\.github\.io$/, 'GitHub Pages'],
    [/^(onedrive\.live\.com|1drv\.ms|[a-z0-9-]+\.sharepoint\.com)$/, 'OneDrive'],
    [/^(www\.|m\.)?youtube\.com$|^youtu\.be$/, 'YouTube'],
    [/^(www\.)?dropbox\.com$/, 'Dropbox'], [/^play\.google\.com$/, 'Google Play'],
    [/^(apps|itunes)\.apple\.com$/, 'App Store'], [/^(www\.)?canva\.com$/, 'Canva'],
    [/^[a-z0-9-]+(\.[a-z0-9-]+)?\.pages\.dev$/, 'Cloudflare Pages'], [/^(claude\.ai|claude\.site)$/, 'Claude'],
  ];
  /* อักขระควบคุม · ตัวขึ้นบรรทัดพิเศษ · ตัวสลับทิศ (ทำให้ชื่อ/ลิงก์ดูเป็นอย่างอื่น) — เขียนเป็นเลข ตัวจริงมองไม่เห็น */
  var BAD = [[0x00, 0x08], [0x0b, 0x1f], [0x7f, 0x9f], [0x2028, 0x202e], [0x2066, 0x2069], [0xfeff, 0xfeff]];
  function hasBad(s, extra) {
    for (var i = 0; i < s.length; i++) {
      var n = s.charCodeAt(i);
      if (extra && (n === 9 || n === 10 || n === 13)) return true;
      for (var j = 0; j < BAD.length; j++) if (n >= BAD[j][0] && n <= BAD[j][1]) return true;
    }
    return false;
  }
  function fail(m) { var e = new Error(m); e.thai = true; throw e; }

  /* ตรวจลิงก์ที่ผู้ดูแลวาง → { kind: 'own'|'ext', href, host, site } · ผิด = Error ภาษาไทย
     ลิงก์ของเว็บเราเอง (gameplearn.com/…) แปลงเป็นทางสั้นให้ (/cert/admin) */
  function checkLink(raw) {
    var u = String(raw == null ? '' : raw).trim();
    if (!u) fail('ยังไม่ได้ใส่ลิงก์');
    if (u.length > 2000) fail('ลิงก์ยาวเกิน 2,000 ตัวอักษร');
    if (/^(https?:\/\/)?(www\.)?gameplearn\.com(\/|$|[?#])/i.test(u)) {
      var p = u.replace(/^(https?:\/\/)?(www\.)?gameplearn\.com/i, '') || '/';
      return checkPath(p.split('#')[0]);
    }
    if (u.charAt(0) === '/' && u.charAt(1) !== '/') return checkPath(u);
    if (/^http:\/\//i.test(u)) fail('ลิงก์ขึ้นต้น http:// ไม่ปลอดภัย — ใช้ลิงก์ที่ขึ้นต้น https://');
    if (!/^https:\/\//i.test(u)) fail('ลิงก์ต้องขึ้นต้นด้วย https:// — คัดลอกจากแถบที่อยู่ของเบราว์เซอร์ทั้งบรรทัด');
    if (hasBad(u, true) || /[\s"'<>\\`{}|^]/.test(u)) fail('ลิงก์มีช่องว่างหรืออักขระที่ใช้ไม่ได้ — คัดลอกใหม่ทั้งบรรทัด');
    var x;
    try { x = new URL(u); } catch (e) { fail('รูปแบบลิงก์ไม่ถูกต้อง'); }
    var host = u.slice(8).split(/[\/?#]/)[0];
    if (host.indexOf('@') >= 0 || x.username || x.password) fail('ลิงก์มีชื่อผู้ใช้หรือรหัสผ่านฝังอยู่ — ใช้ลิงก์ที่ไม่มีส่วนนี้');
    if (host.indexOf(':') >= 0 || x.port) fail('ลิงก์ระบุพอร์ต — ใช้ลิงก์ปกติของเว็บนั้น');
    host = host.toLowerCase();
    if (!/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(host)) fail('ชื่อเว็บปลายทางไม่ถูกต้อง (ไม่รับเลขไอพีหรือชื่อเว็บภาษาอื่น)');
    if (host.indexOf('xn--') >= 0) fail('ชื่อเว็บปลายทางใช้อักษรพิเศษที่อาจปลอมเป็นเว็บอื่น');
    if (SHORTENERS.indexOf(host.replace(/^www\./, '')) >= 0) fail('ลิงก์ย่อมองไม่เห็นปลายทางจริง — เปิดลิงก์นั้นก่อน แล้วคัดลอกลิงก์เต็มจากแถบที่อยู่');
    if (host === 'drive.google.com' && /^\/drive\/(u\/\d+\/)?(my-drive|home|recent|shared-with-me)/.test(x.pathname))
      fail('ลิงก์นี้เป็นหน้าไดรฟ์ของคุณเอง คนอื่นเปิดไม่ได้ — ใช้ลิงก์จากปุ่ม "แชร์" ของไฟล์');
    /* เก็บแบบที่เบราว์เซอร์จัดรูปให้ (อักษรไทยในลิงก์ถูกแปลงเป็น %xx) — ฐานรับเฉพาะอักขระมาตรฐานของลิงก์ */
    var href = 'https://' + host + x.pathname + x.search + x.hash;
    if (href.length > 2000) fail('ลิงก์ยาวเกิน 2,000 ตัวอักษร');
    return { kind: 'ext', href: href, host: host, site: siteName(host) };
  }
  function checkPath(p) {
    if (!/^\/[A-Za-z0-9_-][A-Za-z0-9\/_.-]{0,199}$/.test(p) || p.indexOf('..') >= 0 || p.indexOf('//') >= 0)
      fail('ลิงก์ในเว็บเกมเพลินไม่ถูกต้อง — เช่น /cert/admin');
    if (/^\/kan-adventure/i.test(p)) fail('เกมอยู่ในหมวดเกมแล้ว — ระบบและโปรแกรม ใช้กับโปรแกรมที่ไม่ใช่เกม');
    return { kind: 'own', href: p, host: 'gameplearn.com', site: 'ระบบของเกมเพลิน' };
  }
  function siteName(host) {
    for (var i = 0; i < SITES.length; i++) if (SITES[i][0].test(host)) return SITES[i][1];
    return '';
  }
  /* ลิงก์ที่มาจากฐาน (ผ่านการตรวจแล้ว) → ชนิด · ตรวจซ้ำอีกชั้น ไม่ผ่าน = ไม่แสดงลิงก์ */
  function kindOf(u) {
    if (!u) return null;
    try { var c = checkLink(u); return (c.kind === 'own' && u.charAt(0) !== '/') ? null : c; } catch (e) { return null; }
  }
  function imgSrc(src) {
    var C = window.GP_CONFIG || {};
    if (/^\/img\/[a-z0-9_-]{1,60}\.(webp|jpg|png)$/.test(src || '')) return src;
    if (/^program\/[a-z0-9]{12,40}\.(webp|jpg|png)$/.test(src || '')) return C.SB_URL + '/storage/v1/object/public/brand/' + src;
    return '';
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  /* ปุ่ม/ลิงก์ไปยังปลายทาง: ระบบของเรา = แท็บใหม่ทันที · ภายนอก = data-leave (กล่องบอกก่อนออก) */
  function linkBtn(c, label, cls, name) {
    var a = el('a', cls, label);
    a.href = c.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (c.kind === 'ext') { a.setAttribute('data-leave', ''); if (c.site) a.setAttribute('data-site', c.site); }
    if (name) { var s = el('span', 'sr-only', ' ' + name); a.appendChild(s); }
    return a;
  }

  /* [V.1.6.54 · รบ-2 · รบ-3] ข้อความรายละเอียด → ย่อหน้า · รายการ · ตัวหนา · ลิงก์ที่กดได้
     รูปแบบที่ครูพิมพ์ได้: เว้นบรรทัดว่าง = ย่อหน้าใหม่ · บรรทัดขึ้นต้น "- " = รายการ · **ข้อความ** = ตัวหนา
     · ลิงก์ https://… ที่ผ่านกติกาลิงก์ = กดได้ (เว็บภายนอกมีกล่องบอกก่อนออก) · อย่างอื่นเป็นตัวอักษรตามที่พิมพ์
     ⛔ ไม่ตีความ HTML — สร้างทีละส่วนด้วย createElement + textContent */
  var URL_RE = /https:\/\/[^\s<>"'`]+/g;
  function inline(parent, text) {
    String(text).split(/(\*\*[^*\n]+\*\*)/).forEach(function (part) {
      if (/^\*\*[^*\n]+\*\*$/.test(part)) { var b = el('strong'); links(b, part.slice(2, -2)); parent.appendChild(b); }
      else links(parent, part);
    });
  }
  function links(parent, text) {
    var last = 0, m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      var raw = m[0].replace(/[.,;:!?)\]]+$/, '');          /* เครื่องหมายท้ายประโยคไม่ใช่ส่วนของลิงก์ */
      var c = kindOf(raw);
      if (!c) continue;
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = linkBtn(c, raw, 'prog-link');
      parent.appendChild(a);
      last = m.index + raw.length;
      URL_RE.lastIndex = last;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function rich(text) {
    var d = el('div', 'prog-body');
    String(text || '').replace(/\r/g, '').split(/\n{2,}/).forEach(function (blk) {
      if (!blk.trim()) return;
      var lines = blk.split('\n'), ul = null, p = null;
      lines.forEach(function (ln) {
        if (/^\s*[-•]\s+/.test(ln)) {
          p = null;
          if (!ul) { ul = el('ul'); d.appendChild(ul); }
          var li = el('li'); inline(li, ln.replace(/^\s*[-•]\s+/, '')); ul.appendChild(li);
        } else {
          ul = null;
          if (!p) { p = el('p'); d.appendChild(p); } else p.appendChild(el('br'));
          inline(p, ln);
        }
      });
    });
    return d;
  }

  /* การ์ดหนึ่งใบ (หน้าแรก + ตัวอย่างในหน้าผู้ดูแล) */
  function card(p, opt) {
    opt = opt || {};
    var art = el('article', 'pcard' + (p.locked ? ' own' : ''));
    var cov = el('div', 'pcover');
    var src = p.cover && imgSrc(p.cover.src);
    if (src) {
      var im = el('img'); im.src = src; im.alt = (p.cover && p.cover.alt) || ''; im.loading = 'lazy'; im.decoding = 'async';
      cov.appendChild(im);
    } else {
      cov.classList.add('emo');
      var sp = el('span', '', p.emoji || '🧩'); sp.setAttribute('aria-hidden', 'true'); cov.appendChild(sp);
    }
    art.appendChild(cov);
    var body = el('div', 'gbody');
    body.appendChild(el('h3', '', p.name || 'ยังไม่ได้ใส่ชื่อ'));
    body.appendChild(el('div', 'pdesc', p.summary || ''));
    var c = kindOf(p.url), dls = (p.downloads || []).filter(function (d) { return kindOf(d.url); });
    var src2;
    if (c && c.kind === 'own') src2 = el('div', 'psrc own', '✓ ระบบของเกมเพลิน · กดแล้วใช้ได้เลย');
    else if (c) src2 = el('div', 'psrc', '↗ เว็บภายนอก · ' + (c.site || c.host));
    else if (dls.length) { var k = kindOf(dls[0].url); src2 = el('div', 'psrc', '⬇ ' + (dls[0].note || ('ไฟล์อยู่ที่ ' + (k.site || k.host)))); }
    if (src2) body.appendChild(src2);
    if (p.see === 'tea' && opt.admin) body.appendChild(el('div', 'psrc', '🔒 เห็นเฉพาะครูที่เข้าสู่ระบบ'));
    art.appendChild(body);

    var foot = el('div', 'gfoot');
    var page = 'program.html?p=' + encodeURIComponent(p.code || '');
    if (c && c.kind === 'own') foot.appendChild(linkBtn(c, 'เปิดใช้งาน', 'btn btn-primary', p.name));
    else if (c) foot.appendChild(linkBtn(c, 'เปิดเว็บ ↗', 'btn btn-out', p.name));
    else if (dls.length === 1) foot.appendChild(linkBtn(kindOf(dls[0].url), 'ดาวน์โหลด ⬇', 'btn btn-out', p.name));
    else if (dls.length > 1) { var a = el('a', 'btn btn-out', 'เลือกไฟล์ดาวน์โหลด ⬇'); a.href = page + '#dl'; foot.appendChild(a); }
    if (p.has_detail && p.code) {
      var m = el('a', 'pmore', 'รายละเอียดและวิธีใช้'); m.href = page;
      var s3 = el('span', 'sr-only', ' ' + (p.name || '')); m.appendChild(s3);
      foot.insertBefore(m, foot.firstChild);
    }
    art.appendChild(foot);
    if (opt.preview) Array.prototype.forEach.call(art.querySelectorAll('a'), function (x) { x.addEventListener('click', function (ev) { ev.preventDefault(); }); });
    return art;
  }

  /* อ่านรายการจากฐาน (ฐานคิดเองว่าผู้ใช้คนนี้เห็นอะไร) · อ่านไม่ได้ = ระบบเกียรติบัตรอย่างเดียว */
  function anonRpc(name, body) {   /* เซสชันเสีย/หมดอายุ → ถามแบบคนทั่วไปอีกครั้ง ไม่ให้หมวดหายทั้งหมวด */
    var C = window.GP_CONFIG || {};
    return fetch(C.SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}),
      headers: { apikey: C.SB_ANON, Authorization: 'Bearer ' + C.SB_ANON, 'Content-Type': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function ok(j) { return { list: Array.isArray(j) ? j : FALLBACK, fallback: !Array.isArray(j) }; }
  function load() {
    var G = window.GP;
    if (!G || !G.rpc) return Promise.resolve({ list: FALLBACK, fallback: true });
    if (G.loadSess) G.loadSess();   /* ครูที่เข้าสู่ระบบไว้ เห็นรายการ "เฉพาะครู" ด้วย */
    return G.rpc('rpc_programs', {}).then(ok, function () { return anonRpc('rpc_programs').then(ok); })
      .catch(function () { return { list: FALLBACK, fallback: true }; });
  }
  function loadOne(code) {
    var G = window.GP;
    if (G.loadSess) G.loadSess();
    return G.rpc('rpc_program', { p_code: code }).catch(function () { return anonRpc('rpc_program', { p_code: code }); });
  }

  /* ── กล่องบอกก่อนออกจากเว็บ (ทุกลิงก์ a[data-leave]) ──
     ปลายทางอ่านจากลิงก์ในหน้าเท่านั้น ⛔ ไม่รับที่อยู่ปลายทางจากแถบที่อยู่ของเบราว์เซอร์
     สคริปต์พัง = ลิงก์ยังเปิดแท็บใหม่ได้ตามปกติ (target + rel อยู่ที่ลิงก์แล้ว) */
  var box = null, lastFocus = null;
  function close() {
    if (!box) return;
    document.removeEventListener('keydown', onKey, true);
    box.remove(); box = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
    if (ev.key !== 'Tab' || !box) return;
    var f = box.querySelectorAll('a[href], button'), first = f[0], last = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }
  function ask(a) {
    close();
    lastFocus = a;
    var site = a.getAttribute('data-site') || '';
    box = el('div', 'leave-back');
    var cardEl = el('div', 'leave-box');
    cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-modal', 'true');
    cardEl.setAttribute('aria-labelledby', 'leave-h'); cardEl.setAttribute('aria-describedby', 'leave-d');
    var h = el('h2', '', 'กำลังจะออกจากเว็บเกมเพลิน'); h.id = 'leave-h';
    var d = el('div', ''); d.id = 'leave-d';
    d.appendChild(el('p', '', 'ลิงก์นี้พาไปที่'));
    d.appendChild(el('p', 'leave-host', a.hostname));          /* จากลิงก์จริงที่เบราว์เซอร์แยกให้ */
    if (site) d.appendChild(el('p', 'muted', site));
    d.appendChild(el('p', 'muted small', 'เว็บนี้ไม่ได้อยู่ในความดูแลของเกมเพลิน'));
    var row = el('div', 'leave-act');
    var go = el('a', 'btn btn-primary', 'ไปต่อ ↗');
    go.href = a.href; go.target = '_blank'; go.rel = 'noopener noreferrer';
    go.addEventListener('click', function () { setTimeout(close, 0); });
    var stay = el('button', 'btn', 'อยู่หน้านี้'); stay.type = 'button';
    stay.addEventListener('click', close);
    row.appendChild(go); row.appendChild(stay);
    cardEl.appendChild(h); cardEl.appendChild(d); cardEl.appendChild(row);
    box.appendChild(cardEl);
    box.addEventListener('click', function (ev) { if (ev.target === box) close(); });
    document.body.appendChild(box);
    document.addEventListener('keydown', onKey, true);
    go.focus();
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[data-leave]');
    if (!a || a.protocol !== 'https:' || a.closest('[data-preview]')) return;
    ev.preventDefault();
    ask(a);
  });

  window.GPProg = { checkLink: checkLink, kindOf: kindOf, imgSrc: imgSrc, card: card, load: load, loadOne: loadOne, rich: rich, el: el, linkBtn: linkBtn, hasBad: hasBad, FALLBACK: FALLBACK };
})();
