/* บัญชีบ้านเรา — ตัวแอพหลัก (ไม่ต้อง build เปิดไฟล์ได้เลย) */
(function () {
  'use strict';
  const P = window.Parser, T = window.Themes, DB = window.DB, C = window.Charts;

  /* ---------- ค่าคงที่ / ตัวช่วย ---------- */
  const STOCK = 'ซื้อของเข้าร้าน';
  const SALARY = 'เงินเดือน';
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const MONTHS_S = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const WD = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const WD_S = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const MODE_TH = { day: 'วัน', week: 'สัปดาห์', month: 'เดือน', year: 'ปี' };
  const DEF_ALLOC = { names: ['เงินเก็บครอบครัว', 'ทุนสำรองธุรกิจ', 'เกด'], pcts: [50, 15] };
  const shopName = () => (state.settings.shopName || '').trim() || 'ร้านข้าว';
  /* ชื่อที่ถือว่าเป็น “ร้านค้า” (ชื่อปัจจุบัน + ชื่อเก่าที่เคยตั้ง + ร้านข้าวเดิม) — แยกจากคนในครอบครัว */
  const shopNames = () => [...new Set([shopName(), 'ร้านข้าว', ...(Array.isArray(state.settings.shopNameHist) ? state.settings.shopNameHist : [])])];
  const personKey = (t) => (t.person ? (shopNames().includes(t.person) ? '__shop' : t.person) : '__none');
  const personLabel = (k) => (k === '__none' ? '(ไม่ระบุชื่อ)' : k === '__shop' ? '🏪 ร้านค้า' : k);
  const shopFormTitle = () =>(state.settings.shopForm || '').trim() || 'จดยอด' + shopName();
  const appName = () => (state.settings.appName || '').trim() || 'การเงิน';
  const TABS = [
    ['dash', 'สรุป', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    ['add', 'จดรายการ', '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'],
    ['list', 'รายการ', '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'],
    ['shop', 'ร้าน', '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>'],
    ['ana', 'วิเคราะห์', '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'],
    ['settings', 'ตั้งค่า', '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'],
  ];
  const ICON = {
    edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  };

  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = fromISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = fromISO(s); d.setDate(1); d.setMonth(d.getMonth() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 864e5);
  const weekStart = (s) => { const d = fromISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const be = (y) => y + 543;
  const fmtD = (s) => { const d = fromISO(s); return `${d.getDate()} ${MONTHS_S[d.getMonth()]} ${be(d.getFullYear())}`; };
  const fmtLong = (s) => { const d = fromISO(s); return `วัน${WD[d.getDay()]}ที่ ${d.getDate()} ${MONTHS_S[d.getMonth()]} ${be(d.getFullYear())}`; };
  const fmtShort = (s) => { const d = fromISO(s); return `${d.getDate()} ${MONTHS_S[d.getMonth()]}`; };
  const fmtRow = (s) => { const d = fromISO(s); return `${WD_S[d.getDay()]} ${d.getDate()} ${MONTHS_S[d.getMonth()]}`; };
  const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const round2 = (n) => Math.round(n * 100) / 100;
  const money = (n) => { n = Number(n) || 0; return (n < 0 ? '-' : '') + '฿' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); };
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const sumBy = (list, f) => list.reduce((a, x) => a + f(x), 0);
  const opt = (v, l, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(l)}</option>`;
  const showNum = (x) => (x ? String(round2(x)) : '');
  const fmtField = (s) => { const d = fromISO(s); return `${WD_S[d.getDay()]} ${d.getDate()} ${MONTHS_S[d.getMonth()]} ${be(d.getFullYear())}`; };

  function range(mode, a) {
    if (mode === 'day') return { from: a, to: a, label: fmtLong(a) };
    if (mode === 'week') {
      const f = weekStart(a), t = addDays(f, 6), dt = fromISO(t);
      return { from: f, to: t, label: `${fmtShort(f)} – ${fmtShort(t)} ${be(dt.getFullYear())}` };
    }
    const d = fromISO(a);
    if (mode === 'month') {
      return { from: iso(new Date(d.getFullYear(), d.getMonth(), 1, 12)), to: iso(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)), label: `${MONTHS[d.getMonth()]} ${be(d.getFullYear())}` };
    }
    return { from: `${d.getFullYear()}-01-01`, to: `${d.getFullYear()}-12-31`, label: `ปี ${be(d.getFullYear())}` };
  }
  function step(mode, a, dir) {
    return mode === 'day' ? addDays(a, dir) : mode === 'week' ? addDays(a, 7 * dir) : mode === 'month' ? addMonths(a, dir) : addMonths(a, 12 * dir);
  }
  function buckets(mode, a) {
    const r = range(mode, a), out = [];
    if (mode === 'year') {
      const y = fromISO(a).getFullYear();
      for (let m = 0; m < 12; m++) {
        out.push({ key: `${y}-${pad(m + 1)}`, from: `${y}-${pad(m + 1)}-01`, to: iso(new Date(y, m + 1, 0, 12)), label: MONTHS_S[m], full: `${MONTHS[m]} ${be(y)}` });
      }
      return out;
    }
    const from = mode === 'day' ? addDays(a, -6) : r.from, to = mode === 'day' ? a : r.to;
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const dt = fromISO(d);
      out.push({ key: d, from: d, to: d, label: mode === 'month' ? String(dt.getDate()) : WD_S[dt.getDay()], full: fmtLong(d) });
    }
    return out;
  }
  const keyOf = (mode, date) => (mode === 'year' ? date.slice(0, 7) : date);

  /* ---------- สถานะ ---------- */
  const state = {
    tab: 'dash', tx: [], shopDays: [], moves: [],
    settings: { theme: T.defaultId, categories: null, people: ['เกด'], alloc: null, capital: 0, capDays: 7, cashAdj: 0, cards: [] },
    dash: { mode: 'month', anchor: today(), person: '', catType: 'expense' },
    list: { mode: 'month', anchor: today(), person: '', cat: '', src: '', q: '', open: new Set() },
    add: { date: today(), person: '', text: '', rows: [], help: false, potMode: 'auto' },
    ana: { mode: 'month', anchor: today() },
    shopUI: { mode: 'month', anchor: today(), rg: { split: { k: 'bar' }, days: { k: 'bar' }, open: {} }, form: null, series: { sales: true, cost: true, profit: true } },
    themeGroup: 'pastel', sel: {}, open: {}, personOpen: new Set(), catOpen: null, potOpen: -1, potMonth: '', potAll: false, potMonthOpen: '', personTab: {}, personCatOpen: new Set(), cardOpen: new Set(), cardView: null, potPick: false, cdCats: { in: [], out: [] }, cdUse: { inc: true, exp: true }, kpiEdit: false, kpiAdd: false, kpiView: null, kpiP: { sel: 'range', a: '', pick: false, py: 0 }, kpiBase: null, fcOn: false, fcArgs: null, fcTab: null, fcView: 'cat', kpiOpen: new Set(), dz: { tx: true, shop: true, moves: true, adj: true }, cdCatOpen: false, anaOpen: new Set(), lastLoad: Date.now(),
  };
  const cache = {};

  function cats() {
    let l = state.settings.categories || P.DEFAULT_CATEGORIES;
    if (!l.some((c) => c.name === STOCK)) {
      l = l.slice();
      const def = P.DEFAULT_CATEGORIES.find((c) => c.name === STOCK);
      const fi = l.findIndex((c) => c.name === P.FALLBACK.expense);
      if (def) l.splice(fi >= 0 ? fi : l.length, 0, def);
    }
    return l;
  }
  const catsOf = (type) => cats().filter((c) => c.type === type);
  function catInfo(name, type) {
    return cats().find((c) => c.name === name && (!type || c.type === type)) || cats().find((c) => c.name === name) ||
      { name, emoji: type === 'income' ? '💰' : '📦', color: '#a7a9ad', type: type || 'expense' };
  }
  function knownPeople() {
    const s = new Set(state.settings.people || []);
    state.tx.forEach((t) => { if (t.person) s.add(t.person); });
    return [...s];
  }
  function personFilter(list, p) {
    if (!p) return list;
    if (p === '__none') return list.filter((t) => !t.person);
    return list.filter((t) => t.person === p);
  }
  const total = (list, type) => sumBy(list.filter((t) => t.type === type), (t) => t.amount);
  const inRange = (list, from, to) => list.filter((t) => t.date >= from && t.date <= to);

  async function saveSetting(key) {
    try { await DB.setSetting(key, state.settings[key]); } catch (e) { toast('บันทึกการตั้งค่าไม่สำเร็จ: ' + (e.message || e), true); }
  }
  function toast(msg, err) {
    const el = document.createElement('div');
    el.className = 'toast' + (err ? ' err' : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), err ? 4200 : 2400);
  }
  const chartW = () => Math.max(280, ($('.app') ? $('.app').clientWidth : 360) - 64);

  /* ---------- กราฟ (แตะแล้วมีป้ายลอย + แผงรายละเอียด) ---------- */
  function drawChart(name) {
    const c = cache[name];
    return C[c.type](Object.assign({}, c.opts, { width: c.width ? c.width() : chartW(), sel: state.sel[name] == null ? -1 : state.sel[name] }));
  }
  function readText(name) {
    const i = state.sel[name];
    return i == null || i < 0 ? 'เอานิ้วจิ้มบนกราฟเพื่อดูค่าได้เลย' : cache[name].read(i);
  }
  function chartBlock(name, type, opts, read, extra) {
    cache[name] = Object.assign({ type, opts, read }, extra || {});
    return `<div class="chart-scroll" data-chart="${name}">${drawChart(name)}</div>${cache[name].noRead ? '' : `<div class="readout" id="read-${name}">${readText(name)}</div>`}`;
  }
  function defaultSel(bks, vals) {
    const now = today();
    const ti = bks.findIndex((b) => now >= b.from && now <= b.to);
    if (ti >= 0) return ti;
    for (let i = bks.length - 1; i >= 0; i--) if (vals[i] > 0) return i;
    return -1;
  }

  /* ---------- แถบเลือกช่วงเวลา ---------- */
  function periodBar(k, st, o) {
    o = o || {};
    const modes = o.modes || ['day', 'week', 'month', 'year'];
    const r = range(st.mode, st.anchor);
    return `<div class="pbar pstick">
      <div class="pr1"><div class="seg">${modes.map((m) => `<button class="${st.mode === m ? 'on' : ''}" data-act="p-mode" data-k="${k}" data-v="${m}">${MODE_TH[m]}</button>`).join('')}</div>${o.noToday ? '' : `<button class="btn sm ghost" data-act="p-today" data-k="${k}" ${modes.includes('day') && st.mode === 'day' && st.anchor === today() ? 'disabled' : ''}>วันนี้</button>`}</div>
      <div class="nav pr2"><button class="icon" data-act="p-prev" data-k="${k}" aria-label="ก่อนหน้า">${ICON.prev}</button><button class="plabel" data-act="p-pick" data-k="${k}" aria-label="เลือกวันที่">${r.label} <span class="caret">▾</span></button><button class="icon" data-act="p-next" data-k="${k}" aria-label="ถัดไป">${ICON.next}</button>${o.extra || ''}</div>
    </div>`;
  }
  const stOf = (k) => (k === 'shop' ? state.shopUI : state[k]);

  /* ---------- ช่องวันที่: แตะแล้วเปิดปฏิทินเลย + ปุ่ม ‹ › + ปัดซ้ายขวา ---------- */
  function personField(id, val, attrs) {
    return `<div class="pf"><button type="button" class="pfb ${val ? '' : 'ph'}" data-act="pf-open" data-t="${id}"><span>${val ? '👤 ' + esc(val) : 'เลือกชื่อ'}</span><i class="caret">▾</i></button><input type="hidden" id="${id}" value="${esc(val)}" ${attrs || ''}></div>`;
  }
  function personList() {
    const cnt = new Map();
    state.tx.forEach((t) => { if (t.person) cnt.set(t.person, (cnt.get(t.person) || 0) + 1); });
    const base = [...new Set([...(state.settings.people || []), ...cnt.keys()])];
    return base.sort((a, b) => (cnt.get(b) || 0) - (cnt.get(a) || 0));
  }
  function pfPop(tid) {
    const inp = document.getElementById(tid); if (!inp) return;
    const cur = inp.value.trim();
    const old = $('#pfpop'); if (old) old.remove();
    const m = document.createElement('div'); m.className = 'modal-back center'; m.id = 'pfpop';
    m.innerHTML = `<div class="modal pfm"><h3>เลือกชื่อ</h3><div class="pflist">${personList().map((n) => `<button type="button" class="pfi ${n === cur ? 'on' : ''}" data-pf="${esc(n)}"><span>👤 ${esc(n)}</span>${n === cur ? '<b>✓</b>' : ''}</button>`).join('') || '<div class="sidehint">ยังไม่มีชื่อ เพิ่มด้านล่างได้เลย</div>'}</div>
      <div class="pfnew"><input id="pfNew" placeholder="➕ ชื่อใหม่…" autocomplete="off"><button type="button" class="btn primary" data-pf-add="1">เพิ่ม</button></div>
      <div class="actions"><button type="button" class="btn" data-pf="">ไม่ระบุชื่อ</button><button type="button" class="btn" data-pf-close="1">ปิด</button></div></div>`;
    const pick = (v) => {
      inp.value = v;
      const b = inp.parentElement.querySelector('.pfb'); if (b) { b.classList.toggle('ph', !v); b.firstElementChild.textContent = v ? '👤 ' + v : 'เลือกชื่อ'; }
      if (v && !(state.settings.people || []).includes(v)) { state.settings.people = [...(state.settings.people || []), v]; saveSetting('people'); }
      m.remove(); document.documentElement.classList.remove('nolock-pf');
      inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
    };
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pf],[data-pf-add],[data-pf-close]');
      if (e.target === m || (b && b.dataset.pfClose)) { m.remove(); return; }
      if (!b) return;
      if (b.dataset.pfAdd) { const v = $('#pfNew').value.trim(); if (v) pick(v); return; }
      pick(b.dataset.pf);
    });
    m.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'pfNew') { e.preventDefault(); const v = e.target.value.trim(); if (v) pick(v); } });
    m.addEventListener('touchmove', (e) => { if (!e.target.closest('.pflist')) e.preventDefault(); }, { passive: false });
    document.body.appendChild(m);
  }
  function dateField(id, val, attrs) {
    return `<div class="datef"><button type="button" class="dnav" data-act="d-step" data-t="${id}" data-d="-1" aria-label="วันก่อนหน้า">${ICON.prev}</button><button type="button" class="dshow" data-act="d-open" data-t="${id}"><span class="dtxt">${fmtField(val)}</span></button><button type="button" class="dnav" data-act="d-step" data-t="${id}" data-d="1" aria-label="วันถัดไป">${ICON.next}</button><input type="date" id="${id}" class="dhid" value="${val}" tabindex="-1" ${attrs || ''}></div>`;
  }
  function syncDateLabel(inp) {
    const t = inp.parentElement && inp.parentElement.querySelector('.dtxt');
    if (t && inp.value) t.textContent = fmtField(inp.value);
  }
  function setDate(inp, val) {
    inp.value = val; syncDateLabel(inp);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const parsePot = (v) => (v === '' || v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : String(v));
  const walletCards = () => (state.settings.cards || []).filter((c) => c.wallet && String(c.src).startsWith('inc|'));
  const payCards = () => (state.settings.cards || []).filter((c) => (isWho(c) && ((c.people || []).length || c.wallet)) || (c.wallet && String(c.src).startsWith('inc|')));
  const potOpts = (sel) => opt('', 'เงินในมือ', sel == null) + allocCfg().names.map((n, i) => opt(i, 'กอง: ' + n, sel === i)).join('') + payCards().map((c) => opt('c:' + c.id, c.emoji + ' ' + c.name, sel === 'c:' + c.id)).join('');

  /* ---------- จ่ายจากไหน (ป้ายต่อรายจ่าย) ---------- */
  function srcInfo(t) {
    if (t.pot == null) return { key: 'hand', label: 'ในมือ', color: '', hand: true };
    if (typeof t.pot === 'number') return { key: String(t.pot), label: allocCfg().names[t.pot] || 'กอง', color: `var(--pot${t.pot})` };
    const c = (state.settings.cards || []).find((x) => 'c:' + x.id === t.pot);
    return { key: t.pot, label: c ? c.emoji + ' ' + c.name : 'การ์ดที่ลบแล้ว', color: c ? c.color : '#a7a9ad' };
  }
  const srcTag = (t) => { if (t.type !== 'expense') return ''; const x = srcInfo(t); return `<span class="src ${x.hand ? 'hand' : ''}" style="${x.color ? '--sc:' + x.color : ''}">${esc(x.label)}</span>`; };
  function srcSummary(list, d) {
    const m = new Map();
    list.filter((t) => t.type === 'expense').forEach((t) => { const x = srcInfo(t); const o = m.get(x.key) || Object.assign({ amt: 0 }, x); o.amt += t.amount; m.set(x.key, o); });
    if (!m.size) return '';
    return `<div class="srcsum"><small class="muted">จ่ายจาก</small>${[...m.values()].sort((a, b) => b.amt - a.amt).map((o) => `<span class="src ${o.hand ? 'hand' : ''}" ${d ? `data-act="fc-open" data-k="src" data-v="${esc(o.key)}" data-d="${d}"` : ''} style="${o.color ? '--sc:' + o.color : ''}">${esc(o.label)} ${money(o.amt)}</span>`).join('')}</div>`;
  }
  function srcFilterOptions(sel) {
    return opt('', 'จ่ายจากทุกที่', !sel) + opt('hand', 'เงินในมือ', sel === 'hand') + allocCfg().names.map((n, i) => opt(String(i), n, sel === String(i))).join('') + (state.settings.cards || []).filter((c) => c.wallet).map((c) => opt('c:' + c.id, c.emoji + ' ' + c.name, sel === 'c:' + c.id)).join('');
  }

  /* ---------- แถวรายการ ---------- */
  function txRow(t, compact) {
    const c = catInfo(t.category, t.type);
    return `<div class="trow${compact ? ' compact' : ''}">
      <div class="ico" style="background:${c.color}26">${esc(c.emoji)}</div>
      <div class="tmain"><div class="tdesc">${esc(t.description || c.name)}</div><div class="tsub">${esc(c.name)}${t.person ? ' · ' + esc(t.person) : ''}</div>${t.type === 'expense' ? `<div class="tsrc">${srcTag(t)}</div>` : ''}</div>
      <div class="tamt ${t.type === 'income' ? 'inc' : 'exp'}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</div>
      ${compact ? '' : `<div class="tbtns"><button class="icon" data-act="tx-edit" data-id="${t.id}" aria-label="แก้ไข">${ICON.edit}</button><button class="icon del" data-act="tx-del" data-id="${t.id}" aria-label="ลบ">${ICON.del}</button></div>`}
    </div>`;
  }
  function personSelect(id, val, extra) {
    const ps = knownPeople();
    return `<select id="${id}" ${extra || ''}>${opt('', 'ทุกคน', !val)}${ps.map((p) => opt(p, p, val === p)).join('')}${opt('__none', 'ไม่ระบุชื่อ', val === '__none')}</select>`;
  }

  /* ---------- เงิน 3 กอง (จากหน้าร้านข้าว) ---------- */
  function allocCfg() {
    const a = state.settings.alloc || {};
    return { names: a.names && a.names.length === 3 ? a.names : DEF_ALLOC.names, pcts: a.pcts && a.pcts.length === 2 ? a.pcts : DEF_ALLOC.pcts };
  }
  function defaultAmounts(profit, cfg) {
    const p = Math.max(0, Number(profit) || 0);
    const a = round2((p * cfg.pcts[0]) / 100), b = round2((p * cfg.pcts[1]) / 100);
    return [a, b, round2(p - a - b)];
  }
  const entryAmounts = (e) => (e.alloc && e.alloc.amounts ? e.alloc.amounts : defaultAmounts(e.profit, allocCfg()));
  function potStats() {
    const s = [0, 1, 2].map(() => ({ auto: 0, manIn: 0, out: 0, spend: 0 }));
    state.shopDays.forEach((e) => { const a = entryAmounts(e); [0, 1, 2].forEach((i) => { s[i].auto += a[i] || 0; }); });
    state.moves.forEach((m) => { const x = s[m.pot]; if (!x) return; if (m.dir === 'in') x.manIn += m.amount; else x.out += m.amount; });
    state.tx.forEach((t) => { if (t.type === 'expense' && t.pot != null && s[t.pot]) s[t.pot].spend += t.amount; }); // จ่ายจากกองตอนจดรายการ
    return s.map((x) => ({ auto: round2(x.auto), manIn: round2(x.manIn), out: round2(x.out + x.spend), in: round2(x.auto + x.manIn), bal: round2(x.auto + x.manIn - x.out - x.spend) }));
  }
  // การ์ดกระเป๋าเงิน (เช่น เงินเดือนบอล) แยกจากทุนร้าน: รายรับที่การ์ดนับ และรายจ่ายที่เลือก “จ่ายจากการ์ด”
  const matchSrc = (c, t) => { const [k, a, b] = String(c.src).split('|'); if (k !== 'inc' || t.type !== 'income') return false; return a === 'cat' ? t.category === b : a === 'person' ? t.person === b : true; };
  const isWho = (c) => c.kind === 'who';
  const whoWallets = () => (state.settings.cards || []).filter((c) => isWho(c) && c.wallet);
  const useInc = (c) => c.useInc !== false, useExp = (c) => c.useExp !== false;
  const paidByOther = (c, t) => t.type === 'expense' && typeof t.pot === 'string' && t.pot.startsWith('c:') && t.pot !== 'c:' + c.id;
  const inWho = (c, t, keepOther) => {
    if (c.from && t.date < c.from) return false;
    if (c.skipOther && !keepOther && (c.people || []).length && paidByOther(c, t)) return false;
    if (t.type === 'income' ? !useInc(c) : !useExp(c)) return false;
    const ppl = c.people || [];
    if (ppl.length && !(t.person && ppl.includes(t.person))) {
      if (!(t.type === 'expense' && t.pot === 'c:' + c.id)) return false;
    }
    const cl = t.type === 'income' ? c.catsIn : c.catsOut;
    return !(cl && cl.length) || cl.includes(t.category);
  };
  /* การ์ดแบบเก่า (นับจากแหล่งเดียว) → โครงเลือกเอง รับ/จ่าย */
  function legacyToFlex(c) {
    const [k, a, b] = String(c.src || '').split('|');
    if (k !== 'inc' && k !== 'exp') return null;
    const o = { useInc: k === 'inc', useExp: k === 'exp', people: [], catsIn: [], catsOut: [] };
    if (a === 'cat') o[k === 'inc' ? 'catsIn' : 'catsOut'] = [b];
    if (a === 'person') o.people = [b];
    return o;
  }
  const catCount = (c) => ((c.catsIn || []).length + (c.catsOut || []).length);
  const potCard = (t) => (typeof t.pot === 'string' && t.pot.startsWith('c:') ? (state.settings.cards || []).find((c) => 'c:' + c.id === t.pot) : null);
  const isFam = (t) => whoWallets().some((c) => inWho(c, t)) || (t.type === 'income' ? walletCards().some((c) => matchSrc(c, t)) : (() => { const c = potCard(t); return c ? !isWho(c) || !!c.wallet : false; })());
  const fillWho = (t) => { if (t.person || t.type !== 'expense') return t.person || ''; const c = potCard(t); return c && isWho(c) && (c.people || []).length === 1 ? c.people[0] : ''; };
  /* รายการที่การ์ดนี้นับ (ใช้ตรวจการ์ดซ้อน + ดูรายการ) */
  function cardTx(c) {
    const [k, a, b] = String(c.src || '').split('|');
    if (isWho(c)) return state.tx.filter((t) => inWho(c, t));
    if (c.wallet && k === 'inc') return state.tx.filter((t) => matchSrc(c, t));
    return [];
  }
  /* บทบาทของรายการในการ์ด: name = ตรงชื่อผู้ใช้, paid = จ่ายจากกระเป๋าการ์ดนี้, any = ไม่ได้กรองชื่อ */
  const roleIn = (c, t) => ((c.people || []).length ? ((t.person && c.people.includes(t.person)) ? 'name' : 'paid') : 'any');
  function cardOverlaps(c) {
    const pocket = (x) => (isWho(x) && ((x.people || []).length || x.wallet)) || (x.wallet && String(x.src || '').startsWith('inc|'));
    if (!pocket(c)) return [];
    const mine = cardTx(c); if (!mine.length) return [];
    const res = [], sum = (c2, kind, sh, nameCard) => res.push({ c: c2, kind, nameCard, items: sh, n: sh.length, inn: round2(total(sh, 'income')), out: round2(total(sh, 'expense')) });
    (state.settings.cards || []).forEach((d) => {
      if (d.id === c.id || !pocket(d)) return;
      const ids = new Set(cardTx(d).map((t) => t.id)), sh = mine.filter((t) => ids.has(t.id));
      if (!sh.length) return;
      const real = [], cross = [];
      sh.forEach((t) => { const a = isWho(c) ? roleIn(c, t) : 'any', b = isWho(d) ? roleIn(d, t) : 'any'; (a !== b && a !== 'any' && b !== 'any' ? cross : real).push(t); });
      if (real.length) sum(d, 'real', real, null);
      if (cross.length) sum(d, 'cross', cross, cross.every((t) => roleIn(c, t) === 'name') ? c : d);
    });
    return res;
  }
  /* รายการที่เป็นของการ์ดนี้แต่คนอื่นจ่ายให้ (เมื่อติ๊ก “ไม่นับรายการที่คนอื่นจ่ายให้”) */
  const givenTx = (c) => (isWho(c) && c.skipOther ? state.tx.filter((t) => !inWho(c, t) && inWho(c, t, true)) : []);
  const overlapText = (o) => o.kind === 'cross'
    ? `ต่างบทบาทกับการ์ด “${o.c.name}” · ${o.n} รายการ (ตั้งใจ: การ์ดหนึ่งนับตามชื่อ อีกการ์ดนับตามเงินที่จ่าย)`
    : `นับซ้ำกับการ์ด “${o.c.name}” · ${o.n} รายการ (รับ ${money(o.inn)} · จ่าย ${money(o.out)})`;
  function walletCalc(c) {
    const inn = sumBy(state.tx.filter((t) => matchSrc(c, t)), (t) => t.amount);
    const out = sumBy(state.tx.filter((t) => t.type === 'expense' && t.pot === 'c:' + c.id), (t) => t.amount);
    return { inn: round2(inn), out: round2(out), bal: round2(inn - out) };
  }
  const adjLog = () => (Array.isArray(state.settings.adjLog) ? state.settings.adjLog : []);
  const adjIn = (from, to) => round2(sumBy(adjLog().filter((e) => e.date >= from && e.date <= to), (e) => e.diff));
  function capCalc(from, to) {
    const l = inRange(state.tx, from, to).filter((t) => !isFam(t));
    const hand = round2(total(l, 'income') - total(l, 'expense'));
    const psx = [0, 1, 2].map(() => ({ inn: 0, out: 0 }));
    state.shopDays.filter((e) => e.date >= from && e.date <= to).forEach((e) => { const a = entryAmounts(e); [0, 1, 2].forEach((i) => { psx[i].inn += a[i] || 0; }); });
    state.moves.filter((m) => m.date >= from && m.date <= to).forEach((m) => { if (psx[m.pot]) { if (m.dir === 'in') psx[m.pot].inn += m.amount; else psx[m.pot].out += m.amount; } });
    inRange(state.tx, from, to).forEach((t) => { if (t.type === 'expense' && t.pot != null && psx[t.pot]) psx[t.pot].out += t.amount; });
    const bal = psx.map((x) => round2(x.inn - x.out));
    const potSum = round2(sumBy(bal, (x) => x));
    const adj = round2((from <= '0000-01-01' ? (Number(state.settings.cashAdj) || 0) : 0) + adjIn(from, to));
    const over = from <= '0000-01-01' ? round2(sumBy(bal, (x) => Math.max(-x, 0))) : 0; // กองที่ใช้เกิน หักจากทุนที่เหลือ
    return { hand, adj, psx, bal, potSum, over, free: round2(hand + adj - potSum - over) };
  }
  const ALL_FROM = '0000-01-01', ALL_TO = '9999-12-31';

  /* การ์ดของฉัน (กำหนดเองในหน้าสรุป) */
  function cardSrcOptions(sel) {
    const g = (label, items) => `<optgroup label="${label}">${items.map(([v, l]) => opt(v, l, v === sel)).join('')}</optgroup>`;
    const ppl = knownPeople(), nm = allocCfg().names;
    return g('แบบเลือกเอง', [['flex', '🧩 รายรับ–รายจ่าย (เลือกหมวด/คนเอง)']]) +
      g('ยอดคงเหลือ', [['free', 'ทุนที่เหลือรวม'], ...nm.map((n, i) => ['pot|' + i, 'กอง ' + n])]);
  }
  function cardValue(c) {
    const r = range(state.dash.mode, state.dash.anchor), inR = (t) => t.date >= r.from && t.date <= r.to && (!c.from || t.date >= c.from);
    const [kind, a, b] = String(c.src).split('|');
    if (isWho(c)) {
      const l = cardTx(c).filter(inR), inn = round2(total(l, 'income')), out = round2(total(l, 'expense'));
      if (useInc(c) && !useExp(c)) return { v: inn, type: 'income', two: true, inn, out: 0 };
      if (useExp(c) && !useInc(c)) return { v: out, type: 'expense', two: true, inn: 0, out };
      return { v: round2(inn - out), bal: true, two: true, inn, out };
    }
    if (c.wallet && kind === 'inc') {
      const inn = round2(sumBy(state.tx.filter((t) => matchSrc(c, t) && inR(t)), (t) => t.amount));
      const out = round2(sumBy(state.tx.filter((t) => t.type === 'expense' && t.pot === 'c:' + c.id && inR(t)), (t) => t.amount));
      return { v: round2(inn - out), bal: true, two: true, inn, out };
    }
    if (kind === 'free') return { v: capCalc(ALL_FROM, ALL_TO).free, bal: true, sub: 'ทุนที่เหลือรวม' };
    if (kind === 'pot') {
      const pi = Number(a); let inn = 0, out = 0;
      potEvents().forEach((e) => { if (e.p === pi && e.d >= r.from && e.d <= r.to) { if (e.a >= 0) inn += e.a; else out -= e.a; } });
      inn = round2(inn); out = round2(out);
      return { v: round2(inn - out), bal: true, two: true, inn, out };
    }
    const type = kind === 'inc' ? 'income' : 'expense';
    let l = state.tx.filter((t) => t.type === type && inR(t));
    if (a === 'cat') l = l.filter((t) => t.category === b); else if (a === 'person') l = l.filter((t) => t.person === b);
    const sum = round2(sumBy(l, (t) => t.amount));
    return { v: sum, type, two: true, inn: type === 'income' ? sum : 0, out: type === 'expense' ? sum : 0 };
  }
  function cardHtml(c, prev) {
    const x = cardValue(c), ovs = cardOverlaps(c), warn = ovs.filter((o) => o.kind === 'real').length, cross = ovs.some((o) => o.kind === 'cross');
    const cls = x.bal ? (x.v < 0 ? 'exp' : '') : x.type === 'income' ? 'inc' : 'exp';
    const pills = x.two ? `<span class="mcp inc ${x.inn ? '' : 'z'}"><i>รับ</i><em>${money(x.inn)}</em></span><span class="mcp exp ${x.out ? '' : 'z'}"><i>จ่าย</i><em>${money(x.out)}</em></span>` : (x.sub ? `<small>${esc(x.sub)}</small>` : '');
    const flt = isWho(c) && catCount(c) ? `<small class="mcf">เฉพาะ ${catCount(c)} หมวด</small>` : '';
    const head = `<span>${esc(c.emoji)} ${esc(c.name || 'การ์ดใหม่')}${warn ? ' <i class="mcw" title="นับซ้ำกับการ์ดอื่น">⚠</i>' : cross ? ' <i class="mcw n" title="มีรายการต่างบทบาทกับการ์ดอื่น (ตั้งใจ)">↔</i>' : ''}</span>${flt}<b class="${cls}">${money(x.v)}</b>${pills}`;
    if (prev) return `<div class="mycard prev" style="--ca:${esc(c.color)}"><div class="mc-h">${head}</div></div>`;
    return `<div class="mycard" style="--ca:${esc(c.color)}"><button class="mc-h" data-act="card-open" data-id="${c.id}">${head}</button><button class="icon tiny mc-edit" data-act="card-edit" data-id="${c.id}" aria-label="แก้ไขการ์ด">${ICON.edit}</button></div>`;
  }
  function cardItems(c, pred) {
    pred = pred || (() => true);
    const inM = (t) => pred(t.date);
    const [kind, a, b] = String(c.src).split('|');
    const lab = (t) => (t.description || t.category) + (t.person ? ' · ' + t.person : '');
    if (isWho(c)) {
      const rows = cardTx(c).filter(inM).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.amount - x.amount)).map((t) => ({ date: t.date, label: lab(t), amt: t.type === 'income' ? t.amount : -t.amount }));
      return { rows, who: true };
    }
    if (c.wallet && kind === 'inc') {
      let bal = 0;
      const rows = state.tx.filter((t) => matchSrc(c, t) || (t.type === 'expense' && t.pot === 'c:' + c.id)).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0))
        .map((t) => { const amt = t.type === 'income' ? t.amount : -t.amount; bal += amt; return { date: t.date, label: lab(t), amt, bal: round2(bal) }; }).reverse().filter((x) => inM(x));
      return { rows, bal: true };
    }
    if (kind === 'pot') return { rows: potLedger(Number(a)).filter((x) => pred(x.date)).map((x) => ({ date: x.date, label: x.label, amt: x.amt })) };
    if (kind === 'free') return { rows: [], note: 'ทุนที่เหลือ = เงินในมือ − เงินใน 3 กอง ดูวิธีคิดได้ที่หน้า' + shopName() + '' };
    const type = kind === 'inc' ? 'income' : 'expense';
    let l = state.tx.filter((t) => t.type === type && inM(t));
    if (a === 'cat') l = l.filter((t) => t.category === b); else if (a === 'person') l = l.filter((t) => t.person === b);
    l = l.slice().sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.amount - x.amount));
    return { rows: l.map((t) => ({ date: t.date, label: lab(t), amt: type === 'income' ? t.amount : -t.amount })) };
  }
  function ymPick(kind, ym) {
    const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) - 1, cy = new Date().getFullYear(), ys = [];
    for (let i = Math.min(cy - 8, y); i <= Math.max(cy + 1, y); i++) ys.push(i);
    return `<div class="ympick"><select data-change="${kind}" aria-label="เดือน">${MONTHS.map((n, i) => opt(i, n, i === m)).join('')}</select><select data-change="${kind}" aria-label="ปี">${ys.map((yy) => opt(yy, 'พ.ศ. ' + be(yy), yy === y)).join('')}</select></div>`;
  }
  const ymFromSel = (el) => { const [a, b] = el.parentElement.querySelectorAll('select'); return `${b.value}-${pad(Number(a.value) + 1)}`; };
  const cvPred = (v) => (v.sel === 'all' ? () => true : v.sel === 'month' ? (d) => d.slice(0, 7) === v.ym : (d) => d >= v.r.from && d <= v.r.to);
  const cvLabel = (v) => (v.sel === 'all' ? 'ทั้งหมด' : v.sel === 'month' ? ymLabel(v.ym) : v.r.label);
  function cardModal() {
    const v = state.cardView, c = v && (state.settings.cards || []).find((x) => x.id === v.id);
    if (!c) return closeModal();
    const cvp = cvPred(v), it = cardItems(c, cvp), rows = it.rows || [];
    const incR = rows.filter((x) => x.amt > 0), expR = rows.filter((x) => x.amt < 0);
    const inn = round2(sumBy(incR, (x) => x.amt)), out = round2(-sumBy(expR, (x) => x.amt)), net = round2(inn - out);
    const kind = String(c.src).split('|')[0];
    const only = isWho(c) ? (useInc(c) && !useExp(c) ? 'inc' : useExp(c) && !useInc(c) ? 'exp' : '') : c.wallet || kind === 'pot' ? '' : kind === 'inc' ? 'inc' : kind === 'exp' ? 'exp' : '';
    const tab = only || v.tab || 'inc';
    const show = tab === 'inc' ? incR : expR, tsum = tab === 'inc' ? inn : out;
    const row = (x) => `<div class="irow"><span>${fmtShort(x.date)} · ${esc(x.label)}</span><b class="num ${x.amt >= 0 ? 'inc' : 'exp'}">${money(Math.abs(x.amt))}</b></div>`;
    const list = it.note ? `<div class="sidehint">${it.note}</div>` : !show.length ? `<div class="sidehint">ช่วงนี้ไม่มี${tab === 'inc' ? 'รายรับ' : 'รายจ่าย'}</div>`
      : `<div class="mc-items anaitems">${show.slice(0, 150).map(row).join('')}${show.length > 150 ? `<div class="sidehint">และอีก ${show.length - 150} รายการ</div>` : ''}</div>`;
    const tabs = it.note ? '' : only ? '' : `<div class="seg cvtabs"><button class="${tab === 'inc' ? 'on' : ''}" data-act="cv-tab" data-v="inc"><small>รายรับ</small><b class="inc">${money(inn)}</b></button><button class="${tab === 'exp' ? 'on' : ''}" data-act="cv-tab" data-v="exp"><small>รายจ่าย</small><b class="exp">${money(out)}</b></button></div>`;
    const py = v.py || Number((v.ym || v.r.from).slice(0, 4));
    const have = new Set(cardItems(c).rows.map((x) => x.date.slice(0, 7)));
    const grid = v.pick ? `<div class="mgrid"><div class="mgy"><button class="icon" data-act="cv-yr" data-d="-1" aria-label="ปีก่อน">${ICON.prev}</button><b>พ.ศ. ${be(py)}</b><button class="icon" data-act="cv-yr" data-d="1" aria-label="ปีถัดไป">${ICON.next}</button></div>
      <div class="mg">${MONTHS_S.map((n, k) => { const ym = `${py}-${pad(k + 1)}`; return `<button class="${v.sel === 'month' && ym === v.ym ? 'on' : ''} ${have.has(ym) ? '' : 'dim'}" data-act="cv-m" data-v="${ym}">${n}</button>`; }).join('')}</div></div>` : '';
    const fl = isWho(c) && catCount(c) ? `<div class="cvf">นับเฉพาะหมวด: ${esc([...(c.catsIn || []), ...(c.catsOut || [])].join(', '))}</div>` : '';
    const html = `<div class="cvhead"><h3 class="cvh" style="--ca:${esc(c.color)}">${esc(c.emoji)} ${esc(c.name)}</h3><button class="icon" data-act="modal-close" aria-label="ปิด">✕</button></div>
      ${it.note ? '' : `<div class="cvnet">${only ? 'รวม' : 'สุทธิ'} <b class="${only ? (only === 'inc' ? 'inc' : 'exp') : net < 0 ? 'exp' : ''}">${money(only ? Math.abs(net) : net)}</b><small>${cvLabel(v)}</small></div>`}
      ${kind === 'pot' ? `<div class="cvf">คงเหลือสะสมของกอง <b>${money(potStats()[Number(String(c.src).split('|')[1])].bal)}</b></div>` : ''}
      <div class="pmnav"><button class="icon" data-act="cv-step" data-d="-1" aria-label="เดือนก่อน">${ICON.prev}</button><button class="pmlbl" data-act="cv-pick">${esc(cvLabel(v))} <span class="caret">▾</span></button><button class="icon" data-act="cv-step" data-d="1" aria-label="เดือนถัดไป">${ICON.next}</button></div>
      <div class="cvq"><button class="chip ${v.sel === 'range' ? 'on' : ''}" data-act="cv-range">ตามหน้าสรุป</button><button class="chip ${v.sel === 'all' ? 'on' : ''}" data-act="cv-all">ทั้งหมด</button></div>
      ${grid}${fl}${givenHtml(c)}${overlapHtml(c)}
      ${tabs}<div class="cvlist">${list}</div>
      ${it.note || only ? '' : `<div class="cvtot">${show.length} รายการ · รวม <b class="${tab === 'inc' ? 'inc' : 'exp'}">${money(tsum)}</b></div>`}
      <div class="actions"><button class="btn" data-act="card-edit" data-id="${c.id}">แก้ไขการ์ด</button></div>`;
    const ex = $('#modal');
    if (ex && ex.dataset.cv) ex.querySelector('.modal').innerHTML = html;
    else { openModal(html); const m = $('#modal'); m.dataset.cv = '1'; m.classList.add('center'); }
  }
  function cdCatsHtml() {
    const { in: ci, out: co } = state.cdCats, n = (state.cdUse.inc ? ci.length : 0) + (state.cdUse.exp ? co.length : 0), known = new Set(cats().map((c) => c.type + '|' + c.name));
    const grp = (type, key, sel, label) => {
      const names = [...catsOf(type).map((c) => c.name), ...sel.filter((x) => !known.has(type + '|' + x))];
      return `<div class="cdcg"><span class="fl">${label}${sel.length ? ` · เลือก ${sel.length}` : ' · ทั้งหมด'}</span><div class="chips">${names.map((nm) => `<button type="button" class="chip ${sel.includes(nm) ? 'on' : ''}" data-act="cd-cat" data-t="${key}" data-p="${esc(nm)}">${esc(catInfo(nm, type).emoji)} ${esc(nm)}${known.has(type + '|' + nm) ? '' : ' ⚠'}</button>`).join('')}</div></div>`;
    };
    return `<button type="button" class="cdcatb" data-act="cd-cats"><span>หมวดที่นับ: <b>${n ? 'เฉพาะ ' + n + ' หมวด' : 'ทั้งหมด'}</b></span><i class="caret">${state.cdCatOpen ? '▴' : '▾'}</i></button>${state.cdCatOpen ? `<div class="cdcats">${state.cdUse.inc ? grp('income', 'in', ci, 'หมวดรายรับ') : ''}${state.cdUse.exp ? grp('expense', 'out', co, 'หมวดรายจ่าย') : ''}<p class="hint">ไม่เลือก = นับทุกหมวด · เลือกแล้วนับเฉพาะหมวดที่เลือกของคนนั้น</p></div>` : ''}`;
  }
  function cdPeopleHtml() {
    const all = [...new Set([...knownPeople(), ...state.cdPeople])];
    return `<div class="chips">${all.map((n) => `<button type="button" class="chip ${state.cdPeople.includes(n) ? 'on' : ''}" data-act="cd-person" data-p="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
  }
  function draftCard() {
    const src = $('#cdSrc').value, who = src === 'flex';
    return { id: state.cardEdit || '__draft', name: $('#cdName').value.trim(), emoji: $('#cdEmoji').value.trim() || '⭐', color: $('#cdColor').value, src: who ? 'who' : src, kind: who ? 'who' : undefined, people: who ? state.cdPeople.slice() : undefined, catsIn: who ? state.cdCats.in.slice() : undefined, catsOut: who ? state.cdCats.out.slice() : undefined, useInc: who ? state.cdUse.inc : undefined, useExp: who ? state.cdUse.exp : undefined,
      skipOther: who && !!$('#cdSkip').checked && state.cdPeople.length > 0, scope: 'period', from: $('#cdFrom').value || '', wallet: (who || src.startsWith('inc|')) && $('#cdWallet').checked };
  }
  function cdRefresh() {
    if (!$('#cdSrc')) return;
    const who = $('#cdSrc').value === 'flex';
    $('#cdWhoWrap').hidden = !who;
    $('#cdSkipWrap').hidden = !(who && state.cdPeople.length);
    $('#cdWalletWrap').hidden = !(who || $('#cdSrc').value.startsWith('inc|'));
    if (who) { state.cdUse.inc = $('#cdUseInc').checked; state.cdUse.exp = $('#cdUseExp').checked; }
    $('#cdWho').innerHTML = cdPeopleHtml();
    $('#cdCatWrap').innerHTML = cdCatsHtml();
    const d = draftCard(), box = $('#cdPrev'), warn = $('#cdWarn');
    if (who && !d.useInc && !d.useExp) { box.innerHTML = '<div class="sidehint">ติ๊กอย่างน้อย 1 อย่าง รายรับ หรือ รายจ่าย</div>'; warn.innerHTML = ''; return; }
    box.innerHTML = cardHtml(d.name ? d : Object.assign({}, d, { name: who ? (d.people.join(', ') || 'การ์ดใหม่') : '' }), true);
    warn.innerHTML = overlapHtml(d, true);
  }
  function cdAddPerson(n) {
    n = (n || '').trim(); if (!n) return;
    if (!state.cdPeople.includes(n)) state.cdPeople.push(n);
    const nm = $('#cdName'); if (!nm.value.trim() || nm.dataset.auto === '1') { nm.value = state.cdPeople.join(', '); nm.dataset.auto = '1'; }
    cdRefresh();
  }
  function openCard(id, quick) {
    const old = id ? (state.settings.cards || []).find((c) => c.id === id) : null;
    const c = old || Object.assign({ name: '', emoji: '⭐', color: '#4f8cff', src: 'inc|all', scope: 'all' }, quick || {});
    state.cardEdit = old ? old.id : null;
    const lf = isWho(c) ? null : legacyToFlex(c), fx = isWho(c) ? c : (!old && !quick) ? { useInc: true, useExp: true } : lf ? Object.assign({}, c, lf) : null, isFx = !!fx || (!old && !quick);
    state.cdPeople = fx ? (fx.people || []).slice() : [];
    state.cdCats = { in: fx ? (fx.catsIn || []).slice() : [], out: fx ? (fx.catsOut || []).slice() : [] };
    state.cdUse = { inc: fx ? useInc(fx) : true, exp: fx ? useExp(fx) : true }; state.cdCatOpen = !!fx && (state.cdCats.in.length + state.cdCats.out.length) > 0;
    openModal(`<h3>${old ? 'แก้ไขการ์ด' : 'เพิ่มการ์ด'}</h3>
      <div class="fields">
        <label class="f">ชื่อการ์ด<input id="cdName" value="${esc(c.name)}" placeholder="เช่น เงินเดือนพี่"></label>
        <label class="f">ไอคอน<input id="cdEmoji" value="${esc(c.emoji)}" maxlength="4"></label>
      </div>
      <div class="fields one"><label class="f">ให้นับอะไร<select id="cdSrc">${cardSrcOptions(isFx ? 'flex' : c.src)}</select></label></div>
      <div id="cdWhoWrap" class="f" hidden><div class="chips tight"><button type="button" class="chip" data-act="cd-preset" data-v="person">👤 การ์ดคน (คนนี้ใช้ไปเท่าไหร่)</button><button type="button" class="chip" data-act="cd-preset" data-v="wallet">👛 การ์ดกระเป๋า (เงินก้อนนี้ถูกหักเท่าไหร่)</button></div><div class="cduse"><label class="chk"><input type="checkbox" id="cdUseInc" ${state.cdUse.inc ? 'checked' : ''}><span>นับรายรับ</span></label><label class="chk"><input type="checkbox" id="cdUseExp" ${state.cdUse.exp ? 'checked' : ''}><span>นับรายจ่าย</span></label></div><span class="fl">ของใคร (ไม่เลือก = ทุกคน · แตะได้หลายคน หรือพิมพ์ชื่อ)</span><div id="cdWho"></div>
        <input id="cdPNew" list="cdPeopleDL" placeholder="พิมพ์ชื่อ แล้วกดเลือก/Enter" autocomplete="off"><datalist id="cdPeopleDL">${knownPeople().map((n) => `<option value="${esc(n)}">`).join('')}</datalist><div id="cdCatWrap"></div></div>
      <div class="fields"><label class="f">สี<input type="color" id="cdColor" value="${esc(c.color)}"></label>
        <label class="f">เริ่มนับวันที่ (ไม่บังคับ)<input type="date" id="cdFrom" value="${esc(c.from || '')}"></label></div>
      <p class="hint">ตัวเลขบนการ์ดจะตามช่วงเวลาที่เลือกด้านบนของหน้าสรุป (วัน/สัปดาห์/เดือน/ปี)</p>
      <label class="chk" id="cdSkipWrap" hidden><input type="checkbox" id="cdSkip" ${c.skipOther ? 'checked' : ''}><span>ไม่นับรายการที่คนอื่นจ่ายให้ — ของของคนนี้ แต่หักจากกระเป๋าการ์ดอื่น (เช่น แพมเพิสของมาเบลที่จ่ายจากเงินบอล) จะไปอยู่ที่การ์ดของคนจ่าย และขึ้นเป็นบรรทัด “คนอื่นจ่ายให้” แทน</span></label>
      <label class="chk" id="cdWalletWrap" hidden><input type="checkbox" id="cdWallet" ${c.wallet ? 'checked' : ''}><span>แยกออกจากทุนร้าน (เป็นกระเป๋าแยก) — เงินของการ์ดนี้จะไม่ปนกับ “ทุนที่เหลือรวม” ${'' }การ์ดรายรับแบบเลือกหมวด/คน จะขึ้นในช่อง “จ่ายจาก” ด้วย</span></label>
      <div id="cdPrev" class="cdprev"></div><div id="cdWarn"></div>
      <p class="hint">การ์ดแบบ “ทุนที่เหลือรวม” และ “กอง” แสดงยอดสะสมเสมอ ไม่ขึ้นกับช่วงเวลา</p>
      <div class="actions">${old ? '<button class="btn danger ghost-del" data-act="card-del">ลบการ์ด</button>' : ''}<button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn primary" data-act="card-save">บันทึก</button></div>`);
    const m = $('#modal');
    m.addEventListener('input', (e) => {
      if (e.target.id === 'cdPNew') { const v = e.target.value.trim(); if (v && knownPeople().includes(v)) { cdAddPerson(v); e.target.value = ''; } return; }
      if (e.target.id === 'cdName') e.target.dataset.auto = '0';
      cdRefresh();
    });
    m.addEventListener('change', (e) => { if (e.target.id === 'cdPNew') { cdAddPerson(e.target.value); e.target.value = ''; } else cdRefresh(); });
    m.addEventListener('keydown', (e) => { if (e.target.id === 'cdPNew' && e.key === 'Enter') { e.preventDefault(); cdAddPerson(e.target.value); e.target.value = ''; } });
    cdRefresh();
  }
  function saveCard() {
    const d = draftCard();
    if (d.kind === 'who' && !d.useInc && !d.useExp) return toast('ติ๊กรายรับหรือรายจ่ายอย่างน้อย 1 อย่าง', true);
    if (!d.name) d.name = d.kind === 'who' ? d.people.join(', ') : '';
    if (!d.name) return toast('ตั้งชื่อการ์ดก่อน', true);
    const c = Object.assign({}, d, { id: state.cardEdit || 'c' + Date.now().toString(36) });
    if (!c.skipOther) delete c.skipOther;
    if (!c.kind) { delete c.kind; delete c.people; delete c.catsIn; delete c.catsOut; delete c.useInc; delete c.useExp; }
    if (c.kind === 'who') { if (!c.useInc) c.catsIn = []; if (!c.useExp) c.catsOut = []; }
    const list = (state.settings.cards || []).slice(), i = list.findIndex((x) => x.id === c.id);
    if (i >= 0) list[i] = c; else list.push(c);
    state.settings.cards = list; saveSetting('cards'); closeModal(); toast('บันทึกการ์ดแล้ว ✓'); render(true);
  }
  function openAdjust() {
    const all = capCalc(ALL_FROM, ALL_TO);
    openModal(`<h3>ปรับให้ตรงเงินจริง</h3>
      <p class="lead">นับเงินทุนที่อยู่ในมือตอนนี้ <b>ไม่รวม</b>เงินที่แยกเก็บไว้ในกอง แล้วพิมพ์ตัวเลขที่นับได้ ระบบจะปรับยอดให้ตรง (ตอนนี้แอพคำนวณได้ ${money(all.free)}${all.adj ? ` · ปรับไว้แล้ว ${money(all.adj)}` : ''})</p>
      <label class="f">เงินทุนในมือจริง (บาท)<input id="adjAmt" class="money-in" inputmode="decimal" placeholder="${all.free}"></label>
      <div class="actions">${all.adj ? '<button class="btn danger" data-act="adj-clear">ล้างการปรับ</button>' : '<button class="btn" data-act="modal-close">ยกเลิก</button>'}<button class="btn primary" data-act="adj-save">ปรับยอด</button></div>`);
  }
  function saveAdjust(clear) {
    const all = capCalc(ALL_FROM, ALL_TO);
    if (clear) {
      state.settings.cashAdj = 0; state.settings.adjLog = []; saveSetting('cashAdj'); saveSetting('adjLog');
      closeModal(); toast('ล้างการปรับแล้ว'); render(true); return;
    }
    const raw = $('#adjAmt').value.trim();
    if (raw === '') return toast('พิมพ์เงินที่นับได้ก่อน', true);
    const real = num(raw), diff = round2(real - all.free);
    if (!diff) return toast('ยอดตรงกับเงินจริงอยู่แล้ว ไม่ต้องปรับ');
    state.settings.adjLog = adjLog().concat([{ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), date: today(), calc: all.free, real, diff }]);
    saveSetting('adjLog'); closeModal(); toast('ปรับยอดแล้ว ✓'); render(true);
  }



  /* ================= การ์ดลอยกลาง (ใช้ทุกหน้า) ================= */
  function srcLabelOf(key) {
    if (key === 'hand') return 'ในมือ';
    if (/^[0-2]$/.test(String(key))) return allocCfg().names[Number(key)] || 'กอง';
    const c = (state.settings.cards || []).find((x) => 'c:' + x.id === key);
    return c ? c.emoji + ' ' + c.name : 'การ์ดที่ลบแล้ว';
  }
  function fcSpec() {
    const a = state.fcArgs || {}, k = a.k, v = a.v, d = a.d || today();
    if (k === 'day' || k === 'month') return { title: range(k, d).label, emoji: k === 'day' ? '📅' : '🗓️', base: { mode: k, anchor: d, label: k === 'day' ? 'วันที่เลือก' : 'เดือนที่เลือก' }, pred: () => true };
    if (k === 'person') return { title: personLabel(v), emoji: v === '__shop' ? '' : v === '__none' ? '❓' : '👤', editNames: v === '__none', base: { mode: state.dash.mode, anchor: state.dash.anchor, label: 'ตามหน้าสรุป' }, pred: (t) => personKey(t) === v };
    if (k === 'src') return { title: 'จ่ายจาก ' + srcLabelOf(v), emoji: '💳', base: a.d ? { mode: 'day', anchor: d, label: 'วันที่เลือก' } : { mode: state.list.mode, anchor: state.list.anchor, label: 'ตามหน้ารายการ' }, pred: (t) => t.type === 'expense' && srcInfo(t).key === v };
    if (k === 'cat') { const [ty, nm] = String(v).split('|'); return { title: nm, emoji: catInfo(nm, ty).emoji, base: a.d ? { mode: 'day', anchor: d, label: 'วันที่เลือก' } : { mode: 'month', anchor: today(), label: 'เดือนนี้' }, pred: (t) => t.type === ty && t.category === nm }; }
    if (k === 'pot') { const i = Number(v), u = state.shopUI, nmP = allocCfg().names[i]; return { title: nmP, emoji: '🪙', base: a.d ? { mode: 'month', anchor: d, label: 'เดือนที่เลือก' } : { mode: u.mode, anchor: u.anchor, label: 'ตามหน้าร้าน' }, custom: (r) => potFloat(i, r) }; }
    if (k === 'paybal') return { title: 'ยอดคงเหลือก่อนจ่าย', emoji: '💳', noNav: true, base: { mode: 'month', anchor: today(), label: '' }, custom: () => payBalFloat() };
    if (k === 'shopday') { const e = state.shopDays.find((x) => x.date === d); return { title: fmtLong(d), emoji: '🍚', base: { mode: 'day', anchor: d, label: 'วันที่เลือก' }, custom: (r) => shopDayFloat(r, e) }; }
    return null;
  }
  function fcOpen(k, v, d) {
    state.fcOn = true; state.fcArgs = { k, v, d }; state.fcTab = null;
    const sp = fcSpec(); if (!sp) return;
    state.kpiBase = sp.base; state.kpiP = { sel: 'range', a: sp.base.anchor, pick: false, py: 0 };
    const ex = $('#modal'); if (ex) { ex.dataset.cv = ''; }
    fcModal();
  }
  function fcModal() {
    const sp = fcSpec(); if (!sp) return closeModal();
    const r = kpiR(), p = state.kpiP;
    if (sp.custom) {
      const cu = sp.custom(r), hd = `<div class="cvhead"><h3 class="cvh">${esc(sp.emoji)} ${esc(sp.title)}</h3><button class="icon" data-act="modal-close" aria-label="ปิด">✕</button></div>`, h2 = `${hd}${cu.top || ''}${sp.noNav ? '' : kpiNav(r)}${cu.body}`, ex2 = $('#modal');
      if (ex2 && ex2.dataset.cv) ex2.querySelector('.modal').innerHTML = h2; else { openModal(h2); const m = $('#modal'); m.dataset.cv = '1'; m.classList.add('center'); }
      return;
    }
    const mine = (rr) => state.tx.filter((t) => t.date >= rr.from && t.date <= rr.to && sp.pred(t));
    const list = mine(r), inn = total(list, 'income'), out = total(list, 'expense');
    let cmp = '';
    if (!r.all) {
      const eff = p.sel === 'range' ? kpiBase().mode : p.sel, an = p.sel === 'range' ? kpiBase().anchor : p.a, pr = range(eff, step(eff, an, -1)), pl = mine(pr), pi = total(pl, 'income'), po = total(pl, 'expense');
      const dl = (now, prev) => { const df = round2(now - prev); if (!df) return 'เท่าเดิม'; const pc = prev ? ` (${df > 0 ? '+' : '−'}${Math.round((Math.abs(df) / prev) * 100)}%)` : ''; return `${df > 0 ? 'มากกว่า' : 'น้อยกว่า'} ${money(Math.abs(df))}${pc}`; };
      if (out || po || inn || pi) cmp = `<div class="fccmp"><small class="muted">เทียบ ${esc(pr.label)}</small>${out || po ? `<div><span class="exp">จ่าย</span> ${dl(out, po)}</div>` : ''}${inn || pi ? `<div><span class="inc">รับ</span> ${dl(inn, pi)}</div>` : ''}</div>`;
    }
    const hasI = list.some((t) => t.type === 'income'), hasE = list.some((t) => t.type === 'expense');
    const tab = state.fcTab || (hasE ? 'exp' : 'inc'), ty = tab === 'inc' ? 'income' : 'expense', sel = list.filter((t) => t.type === ty);
    const tabs = hasI && hasE ? `<div class="seg cvtabs"><button class="${tab === 'exp' ? 'on' : ''}" data-act="fc-tab" data-v="exp"><small>รายจ่าย</small><b class="exp">${money(out)}</b></button><button class="${tab === 'inc' ? 'on' : ''}" data-act="fc-tab" data-v="inc"><small>รายรับ</small><b class="inc">${money(inn)}</b></button></div>` : '';
    let body;
    if (!sel.length) body = '<div class="sidehint">ไม่มีรายการในช่วงนี้</div>';
    else if (sp.editNames) body = '<p class="hint">รายการเหล่านี้ยังไม่ได้ใส่ชื่อ · แตะ ✎ เพื่อใส่ชื่อ แล้วจะย้ายไปอยู่ในแถวของคนนั้นเอง</p>' + sel.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 80).map((t) => `<div class="ovr"><span class="ovd">${fmtShort(t.date)}</span>${txRow(t, true)}<button class="icon" data-act="tx-edit" data-id="${t.id}" aria-label="ใส่ชื่อ">${ICON.edit}</button></div>`).join('');
    else if (state.fcView === 'day') {
      const g = new Map(); sel.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).forEach((t) => { if (!g.has(t.date)) g.set(t.date, []); g.get(t.date).push(t); });
      body = [...g.entries()].slice(0, 60).map(([dt, l]) => `<div class="fcday"><div class="irow"><b>${fmtRow(dt)}</b><b class="num ${ty === 'income' ? 'inc' : 'exp'}">${money(sumBy(l, (t) => t.amount))}</b></div>${l.map((t) => txRow(t, true)).join('')}</div>`).join('');
    } else body = kpiGroups(sel, ty, 'fc');
    const vw = sel.length && !sp.editNames ? `<div class="cvq"><button class="chip ${state.fcView === 'cat' ? 'on' : ''}" data-act="fc-view" data-v="cat">แยกตามหมวด</button><button class="chip ${state.fcView === 'day' ? 'on' : ''}" data-act="fc-view" data-v="day">เรียงตามวัน</button></div>` : '';
    const html = `<div class="cvhead"><h3 class="cvh">${esc(sp.emoji)} ${esc(sp.title)}</h3><button class="icon" data-act="modal-close" aria-label="ปิด">✕</button></div>
      <div class="fc2"><div><small>จ่าย</small><b class="exp">${money(out)}</b></div><div><small>รับ</small><b class="inc">${money(inn)}</b></div><div><small>สุทธิ</small><b class="${inn - out < 0 ? 'exp' : ''}">${money(round2(inn - out))}</b></div></div>
      ${kpiNav(r)}${cmp}${tab === 'exp' && sel.length ? srcSummary(sel) : ''}${tabs}${vw}<div class="cvlist">${body}</div>
      <div class="cvtot">${sel.length} รายการ · รวม <b class="${ty === 'income' ? 'inc' : 'exp'}">${money(sumBy(sel, (t) => t.amount))}</b></div>`;
    const ex = $('#modal');
    if (ex && ex.dataset.cv) ex.querySelector('.modal').innerHTML = html;
    else { openModal(html); const m = $('#modal'); m.dataset.cv = '1'; m.classList.add('center'); }
  }
  const fmtK = (n) => { n = Number(n) || 0; return Math.abs(n) >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : String(Math.round(n)); };
  function potFloat(i, r) {
    const nm = allocCfg().names[i], ev = potEvents().filter((x) => x.p === i);
    const open = r.all ? 0 : round2(sumBy(ev.filter((x) => x.d < r.from), (x) => x.a)), inRg = ev.filter((x) => x.d >= r.from && x.d <= r.to);
    const inn = round2(sumBy(inRg.filter((x) => x.a > 0), (x) => x.a)), out = round2(-sumBy(inRg.filter((x) => x.a < 0), (x) => x.a)), bal = round2(open + inn - out);
    const rows = [];
    state.shopDays.forEach((e) => { const a = entryAmounts(e)[i] || 0; if (a && e.date >= r.from && e.date <= r.to) rows.push({ d: e.date, t: 'แบ่งจากกำไร' + shopName(), s: 'อัตโนมัติจากยอดขายวันนั้น', a }); });
    state.moves.forEach((m) => { if (m.pot === i && m.date >= r.from && m.date <= r.to) rows.push({ d: m.date, t: m.note || (m.dir === 'in' ? 'ย้ายเงินเข้ากอง' : 'ย้ายเงินออกจากกอง'), s: m.dir === 'in' ? 'โอนเข้าเอง' : 'โอนออกเอง', a: m.dir === 'in' ? m.amount : -m.amount }); });
    state.tx.forEach((t) => { if (t.type === 'expense' && t.pot === i && t.date >= r.from && t.date <= r.to) rows.push({ d: t.date, t: t.description || t.category, s: 'จ่ายตอนจด · ' + t.category + (t.person ? ' · ' + t.person : ''), a: -t.amount }); });
    rows.sort((a, b) => (a.d < b.d ? 1 : -1));
    const tab = state.fcTab === 'exp' ? 'exp' : 'inc', sel = rows.filter((x) => (tab === 'inc' ? x.a > 0 : x.a < 0));
    const top = `<div class="fc2"><div><small>ยกมา</small><b>${money(open)}</b></div><div><small>เข้า</small><b class="inc">${money(inn)}</b></div><div><small>ออก</small><b class="exp">${money(out)}</b></div></div><div class="cvnet"><small>คงเหลือ ณ สิ้นช่วง</small> <b class="${bal < 0 ? 'exp' : ''}">${money(bal)}</b></div>${bal < 0 ? '<p class="hint">ใช้เกินส่วนที่ได้ → ส่วนที่ติดลบหักจากทุนที่เหลือ</p>' : ''}`;
    const tabs = `<div class="seg cvtabs"><button class="${tab === 'inc' ? 'on' : ''}" data-act="fc-tab" data-v="inc"><small>เข้ากอง (${rows.filter((x) => x.a > 0).length})</small><b class="inc">${money(inn)}</b></button><button class="${tab === 'exp' ? 'on' : ''}" data-act="fc-tab" data-v="exp"><small>ออกจากกอง (${rows.filter((x) => x.a < 0).length})</small><b class="exp">${money(out)}</b></button></div>`;
    const body = `${tabs}<div class="cvlist">${sel.length ? sel.slice(0, 80).map((x) => `<div class="irow pitem"><span class="pdt">${fmtRow(x.d)}</span><span class="pmain"><b>${esc(x.t)}</b><small class="muted">${esc(x.s)}</small></span><b class="num ${x.a < 0 ? 'exp' : 'inc'}">${x.a > 0 ? '+' : '−'}${money(Math.abs(x.a))}</b></div>`).join('') : `<div class="sidehint">ไม่มีรายการ${tab === 'inc' ? 'เข้ากอง' : 'ออกจากกอง'}ในช่วงนี้</div>`}</div>${sel.length ? `<div class="cvtot">${sel.length} รายการ · รวม <b class="${tab === 'inc' ? 'inc' : 'exp'}">${money(round2(sumBy(sel, (x) => Math.abs(x.a))))}</b></div>` : ''}<div class="actions"><button class="btn" data-act="move-open" data-i="${i}">+ เงินเข้า/ออก</button></div>`;
    return { top, body };
  }
  function payBalFloat() {
    const c = capCalc(ALL_FROM, ALL_TO), nm = allocCfg().names;
    const top = `<div class="cvnet"><small>ทุนที่เหลือ (จ่ายจาก "เงินในมือ" จะลดตัวนี้)</small> <b class="${c.free < 0 ? 'exp' : ''}">${money(c.free)}</b></div>`;
    const body = `<div class="cvlist"><h4 class="kh">เงินในแต่ละกอง (จ่ายจากกองจะลดยอดกองนั้น)</h4>${nm.map((n, i) => `<div class="irow"><span><i class="sw" style="background:var(--pot${i})"></i> ${esc(n)}</span><b class="num ${c.bal[i] < 0 ? 'exp' : ''}">${money(c.bal[i])}</b></div>`).join('')}
      <p class="hint">กองที่ติดลบ = ใช้เกินส่วนที่ได้ ส่วนเกินจะหักจากทุนที่เหลือ</p></div>`;
    return { top, body };
  }
  function shopDayFloat(r, e) {
    const day = r.from === r.to ? r.from : null, list = state.shopDays.filter((x) => x.date >= r.from && x.date <= r.to);
    const S = sumBy(list, (x) => x.sales), C = sumBy(list, (x) => x.cost), P = sumBy(list, (x) => x.profit), parts = [0, 1, 2].map((i) => sumBy(list, (x) => entryAmounts(x)[i] || 0));
    const stock = state.tx.filter((t) => t.type === 'expense' && t.category === STOCK && t.date >= r.from && t.date <= r.to);
    const top = `<div class="fc2"><div><small>ยอดขาย</small><b>${money(S)}</b></div><div><small>ต้นทุน</small><b class="exp">${money(C)}</b></div><div><small>กำไร</small><b class="${P < 0 ? 'exp' : 'inc'}">${money(P)}</b></div></div>`;
    const body = `<div class="cvlist">${list.length ? `<div class="irow"><span>อัตรากำไร</span><b class="num">${S ? Math.round((P / S) * 1000) / 10 : 0}%</b></div>
      <h4 class="kh">แบ่งกำไรเข้ากอง</h4>${allocCfg().names.map((n, i) => `<div class="irow"><span>${esc(n)}</span><b class="num">${money(parts[i])}</b></div>`).join('')}` : '<div class="sidehint">ช่วงนี้ยังไม่ได้จดยอด' + esc(shopName()) + '</div>'}
      <h4 class="kh">${esc(STOCK)} <b class="exp">${money(sumBy(stock, (t) => t.amount))}</b></h4>${stock.length ? stock.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 60).map((t) => txRow(t, true)).join('') : '<div class="sidehint">ไม่มีรายการซื้อของเข้า' + esc(shopName()) + '</div>'}
      ${e && e.note ? `<p class="hint">หมายเหตุ: ${esc(e.note)}</p>` : ''}</div>${day ? `<div class="actions"><button class="btn" data-act="shop-edit" data-date="${day}">${e ? 'แก้ไขยอดวันนี้' : '+ จดยอดวันนี้'}</button></div>` : ''}`;
    return { top, body };
  }
  /* รายวันหน้าร้าน: หลายรูปแบบการแสดงผล */
  const SHOP_DV = [['cal', '📅 ปฏิทิน'], ['table', '📋 ตาราง (แก้/ลบได้)'], ['cards', '🗂️ การ์ดรายวัน'], ['bars', '📊 แท่งกำไร'], ['week', '🗓️ สรุปรายสัปดาห์']];
  function shopDaysCard(u, r, rD, cur) {
    const dv = u.dv || 'cal', all = state.shopDays;
    let ym = u.calYm; if (!ym) { const last = all.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0]; ym = (rD.to < today() ? rD.to : last ? last.date : today()).slice(0, 7); if (r && r.to && r.to < today()) ym = r.to.slice(0, 7); else ym = today().slice(0, 7); }
    const inMonth = all.filter((e) => e.date.slice(0, 7) === ym), scope = dv === 'cal' ? inMonth : cur;
    const S = sumBy(scope, (e) => e.sales), C = sumBy(scope, (e) => e.cost), P = sumBy(scope, (e) => e.profit);
    const head = `<div class="shsum"><div class="shbig"><small>กำไรสุทธิรวม (${scope.length} วัน · ${dv === 'cal' ? ymLabel(ym) : esc(rD.label)})</small><b class="${P < 0 ? 'exp' : 'inc'}">${money(P)}</b></div>
      <div class="shmini"><div><small>ยอดขายรวม</small><b>${money(S)}</b></div><div><small>ต้นทุนรวม</small><b>${money(C)}</b></div><div><small>อัตรากำไรเฉลี่ย</small><b>${S ? Math.round((P / S) * 1000) / 10 : 0}%</b></div></div></div>
      <label class="f shsel"><span class="fl">รูปแบบการแสดงผล</span><select data-change="shop-dv">${SHOP_DV.map(([k, n]) => `<option value="${k}" ${dv === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    let body = '';
    if (dv === 'cal') {
      const [y, m] = ym.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), dim = new Date(y, m, 0).getDate(), by = new Map(all.map((e) => [e.date, e]));
      const sel = u.selDay && u.selDay.slice(0, 7) === ym ? u.selDay : (inMonth.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0] || {}).date || '';
      let cells = '';
      for (let i = 0; i < first; i++) cells += '<div class="cal0"></div>';
      for (let dd = 1; dd <= dim; dd++) {
        const date = `${ym}-${pad(dd)}`, e = by.get(date), fut = date > today();
        cells += `<button type="button" class="calc ${e ? 'has' : ''} ${date === sel ? 'sel' : ''} ${date === today() ? 'now' : ''} ${fut ? 'fut' : ''}" data-act="shop-day" data-date="${date}"><span class="cn">${dd}${e ? '<i class="cdot"></i>' : ''}</span>${e ? `<span class="cs">${fmtK(e.sales)}</span><span class="cp ${e.profit < 0 ? 'exp' : 'inc'}">${e.profit >= 0 ? '+' : ''}${fmtK(e.profit)}</span>` : '<span class="cs">–</span>'}</button>`;
      }
      const se = by.get(sel);
      body = `<div class="pmnav"><button class="icon" data-act="shop-cal" data-d="-1" aria-label="เดือนก่อน">${ICON.prev}</button><div class="pmlbl" style="text-align:center">${ymLabel(ym)}</div><button class="icon" data-act="shop-cal" data-d="1" aria-label="เดือนถัดไป">${ICON.next}</button></div>
        <div class="calg"><div class="calh">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((x) => `<span>${x}</span>`).join('')}</div><div class="calb">${cells}</div></div>
        ${sel ? `<div class="calfoot"><div class="cfl"><span class="chip on">${fmtD(sel)}</span><small class="muted">วัน${WD[fromISO(sel).getDay()]}</small></div>${se ? `<div class="cfv"><span>ยอดขาย <b>${money(se.sales)}</b></span><span>ต้นทุน <b>${money(se.cost)}</b></span><span>กำไร <b class="${se.profit < 0 ? 'exp' : 'inc'}">${money(se.profit)}</b></span></div>` : '<div class="muted">ยังไม่ได้จดยอดวันนี้</div>'}
          <div class="chips tight"><button class="btn sm" data-act="fc-open" data-k="shopday" data-d="${sel}">ดูรายละเอียดวัน</button><button class="btn sm" data-act="shop-edit" data-date="${sel}">${se ? 'แก้ไข' : '+ จดยอด'}</button></div></div>` : ''}`;
    } else {
      body = rgBar('days', r);
      if (!cur.length) body += `<div class="empty"><div class="big">🍚</div>ยังไม่มียอดในช่วงนี้</div>`;
      else if (dv === 'table') body += `<div class="tblwrap"><table class="shoptbl"><thead><tr><th>วันที่</th><th>ยอดขาย</th><th>ต้นทุน</th><th>กำไร</th><th></th></tr></thead><tbody>${cur.map((e) => `<tr><td><a class="lnk" data-act="fc-open" data-k="shopday" data-d="${e.date}">${fmtShort(e.date)}</a></td><td>${money(e.sales)}</td><td>${money(e.cost)}</td><td class="${e.profit >= 0 ? 'inc' : 'exp'}">${money(e.profit)}</td><td class="act"><button class="icon" data-act="shop-edit" data-date="${e.date}" aria-label="แก้ไข">${ICON.edit}</button> <button class="icon del" data-act="shop-del" data-id="${e.id}" aria-label="ลบ">${ICON.del}</button></td></tr>`).join('')}</tbody></table></div>`;
      else if (dv === 'cards') body += cur.map((e) => `<div class="shcard" data-act="fc-open" data-k="shopday" data-d="${e.date}"><div class="shch"><b>${fmtRow(e.date)}</b><b class="${e.profit < 0 ? 'exp' : 'inc'}">${e.profit >= 0 ? '+' : ''}${money(e.profit)}</b></div><div class="shcm"><span>ขาย ${money(e.sales)}</span><span>ทุน ${money(e.cost)}</span><span>${e.sales ? Math.round((e.profit / e.sales) * 100) : 0}%</span></div><div class="bar"><i style="width:${e.sales ? Math.max(0, Math.min(100, (e.profit / e.sales) * 100)) : 0}%;background:var(--income)"></i></div></div>`).join('');
      else if (dv === 'bars') { const mx = Math.max(1, ...cur.map((e) => Math.abs(e.profit))); body += cur.map((e) => `<div class="drow" data-act="fc-open" data-k="shopday" data-d="${e.date}"><div class="dl">${fmtRow(e.date)}</div><div class="bar" style="grid-column:auto"><i style="width:${(Math.abs(e.profit) / mx) * 100}%;background:var(--${e.profit < 0 ? 'expense' : 'income'})"></i></div><div class="dv"><span class="${e.profit < 0 ? 'exp' : 'inc'}">${money(e.profit)}</span></div></div>`).join(''); }
      else { const wk = new Map(); cur.forEach((e) => { const dt = fromISO(e.date), st = new Date(dt); st.setDate(dt.getDate() - dt.getDay()); const k = `${st.getFullYear()}-${pad(st.getMonth() + 1)}-${pad(st.getDate())}`; const o = wk.get(k) || { n: 0, s: 0, c: 0, p: 0 }; o.n++; o.s += e.sales; o.c += e.cost; o.p += e.profit; wk.set(k, o); });
        const mx = Math.max(1, ...[...wk.values()].map((o) => Math.abs(o.p)));
        body += [...wk.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([k, o]) => `<div class="shcard"><div class="shch"><b>สัปดาห์ ${fmtRow(k)} – ${fmtRow(addDays(k, 6))}</b><b class="${o.p < 0 ? 'exp' : 'inc'}">${money(o.p)}</b></div><div class="shcm"><span>${o.n} วัน</span><span>ขาย ${money(o.s)}</span><span>ทุน ${money(o.c)}</span><span>${o.s ? Math.round((o.p / o.s) * 100) : 0}%</span></div><div class="bar"><i style="width:${(Math.abs(o.p) / mx) * 100}%;background:var(--income)"></i></div></div>`).join(''); }
    }
    return `<div class="card c-shop"><h2>รายวัน</h2>${head}${body}</div>`;
  }
  /* รายละเอียดการ์ดที่นับซ้ำ */
  function overlapHtml(c, noEdit) {
    const item = (t) => `<div class="ovr"><span class="ovd">${fmtShort(t.date)}</span>${txRow(t, true)}${noEdit ? '' : `<button class="icon" data-act="tx-edit" data-id="${t.id}" aria-label="แก้ไขรายการ">${ICON.edit}</button>`}</div>`;
    const list = (rows) => { rows = rows.slice().sort((a, b) => (a.date < b.date ? 1 : -1)); return rows.slice(0, 40).map(item).join('') + (rows.length > 40 ? `<div class="sidehint">และอีก ${rows.length - 40} รายการ</div>` : ''); };
    const ovs = cardOverlaps(c).map((o) => {
      if (o.kind === 'cross') {
        const nc = o.nameCard, pc = nc === c ? o.c : c, canFix = !noEdit && nc && nc.id && nc.id !== '__draft' && !nc.skipOther;
        return `<details class="cdwarn note"><summary>↔ ${esc(overlapText(o))} <i class="caret">▾</i></summary>
          <p class="hint">เช่น ของของ “${esc((nc.people || []).join(', ') || nc.name)}” แต่จ่ายจากกระเป๋า “${esc(pc.name)}” จึงโผล่ทั้งสองการ์ด · ไม่ใช่ข้อผิดพลาด ทุนที่เหลือและ “ใครใช้ใครได้เท่าไหร่” นับครั้งเดียว${noEdit ? '' : ' · ถ้าไม่อยากให้โชว์ในการ์ดของเจ้าของชื่อ ให้ติ๊ก “ไม่นับรายการที่คนอื่นจ่ายให้” ในการ์ดนั้น'}</p>
          ${canFix ? `<div class="chips tight"><button class="btn sm" data-act="card-skip" data-id="${nc.id}">ติ๊กที่การ์ด “${esc(nc.name)}” เลย</button></div>` : ''}
          ${list(o.items)}</details>`;
      }
      const ppl = (c.people || []).filter((x) => (o.c.people || []).includes(x));
      return `<details class="cdwarn real"><summary>⚠ ${esc(overlapText(o))} <i class="caret">▾</i></summary>
        <p class="hint">รายการเหล่านี้ตรงเงื่อนไขของทั้ง “${esc(c.name || 'การ์ดนี้')}” และ “${esc(o.c.name)}”${ppl.length ? ' (ชื่อ ' + esc(ppl.join(', ')) + ')' : ''} จึงถูกนับทั้งสองการ์ด · วิธีแก้: เปลี่ยนชื่อคนหรือหมวดในรายการ หรือปรับเงื่อนไขของการ์ดใดการ์ดหนึ่ง (ยอดทุนที่เหลือนับครั้งเดียว ไม่เพี้ยน)</p>
        ${list(o.items)}</details>`;
    }).join('');
    return ovs;
  }
  function givenHtml(c) {
    const g = givenTx(c); if (!g.length) return '';
    const by = new Map(); g.forEach((t) => { const k = srcLabelOf(t.pot); by.set(k, (by.get(k) || 0) + t.amount); });
    return `<details class="cdgive"><summary>🎁 คนอื่นจ่ายให้ ${money(round2(sumBy(g, (t) => t.amount)))} · ${g.length} รายการ (ไม่รวมในยอดการ์ดนี้) ▾</summary>
      <p class="hint">จ่ายจาก: ${esc([...by.entries()].map(([k, v]) => k + ' ' + money(v)).join(' · '))}</p>
      ${g.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 40).map((t) => `<div class="ovr"><span class="ovd">${fmtShort(t.date)}</span>${txRow(t, true)}</div>`).join('')}</details>`;
  }
  /* ================= ช่องสรุปด้านบน (แตะดู · จัดช่องได้) ================= */
  const KPI_ALL = { inc: 'รายรับ', exp: 'รายจ่าย', net: 'สุทธิ (รับ−จ่าย)', free: 'ทุนที่เหลือรวม', shop: 'กำไร' + shopName() + '', pots: 'เงินในกองรวม', stock: STOCK };
  const kpiIds = () => (Array.isArray(state.settings.kpis) ? state.settings.kpis.filter((x) => KPI_ALL[x]) : ['inc', 'exp', 'free']);
  function kpiR() {
    const p = state.kpiP;
    if (p.sel === 'all') return { from: ALL_FROM, to: ALL_TO, label: 'ทั้งหมดตั้งแต่เริ่มจด', all: true };
    return p.sel === 'range' ? range(kpiBase().mode, kpiBase().anchor) : range(p.sel, p.a);
  }
  const kpiBase = () => state.kpiBase || { mode: state.dash.mode, anchor: state.dash.anchor, label: 'ตามหน้าสรุป' };
  const kpiRefresh = () => (state.fcOn ? fcModal() : kpiModal());
  function kpiCtx(modal) { const d = state.dash, r = modal ? kpiR() : range(d.mode, d.anchor); return { d, r, all: inRange(state.tx, r.from, r.to), list: personFilter(inRange(state.tx, r.from, r.to), d.person) }; }
  function kpiVal(id, modal) {
    const { r, list } = kpiCtx(modal);
    if (id === 'inc') return { v: total(list, 'income'), cls: 'inc' };
    if (id === 'exp') return { v: total(list, 'expense'), cls: 'exp' };
    if (id === 'net') { const n = round2(total(list, 'income') - total(list, 'expense')); return { v: n, cls: n < 0 ? 'exp' : '' }; }
    if (id === 'free') return { v: capCalc(ALL_FROM, modal ? r.to : ALL_TO).free, accent: true, sub: 'ในมือ ไม่รวมกอง' };
    if (id === 'shop') return { v: round2(sumBy(state.shopDays.filter((e) => e.date >= r.from && e.date <= r.to), (e) => e.profit)), cls: 'inc' };
    if (id === 'pots') return { v: capCalc(ALL_FROM, ALL_TO).potSum, sub: 'สะสมทั้งหมด' };
    return { v: total(list.filter((t) => t.category === STOCK), 'expense'), cls: 'exp' };
  }
  function kpiTiles() {
    const ids = kpiIds(), ed = state.kpiEdit, miss = Object.keys(KPI_ALL).filter((k) => !ids.includes(k));
    const tile = (id) => {
      const x = kpiVal(id), inner = `<span>${esc(KPI_ALL[id])}</span><b class="${x.cls || ''}">${money(x.v)}</b>${x.sub ? `<small>${x.sub}</small>` : ''}`;
      return ed ? `<div class="kwrap"><div class="kpi ${x.accent ? 'accent' : ''}">${inner}</div><button class="kx" data-act="kpi-del" data-v="${id}" aria-label="เอาช่องออก">✕</button></div>`
        : `<button type="button" class="kpi kbtn ${x.accent ? 'accent' : ''}" data-act="kpi-open" data-v="${id}">${inner}</button>`;
    };
    return `<div class="kbar">${ed ? '<small class="muted">แตะ ✕ เพื่อเอาช่องออก (ข้อมูลไม่หาย)</small>' : '<span></span>'}<button class="btn sm ghost" data-act="kpi-edit">${ed ? 'เสร็จ' : '✎ จัดช่อง'}</button></div>
      <div class="kpis">${ids.map(tile).join('')}${ed && miss.length ? `<button type="button" class="kpi kadd" data-act="kpi-addtoggle">＋ เพิ่มช่อง</button>` : ''}</div>
      ${ed && state.kpiAdd ? `<div class="chips kaddc">${miss.map((k) => `<button class="chip" data-act="kpi-add" data-v="${k}">${esc(KPI_ALL[k])}</button>`).join('')}</div>` : ''}`;
  }
  function kpiGroups(list, type, pre) {
    const m = new Map();
    list.filter((t) => t.type === type).forEach((t) => {
      const g = m.get(t.category) || { amt: 0, items: new Map() }; g.amt += t.amount;
      const k = t.description || t.category, it = g.items.get(k) || { amt: 0, n: 0 }; it.amt += t.amount; it.n++; g.items.set(k, it); m.set(t.category, g);
    });
    const rows = [...m.entries()].sort((a, b) => b[1].amt - a[1].amt);
    if (!rows.length) return `<div class="sidehint">ไม่มี${type === 'income' ? 'รายรับ' : 'รายจ่าย'}ในช่วงนี้</div>`;
    return rows.map(([cn, g]) => {
      const key = pre + '|' + cn, o = state.kpiOpen.has(key), its = [...g.items.entries()].sort((a, b) => b[1].amt - a[1].amt);
      return `<div class="pcat ${o ? 'open' : ''}"><div class="irow pcat-h" data-act="kpi-cat" data-k="${esc(key)}"><span>${esc(catInfo(cn, type).emoji)} ${esc(cn)}</span><b class="num ${type === 'income' ? 'inc' : 'exp'}">${money(g.amt)}</b></div>
        ${o ? `<div class="pcat-b">${its.slice(0, 40).map(([k, it]) => `<div class="irow"><span>${esc(k)}${it.n > 1 ? ` <small class="muted">×${it.n}</small>` : ''}</span><b class="num">${money(it.amt)}</b></div>`).join('')}</div>` : ''}</div>`;
    }).join('');
  }

  /* ตัวเลือกช่วงเวลาในหน้าต่างช่องสรุป */
  function kpiNav(r) {
    const p = state.kpiP, eff = p.sel === 'range' ? kpiBase().mode : p.sel, all = p.sel === 'all';
    const chip = (v, t) => `<button class="chip ${p.sel === v ? 'on' : ''}" data-act="kpi-psel" data-v="${v}">${t}</button>`;
    const a = p.sel === 'range' ? kpiBase().anchor : p.a || today(), py = p.py || Number(a.slice(0, 4));
    let pick = '';
    if (p.pick && (eff === 'month' || eff === 'year' || eff === 'day')) {
      if (eff === 'day') pick = `<div class="mgrid"><input type="date" class="kdate" value="${a}" data-change="kpi-date"></div>`;
      else if (eff === 'month') pick = `<div class="mgrid"><div class="mgy"><button class="icon" data-act="kpi-py" data-d="-1" aria-label="ปีก่อน">${ICON.prev}</button><b>พ.ศ. ${be(py)}</b><button class="icon" data-act="kpi-py" data-d="1" aria-label="ปีถัดไป">${ICON.next}</button></div><div class="mg">${MONTHS_S.map((n, k) => `<button class="${a.slice(0, 7) === py + '-' + pad(k + 1) ? 'on' : ''}" data-act="kpi-pm" data-v="${py}-${pad(k + 1)}">${n}</button>`).join('')}</div></div>`;
      else { const y0 = py - 5; pick = `<div class="mgrid"><div class="mgy"><button class="icon" data-act="kpi-py" data-d="-12" aria-label="ก่อนหน้า">${ICON.prev}</button><b>เลือกปี</b><button class="icon" data-act="kpi-py" data-d="12" aria-label="ถัดไป">${ICON.next}</button></div><div class="mg">${Array.from({ length: 12 }, (_, k) => y0 + k).map((y) => `<button class="${Number(a.slice(0, 4)) === y ? 'on' : ''}" data-act="kpi-pyr" data-v="${y}">${be(y)}</button>`).join('')}</div></div>`; }
    }
    return `${all ? '' : `<div class="pmnav"><button class="icon" data-act="kpi-pstep" data-d="-1" aria-label="ก่อนหน้า">${ICON.prev}</button><button class="pmlbl" data-act="kpi-ppick">${esc(r.label)} ${p.sel === 'range' || eff === 'week' ? '' : '<span class="caret">▾</span>'}</button><button class="icon" data-act="kpi-pstep" data-d="1" aria-label="ถัดไป">${ICON.next}</button></div>`}
      <div class="cvq">${chip('range', esc(kpiBase().label))}${chip('day', 'วัน')}${chip('month', 'เดือน')}${chip('year', 'ปี')}${chip('all', 'ทั้งหมด')}</div>${pick}`;
  }
  /* ลำดับเหตุการณ์ที่กระทบทุนที่เหลือ (ใช้หาจุดน่าสงสัย) */
  function freeEvents() {
    const ev = [];
    state.tx.forEach((t) => { if (!isFam(t)) { const potSpend = t.type === 'expense' && t.pot != null && /^[0-2]$/.test(String(t.pot)); if (!potSpend) ev.push([t.date, t.type === 'income' ? t.amount : -t.amount]); } });
    state.shopDays.forEach((e) => { const a = entryAmounts(e); ev.push([e.date, -sumBy([0, 1, 2], (i) => a[i] || 0)]); });
    state.moves.forEach((m) => ev.push([m.date, m.dir === 'in' ? -m.amount : m.amount]));
    adjLog().forEach((e) => ev.push([e.date, e.diff]));
    return ev.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  }
  function kpiWarns(r) {
    const out = [], fam = state.tx.filter((t) => !isFam(t) && t.date >= r.from && t.date <= r.to);
    // 1 วันที่ไม่มีรายจ่ายเลย (ระหว่างวันแรกกับวันสุดท้ายที่จดในช่วง)
    const ds = fam.map((t) => t.date).sort();
    if (ds.length > 1) {
      const hasExp = new Set(state.tx.filter((t) => t.type === 'expense').map((t) => t.date)), hasAny = new Set(state.tx.map((t) => t.date)), gaps = [];
      for (let d = ds[0], n = 0; d <= ds[ds.length - 1] && n < 800; d = addDays(d, 1), n++) if (d <= today() && !hasExp.has(d)) gaps.push(d);
      if (gaps.length) out.push({ t: `วันที่ไม่ได้จดรายจ่ายเลย ${gaps.length} วัน`, d: 'อาจลืมจด · ' + gaps.slice(-12).map(fmtShort).join(', ') + (gaps.length > 12 ? ' …' : '') });
    }
    // 2 รายการซ้ำ
    const dup = new Map();
    fam.forEach((t) => { const k = [t.date, t.type, t.amount, t.category, t.description || ''].join('|'); dup.set(k, (dup.get(k) || 0) + 1); });
    const dl = [...dup.entries()].filter(([, n]) => n > 1);
    if (dl.length) out.push({ t: `รายการที่จดซ้ำกัน ${dl.length} ชุด`, d: dl.slice(0, 8).map(([k, n]) => { const [d, ty, a, c, ds2] = k.split('|'); return `${fmtShort(d)} ${ds2 || c} ${money(Number(a))} ×${n}`; }).join(' · ') });
    // 3 ทุนที่เหลือติดลบ
    let run = Number(state.settings.cashAdj) || 0, min = 0, at = '';
    freeEvents().forEach(([d, v]) => { run = round2(run + v); if (run < min) { min = run; at = d; } });
    if (min < 0) out.push({ t: `ทุนที่เหลือเคยติดลบ ต่ำสุด ${money(min)}`, d: `ณ ${fmtShort(at)} · มักเกิดจากย้ายเงินเข้ากองมากกว่าเงินในมือ หรือจดรายจ่ายเกินรายรับ` });
    return out;
  }
  function kpiFreeBody(r) {
    const nm = allocCfg().names, key = (k) => state.kpiOpen.has(k);
    const openB = r.all || r.from <= ALL_FROM ? 0 : capCalc(ALL_FROM, addDays(r.from, -1)).free;
    const c = capCalc(r.from, r.to), endB = capCalc(ALL_FROM, r.to).free;
    const fam = inRange(state.tx, r.from, r.to).filter((t) => !isFam(t));
    const hi = total(fam, 'income'), he = total(fam, 'expense');
    const line = (k, label, val, sign, kids, cls) => `<div class="irow dv ${kids ? 'tap' : ''}" ${kids ? `data-act="kpi-cat" data-k="${k}"` : ''}><span>${sign} ${label}${kids ? ` <i class="caret">${key(k) ? '▴' : '▾'}</i>` : ''}</span><b class="num ${cls || ''}">${money(val)}</b></div>${kids && key(k) ? `<div class="pcat-b">${kids}</div>` : ''}`;
    const log = adjLog().slice().sort((a, b) => (a.date < b.date ? 1 : -1)), legacy = Number(state.settings.cashAdj) || 0;
    const adjIn2 = log.filter((e) => e.date >= r.from && e.date <= r.to);
    const adjKids = adjIn2.length ? adjIn2.map((e) => `<div class="irow"><span>${fmtShort(e.date)}</span><b class="num ${e.diff < 0 ? 'exp' : 'inc'}">${money(e.diff)}</b></div>`).join('') : '';
    const totAdj = round2(legacy + sumBy(log, (e) => e.diff));
    const sec = (k, title, sub, inner) => `<div class="kcol"><button class="kch" data-act="kpi-cat" data-k="${k}"><span>${title}${sub ? ` <small class="muted">${sub}</small>` : ''}</span><i class="caret">${key(k) ? '▴' : '▾'}</i></button>${key(k) ? `<div class="kcb">${inner}</div>` : ''}</div>`;
    // ส่วนต่างกับเงินจริง
    const adjHtml = `${legacy ? `<div class="irow"><span>ปรับยอดก่อนหน้า (รวม) <small class="muted">ไม่ทราบวันที่</small></span><b class="num ${legacy < 0 ? 'exp' : 'inc'}">${money(legacy)}</b><button class="icon sm" data-act="adj-del" data-id="" aria-label="ลบ">✕</button></div>` : ''}
      ${log.map((e) => `<div class="irow adjr"><span>${fmtShort(e.date)} <small class="muted">แอพคิด ${money(e.calc)} · นับได้ ${money(e.real)}</small></span><b class="num ${e.diff < 0 ? 'exp' : 'inc'}">${e.diff > 0 ? '+' : ''}${money(e.diff)}</b><button class="icon sm" data-act="adj-del" data-id="${e.id}" aria-label="ลบ">✕</button></div>`).join('')}
      ${legacy || log.length ? `<div class="irow dv tot"><span>รวมส่วนต่างทั้งหมด</span><b class="num ${totAdj < 0 ? 'exp' : 'inc'}">${money(totAdj)}</b></div>` : '<div class="sidehint">ยังไม่เคยปรับยอด</div>'}
      <p class="hint">ติดลบ = เงินจริงน้อยกว่าที่จดไว้ (อาจลืมจดรายจ่าย) · บวก = เงินจริงมากกว่าที่จดไว้ (อาจลืมจดรายรับ หรือจดรายจ่ายเกิน)</p>`;
    // รายเดือนของปีที่เลือก
    const y = Number((r.all ? today() : r.to).slice(0, 4));
    const months = Array.from({ length: 12 }, (_, k) => { const ym = `${y}-${pad(k + 1)}`, f = ym + '-01', t = ym + '-31', cc = capCalc(f, t), o = capCalc(ALL_FROM, addDays(f, -1)).free, e2 = capCalc(ALL_FROM, t).free;
      const fm = inRange(state.tx, f, t).filter((x) => !isFam(x)); return { ym, k, o, e: e2, inn: total(fm, 'income'), out: total(fm, 'expense'), adj: cc.adj - (0), pots: cc.potSum }; }).filter((m) => m.inn || m.out || m.adj || m.pots || m.o !== m.e);
    const mHtml = months.length ? months.map((m) => `<div class="irow kmr" data-act="kpi-pmonth" data-v="${m.ym}"><span><b>${MONTHS[m.k]}</b><small class="muted">ต้น ${money(m.o)} · รับ +${money(m.inn)} · จ่าย −${money(m.out)}${m.pots ? ` · กอง ${m.pots > 0 ? '−' : '+'}${money(Math.abs(m.pots))}` : ''}${m.adj ? ` · ปรับ ${m.adj > 0 ? '+' : ''}${money(m.adj)}` : ''}</small></span><b class="num ${m.e < 0 ? 'exp' : ''}">${money(m.e)}</b></div>`).join('') : '<div class="sidehint">ปีนี้ยังไม่มีรายการ</div>';
    const w = kpiWarns(r);
    const dayB = addDays(r.from, -1), z0 = r.all || r.from <= ALL_FROM;
    const o0 = z0 ? { bal: [0, 0, 0], over: 0 } : capCalc(ALL_FROM, dayB), e0 = capCalc(ALL_FROM, r.to);
    const isPS = (t) => t.type === 'expense' && typeof t.pot === 'number' && t.pot >= 0 && t.pot <= 2;
    const psNF = sumBy(fam.filter(isPS), (t) => t.amount), handExp = round2(he - psNF);
    const potIn = round2(sumBy(c.psx, (x) => x.inn)), moveOut = round2(sumBy(state.moves.filter((m) => m.dir === 'out' && m.date >= r.from && m.date <= r.to), (m) => m.amount));
    const dOver = round2(e0.over - o0.over);
    const calc = round2(openB + hi - handExp - potIn + moveOut + c.adj - dOver), resid = round2(endB - calc);
    const potKids = nm.map((n, i) => `<div class="irow"><span>${esc(n)} <small class="muted">ยกมา ${money(o0.bal[i])} · เข้า ${money(c.psx[i].inn)} · ออก ${money(c.psx[i].out)}</small>${e0.bal[i] < 0 ? '<small class="exp">ใช้เกินส่วนที่ได้ → หักจากทุนที่เหลือ</small>' : ''}</span><b class="num ${e0.bal[i] < 0 ? 'exp' : ''}">${money(e0.bal[i])}</b></div>`).join('');
    const overKids = nm.map((n, i) => (e0.bal[i] < 0 ? `<div class="irow"><span>${esc(n)}</span><b class="num exp">${money(e0.bal[i])}</b></div>` : '')).join('');
    const srcM = new Map();
    inRange(state.tx, r.from, r.to).filter((t) => t.type === 'expense').forEach((t) => { const x = srcInfo(t), o = srcM.get(x.key) || { label: x.label, amt: 0, n: 0 }; o.amt += t.amount; o.n++; srcM.set(x.key, o); });
    const srcHtml = srcM.size ? [...srcM.values()].sort((a, b) => b.amt - a.amt).map((o) => `<div class="irow"><span>${esc(o.label)} <small class="muted">${o.n} รายการ</small></span><b class="num">${money(o.amt)}</b></div>`).join('') + '<p class="hint">รายจ่ายที่หักจากกองหรือกระเป๋า ไม่ลดทุนที่เหลือ (เงินส่วนนั้นเป็นของกอง/กระเป๋าอยู่แล้ว) · ถ้าจดที่มาผิด ให้แก้ “จ่ายจาก” ที่รายการนั้น</p>' : '<div class="sidehint">ไม่มีรายจ่ายในช่วงนี้</div>';
    return `<div class="irow dv"><span>ต้นช่วง</span><b class="num">${money(openB)}</b></div>
      ${line('f-i', 'รายรับในมือ', hi, '＋', kpiGroups(fam, 'income', 'f-i2'), 'inc')}
      ${line('f-e', 'รายจ่ายที่จ่ายจากเงินในมือ', handExp, '−', kpiGroups(fam.filter((t) => !isPS(t)), 'expense', 'f-e2'), 'exp')}
      ${line('f-p', 'เงินที่แบ่ง/ย้ายเข้ากอง', potIn, '−', potKids)}
      ${moveOut ? line('', 'เงินที่ถอนจากกองกลับเข้ามือ', moveOut, '＋') : ''}
      ${c.adj ? line('f-a', 'ปรับยอดให้ตรงเงินจริง', c.adj, c.adj < 0 ? '−' : '＋', adjKids || '', c.adj < 0 ? 'exp' : 'inc') : ''}
      ${dOver ? line('f-o', 'กองที่ใช้เกิน (หักจากทุนที่เหลือ)', Math.abs(dOver), dOver > 0 ? '−' : '＋', overKids, dOver > 0 ? 'exp' : 'inc') : ''}
      ${Math.abs(resid) > 0.5 ? line('', 'อื่นๆ (ไม่ทราบที่มา)', resid, resid < 0 ? '−' : '＋') : ''}
      <div class="irow dv tot"><span>＝ สิ้นช่วง</span><b class="num ${endB < 0 ? 'exp' : ''}">${money(endB)}</b></div>
      ${z0 ? '' : `<div class="irow dv"><span class="muted">เปลี่ยนในช่วงนี้ (ไม่รวมยอดยกมา)</span><b class="num ${endB - openB < 0 ? 'exp' : 'inc'}">${endB - openB > 0 ? '+' : ''}${money(round2(endB - openB))}</b></div>`}
      <div class="actions"><button class="btn" data-act="kpi-adjust">ปรับให้ตรงเงินจริง</button></div>
      ${sec('s-src', 'รายจ่ายแยกตามที่มาของเงิน', '', srcHtml)}
      ${sec('s-adj', 'ส่วนต่างกับเงินจริง', legacy || log.length ? money(totAdj) : '', adjHtml)}
      ${sec('s-mon', 'รายเดือนปี ' + be(y), 'แตะเดือนเพื่อดู', mHtml)}
      ${w.length ? sec('s-warn', '🔎 จุดน่าสงสัย', w.length + ' ข้อ', w.map((x) => `<div class="kwarn"><b>${esc(x.t)}</b><small class="muted">${esc(x.d)}</small></div>`).join('')) : ''}`;
  }
  function kpiModal() {
    const id = state.kpiView; if (!id) return closeModal();
    const { r, d, list } = kpiCtx(true), x = kpiVal(id, true);
    const per = d.person ? `<small class="muted">เฉพาะ ${esc(d.person)}</small>` : '';
    let body = '';
    if (id === 'inc' || id === 'exp' || id === 'stock') {
      const ty = id === 'inc' ? 'income' : 'expense';
      body = kpiGroups(id === 'stock' ? list.filter((t) => t.category === STOCK) : list, ty, id);
    } else if (id === 'net') {
      body = `<h4 class="kh">รายรับ <b class="inc">${money(total(list, 'income'))}</b></h4>${kpiGroups(list, 'income', 'n-i')}<h4 class="kh">รายจ่าย <b class="exp">${money(total(list, 'expense'))}</b></h4>${kpiGroups(list, 'expense', 'n-e')}`;
    } else if (id === 'shop') {
      const days = state.shopDays.filter((e) => e.date >= r.from && e.date <= r.to).sort((a, b) => (a.date < b.date ? 1 : -1));
      body = days.length ? days.map((e) => `<div class="irow"><span>${fmtShort(e.date)} <small class="muted">ขาย ${money(e.sales)} · ทุน ${money(e.cost)}</small></span><b class="num inc">${money(e.profit)}</b></div>`).join('') : '<div class="sidehint">ช่วงนี้ยังไม่มียอด' + shopName() + '</div>';
    } else if (id === 'pots') {
      const c = capCalc(ALL_FROM, ALL_TO), nm = allocCfg().names;
      body = nm.map((n, i) => `<div class="irow"><span>${esc(n)} <small class="muted">เข้า ${money(c.psx[i].inn)} · ออก ${money(c.psx[i].out)}</small></span><b class="num">${money(c.bal[i])}</b></div>`).join('');
    } else {
      body = kpiFreeBody(r);
    }
    const html = `<div class="cvhead"><h3 class="cvh">${esc(KPI_ALL[id])}</h3><button class="icon" data-act="modal-close" aria-label="ปิด">✕</button></div>
      <div class="cvnet">${id === 'free' ? '<small>คงเหลือ ณ สิ้นช่วง</small> ' : ''}<b class="${x.cls || ''}">${money(x.v)}</b>${id === 'pots' ? '' : per}</div>${id === 'pots' ? '' : kpiNav(r)}<div class="cvlist">${body}</div>`;
    const ex = $('#modal');
    if (ex && ex.dataset.cv) ex.querySelector('.modal').innerHTML = html;
    else { openModal(html); const m = $('#modal'); m.dataset.cv = '1'; m.classList.add('center'); }
  }

  /* ================= โซนอันตราย: สำรอง · นำเข้า · ล้างข้อมูล ================= */
  function backupObj() { return { app: 'baan-account', version: 1, at: new Date().toISOString(), tx: state.tx, shop: state.shopDays, moves: state.moves, cashAdj: Number(state.settings.cashAdj) || 0, adjLog: adjLog() }; }
  function downloadBackup(tag) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(backupObj())], { type: 'application/json' }));
    a.download = `สำรองข้อมูล${tag ? '-' + tag : ''}-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function dangerBody() {
    const z = state.dz, row = (k, l, n) => `<label class="chk"><input type="checkbox" data-change="dz-tick" data-k="${k}" ${z[k] ? 'checked' : ''}><span>${l} <small class="muted">${n}</small></span></label>`;
    return `<p class="lead">สำรองไว้ก่อนเสมอ เผื่อเปลี่ยนใจ</p>
      <div class="chips"><button class="btn sm" data-act="backup">⬇ สำรองข้อมูลเป็นไฟล์</button><label class="btn sm" for="restoreFile">⬆ นำเข้าจากไฟล์สำรอง</label><input type="file" id="restoreFile" accept=".json,application/json" hidden></div>
      <p class="hint">นำเข้า = เพิ่มต่อท้ายข้อมูลเดิม ถ้าอยากให้เหลือแต่ของในไฟล์ ให้ล้างข้อมูลก่อน</p>
      <div class="dzbox"><b>ล้างข้อมูลเพื่อเริ่มจดใหม่</b>
        ${row('tx', 'รายการรับ-จ่าย', state.tx.length + ' รายการ')}${row('shop', 'ยอด' + shopName() + 'รายวัน', state.shopDays.length + ' วัน')}${row('moves', 'การย้ายเงินเข้า/ออกกอง', state.moves.length + ' รายการ')}${row('adj', 'การปรับยอดเงินในมือ', '')}
        <p class="hint">ไม่ลบ: การ์ดของฉัน · หมวดหมู่ · ชื่อคนในบ้าน · ชื่อกอง · ธีม</p>
        <button class="btn danger" data-act="dz-start">ล้างข้อมูลที่เลือก…</button></div>`;
  }
  function dzConfirm() {
    const z = state.dz, n = (z.tx ? state.tx.length : 0) + (z.shop ? state.shopDays.length : 0) + (z.moves ? state.moves.length : 0);
    if (!z.tx && !z.shop && !z.moves && !z.adj) return toast('ติ๊กเลือกก่อนว่าจะล้างอะไร', true);
    openModal(`<h3>ล้างข้อมูลที่เลือก</h3>
      <p class="lead">จะลบ ${[z.tx && 'รายการรับ-จ่าย ' + state.tx.length, z.shop && 'ยอด' + shopName() + ' ' + state.shopDays.length, z.moves && 'การย้ายเงิน ' + state.moves.length, z.adj && 'การปรับยอด'].filter(Boolean).join(' · ')}${DB.live ? ' <b>ใน Supabase ทุกเครื่อง</b>' : ''} ลบแล้วเอากลับไม่ได้ ระบบจะดาวน์โหลดไฟล์สำรองให้ก่อนอัตโนมัติ</p>
      <label class="f">พิมพ์คำว่า <b>ลบ</b> เพื่อยืนยัน<input id="dzWord" autocomplete="off" placeholder="ลบ"></label>
      <div class="actions"><button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn danger" data-act="dz-go" id="dzGo" disabled>ลบข้อมูล</button></div>`);
  }
  async function dzGo(btn) {
    const z = state.dz; btn.disabled = true;
    try {
      downloadBackup('ก่อนล้าง');
      if (z.tx) { await DB.clearTable('tx'); state.tx = []; }
      if (z.shop) { await DB.clearTable('shop'); state.shopDays = []; }
      if (z.moves) { await DB.clearTable('moves'); state.moves = []; }
      if (z.adj) { state.settings.cashAdj = 0; state.settings.adjLog = []; await saveSetting('cashAdj'); await saveSetting('adjLog'); }
      closeModal(); toast('ล้างข้อมูลแล้ว ✓ เริ่มจดใหม่ได้เลย'); render(true);
    } catch (e) { toast('ล้างไม่สำเร็จ: ' + (e.message || e), true); btn.disabled = false; }
  }
  async function restoreFile(file) {
    try {
      const o = JSON.parse(await file.text());
      if (o.app !== 'baan-account') throw new Error('ไม่ใช่ไฟล์สำรองของแอพนี้');
      const n = (o.tx || []).length + (o.shop || []).length + (o.moves || []).length;
      if (!confirm(`นำเข้า ${n} รายการ เพิ่มต่อท้ายข้อมูลที่มีอยู่ ?\n(ถ้าอยากให้เหลือแต่ของในไฟล์ ให้ล้างข้อมูลก่อน)`)) return;
      await DB.restoreData(o);
      const dd = await DB.loadAll(); state.tx = dd.tx; state.shopDays = dd.shop; state.moves = dd.moves || [];
      if (Array.isArray(o.adjLog) && o.adjLog.length && !adjLog().length) { state.settings.adjLog = o.adjLog; saveSetting('adjLog'); }
      if (o.cashAdj && !state.settings.cashAdj) { state.settings.cashAdj = Number(o.cashAdj) || 0; saveSetting('cashAdj'); }
      toast(`นำเข้าแล้ว ${n} รายการ ✓`); render(true);
    } catch (e) { toast('นำเข้าไม่สำเร็จ: ' + (e.message || e), true); }
  }

  /* ================= หน้าสรุป ================= */
  function dashPanel(i) {
    if (i == null || i < 0) return '<div class="sidehint">แตะแท่งกราฟเพื่อดูรายละเอียด</div>';
    const d = state.dash, b = cache.dash.bks[i];
    const list = personFilter(inRange(state.tx, b.from, b.to), d.person);
    const inc = total(list, 'income'), exp = total(list, 'expense');
    const sorted = list.slice().sort((a, z) => (a.date === z.date ? 0 : a.date < z.date ? 1 : -1));
    return `<div class="sidehead">${b.full}</div>
      <div class="sidekpi"><div><small>รายรับ</small><b class="inc">${money(inc)}</b></div><div><small>รายจ่าย</small><b class="exp">${money(exp)}</b></div><div><small>คงเหลือ</small><b>${money(inc - exp)}</b></div></div>
      ${sorted.length ? sorted.slice(0, 12).map((t) => txRow(t, true)).join('') + (sorted.length > 12 ? `<div class="sidehint">และอีก ${sorted.length - 12} รายการ</div>` : '') : '<div class="sidehint">ไม่มีรายการ</div>'}`;
  }

  function localBanner() {
    if (!DB.live) return '';
    const c = DB.localCounts(), n = c.tx + c.shop + c.moves;
    return n > 0 ? `<div class="demopill" style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span>พบข้อมูลที่จดไว้ในเครื่องนี้ ${n} รายการ ที่ยังไม่ได้ขึ้น Supabase</span><span style="display:flex;gap:8px"><button class="btn sm primary" data-act="import-local">ย้ายขึ้น Supabase</button><button class="btn sm" data-act="discard-local">ไม่ย้าย</button></span></div>` : '';
  }
  async function importLocal(btn) {
    btn.disabled = true;
    try {
      const r = await DB.importLocal();
      const d = await DB.loadAll();
      state.tx = d.tx; state.shopDays = d.shop; state.moves = d.moves || [];
      toast(`ย้ายขึ้น Supabase แล้ว ${r.tx + r.shop + r.moves} รายการ ✓`); render(true);
    } catch (e) { toast('ย้ายไม่สำเร็จ: ' + (e.message || e), true); btn.disabled = false; }
  }

  /* การ์ดทุนหมุนเวียน (ใช้ในหน้าร้านข้าว) */
  function capCardHtml(st) {
    // ทุนหมุนเวียน = เงินในมือ (ไม่รวมเงินเดือน) − เงินที่แยกไว้ใน 3 กอง
    const r = range(st.mode, st.anchor), cfg = allocCfg();
    const view = state.potView === 'period' ? 'period' : 'all';
    const allc = capCalc(ALL_FROM, ALL_TO), cv = view === 'period' ? capCalc(r.from, r.to) : allc;
    const barBase = Math.max(1, cv.hand, sumBy(cv.bal.filter((x) => x > 0), (x) => x));
    const shopR = state.shopDays.filter((e) => e.date >= r.from && e.date <= r.to);
    const sSales = sumBy(shopR, (e) => e.sales), sProfit = sumBy(shopR, (e) => e.profit), gotCap = round2(sSales - sProfit);
    const isToday = st.mode === 'day' && st.anchor === today();
    const capOpen = !!state.open.capdet;
    return state.tx.length || state.shopDays.length || state.moves.length ? `<div class="card c-cap"><div class="pbar" style="margin-bottom:10px"><h2>ทุนหมุนเวียน</h2></div>
      <div class="kpis mini">
        <div class="kpi kbtn" data-act="kpi-open" data-v="shop"><span>${isToday ? 'ทุนที่ได้วันนี้' : 'ทุนที่ได้ช่วงนี้'}</span><b>${money(gotCap)}</b><small>${shopR.length ? 'ยอดขาย − กำไร' : 'ยังไม่จดยอด' + shopName() + ''}</small></div>
        <div class="kpi accent kbtn" data-act="kpi-open" data-v="free"><span>ทุนที่เหลือรวม</span><b>${money(allc.free)}</b><small>ในมือ ไม่รวมกอง</small></div>
        <div class="kpi kbtn" data-act="kpi-open" data-v="pots"><span>เงิน 3 กอง</span><b>${money(allc.potSum)}</b><small>เก็บแยกไว้</small></div>
      </div>
      ${shopR.length ? `<div class="saleline">🍚 ขาย${esc(shopName())} ${money(sSales)} = ทุน ${money(gotCap)} + กำไร ${money(sProfit)}</div>` : ''}
      <button class="linkbtn" data-act="acc" data-v="capdet">${capOpen ? 'ซ่อนวิธีคิด ▴' : 'ดูวิธีคิด / ปรับให้ตรงเงินจริง ▾'}</button>
      ${capOpen ? `<div class="capdet">
        <div class="seg" style="margin-bottom:10px"><button class="${view === 'all' ? 'on' : ''}" data-act="pot-view" data-v="all">สะสมทั้งหมด</button><button class="${view === 'period' ? 'on' : ''}" data-act="pot-view" data-v="period">${esc(r.label)}</button></div>
        <div class="potbig"><small>เงินในมือ (รายรับ − รายจ่าย ไม่รวมเงินเดือน)${cv.adj ? ' + ปรับยอด ' + money(cv.adj) : ''}</small><b class="${cv.hand + cv.adj < 0 ? 'exp' : ''}">${money(cv.hand + cv.adj)}</b></div>
        <div class="minus">หัก ที่เก็บแยกไว้ในแต่ละกอง</div>
        ${[0, 1, 2].map((i) => `<div class="lrow"><div class="nm"><i class="sw" style="background:var(--pot${i})"></i><span>${esc(cfg.names[i])}</span></div><div class="num ${cv.bal[i] < 0 ? 'exp' : ''}">${money(cv.bal[i])}</div><div class="bar"><i style="width:${Math.min(100, Math.max(0, cv.bal[i]) / barBase * 100)}%;background:var(--pot${i})"></i></div></div>`).join('')}
        <div class="freebox ${cv.free < 0 ? 'neg' : ''}"><div><b>ทุนที่เหลือ</b><small>${cv.free < 0 ? 'ติดลบ = เงินในมือน้อยกว่ายอดที่ตั้งไว้ในกอง' : 'เงินที่ใช้หมุนร้านได้'}</small></div><b class="num">${money(cv.free)}</b></div>
        <p class="hint">ยอดกอง = แบ่งจากกำไร${esc(shopName())} + โอนเข้า − โอนออก − รายจ่ายที่เลือก “จ่ายจากกอง”</p>
        <button class="btn sm" data-act="adj-open">นับเงินจริง / ปรับยอด</button>
      </div>` : ''}</div>` : '';
  }

  function viewDash(v) {
    const d = state.dash, r = range(d.mode, d.anchor);
    const base = personFilter(state.tx, d.person);
    const cur = inRange(base, r.from, r.to);
    const inc = total(cur, 'income'), exp = total(cur, 'expense');
    const bks = buckets(d.mode, d.anchor);
    const inc0 = bks.map(() => 0), exp0 = bks.map(() => 0);
    const idx = new Map(bks.map((b, i) => [b.key, i]));
    base.forEach((t) => { const i = idx.get(keyOf(d.mode, t.date)); if (i != null) (t.type === 'income' ? inc0 : exp0)[i] += t.amount; });

    let avgLabel = '', n = 0;
    const now = today();
    if (d.mode === 'year') {
      const y = fromISO(d.anchor).getFullYear(), cy = fromISO(now).getFullYear();
      n = y < cy ? 12 : y === cy ? fromISO(now).getMonth() + 1 : 0; avgLabel = 'ต่อเดือน';
    } else if (d.mode !== 'day') {
      n = r.from > now ? 0 : diffDays(r.from, r.to < now ? r.to : now) + 1; avgLabel = 'ต่อวัน';
    }

    const cl = (() => {
      const m = new Map();
      cur.filter((t) => t.type === d.catType).forEach((t) => m.set(t.category, (m.get(t.category) || 0) + t.amount));
      return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ label: name, value, color: catInfo(name, d.catType).color, emoji: catInfo(name, d.catType).emoji }));
    })();
    const ctotal = sumBy(cl, (x) => x.value);

    // ใครใช้เท่าไหร่ / ใครได้เท่าไหร่ — แยกแท็บรายจ่าย / รายรับ
    const pm = new Map();
    cur.forEach((t) => {
      const k = personKey(t);
      const o = pm.get(k) || { exp: 0, inc: 0, n: 0 };
      if (t.type === 'income') o.inc += t.amount; else o.exp += t.amount;
      o.n++; pm.set(k, o);
    });
    const rank = (k) => (k === '__shop' ? 2 : k === '__none' ? 1 : 0);
    const prs = [...pm.entries()].sort((a, b) => (rank(a[0]) - rank(b[0])) || (b[1].exp - a[1].exp) || (b[1].inc - a[1].inc));
    const pmax = Math.max(1, ...prs.map((x) => Math.max(x[1].exp, x[1].inc)));
    const personHtml = prs.map(([key, o]) => `<div class="prs"><div class="prs-h" data-act="fc-open" data-k="person" data-v="${esc(key)}">
          <div class="prs-top"><span class="prs-n">${key === '__shop' ? '' : key === '__none' ? '❓ ' : '👤 '}${esc(personLabel(key))}${key === '__none' ? ' <small class="muted">· แตะเพื่อใส่ชื่อ</small>' : ''}</span>${ICON.chev}</div>
          <div class="prs-two"><div><small>จ่าย</small><b class="exp">${money(o.exp)}</b><div class="bar"><i style="width:${(o.exp / pmax) * 100}%;background:var(--expense)"></i></div></div>
            <div><small>รับ</small><b class="inc">${money(o.inc)}</b><div class="bar"><i style="width:${(o.inc / pmax) * 100}%;background:var(--income)"></i></div></div></div></div></div>`).join('');

    const chart = chartBlock('dash', 'bars', {
      labels: bks.map((b) => b.label), minGroupW: d.mode === 'month' ? 28 : 38,
      series: [{ name: 'รายจ่าย', color: 'var(--expense)', values: exp0 }, { name: 'รายรับ', color: 'var(--income)', values: inc0 }],
      tip: (i) => [bks[i].full, 'จ่าย ' + money(exp0[i]), 'รับ ' + money(inc0[i])],
    }, null, { bks, panel: dashPanel, noRead: true });

    let daily;
    if (d.mode === 'day') {
      const list = cur.slice();
      daily = list.length ? list.map((t) => txRow(t)).join('') : '<div class="empty"><div class="big">🌿</div>วันนี้ยังไม่มีรายการ</div>';
    } else {
      const mx = Math.max(1, ...exp0);
      daily = bks.map((b, i) => {
        const e = exp0[i], c = inc0[i], isT = now >= b.from && now <= b.to;
        return `<div class="drow ${isT ? 'today' : ''}" data-act="fc-open" data-k="${d.mode === 'year' ? 'month' : 'day'}" data-d="${b.from}">
          <div class="dl">${d.mode === 'year' ? b.full.split(' ')[0] : fmtRow(b.from)}</div>
          <div class="bar" style="grid-column:auto"><i style="width:${Math.min(100, (e / mx) * 100)}%;background:var(--expense)"></i></div>
          <div class="dv"><span class="exp">${e ? '-' + money(e) : '–'}</span>${c ? `<br><span class="inc">+${money(c)}</span>` : ''}</div></div>`;
      }).join('');
    }

    // เงินเดือน (ครอบครัว) + การ์ดของฉัน
    const cards = state.settings.cards || [];
    const quick = [['ซื้อของเข้าร้าน', '🌾', 'exp|cat|' + STOCK], ['รายจ่ายทั้งหมด', '💸', 'exp|all'], ...(knownPeople()[0] ? [['รายจ่าย ' + knownPeople()[0], '👤', 'exp|person|' + knownPeople()[0]]] : [])];
    const mine = `<div class="card c-mine"><div class="pbar" style="margin-bottom:10px"><h2>การ์ดของฉัน</h2><button class="btn sm" data-act="card-add">+ เพิ่มการ์ด</button></div>
      <div class="mycards">
        ${cards.map((c) => cardHtml(c)).join('')}
      </div>
      ${!cards.length ? `<p class="hint" style="margin:10px 0 8px">เพิ่มการ์ดที่อยากเห็นเอง เช่น</p><div class="chips tight">${quick.map(([n, em, src]) => `<button class="chip" data-act="card-quick" data-n="${esc(n)}" data-e="${em}" data-src="${esc(src)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}
    </div>`;

    const personCard = `<div class="card c-person"><h2>ใครใช้ ใครได้เท่าไหร่</h2><p class="lead">แตะชื่อ แล้วเลือกดูรายจ่ายหรือรายรับ</p>
          ${personHtml || '<div class="empty"><div class="big">👤</div>ยังไม่มีข้อมูล</div>'}
        </div>`;

    v.innerHTML = `
      ${localBanner()}
      ${periodBar('dash', d, { extra: personSelect('dashPerson', d.person, 'data-change="dash-person"') })}
      ${kpiTiles()}
      ${mine}
      ${personCard}
      <div class="card c-chart"><h2>ประวัติรายรับรายจ่าย</h2><p class="lead">${d.mode === 'day' ? '7 วันล่าสุด' : d.mode === 'year' ? 'รายเดือน' : 'รายวัน'} · แตะแท่งกราฟเพื่อดูรายละเอียด</p>
        <div class="chartgrid"><div class="cg-chart">${chart}
          <div class="legend"><span><i style="background:var(--expense)"></i>รายจ่าย</span><span><i style="background:var(--income)"></i>รายรับ</span></div></div>
          <aside class="cg-side ${state.sel.dash >= 0 ? '' : 'idle'}" id="side-dash">${dashPanel(state.sel.dash)}</aside></div>
        ${n > 0 ? `<div class="avgs"><div><small>รายจ่ายเฉลี่ย${avgLabel}</small><b class="exp">${money(exp / n)}</b></div><div><small>รายรับเฉลี่ย${avgLabel}</small><b class="inc">${money(inc / n)}</b></div></div>` : ''}
      </div>
      <div class="card c-cat"><div class="pbar" style="margin-bottom:10px"><h2>แยกตามหมวด</h2>
          <div class="seg"><button class="${d.catType === 'expense' ? 'on' : ''}" data-act="dash-cattype" data-v="expense">รายจ่าย</button><button class="${d.catType === 'income' ? 'on' : ''}" data-act="dash-cattype" data-v="income">รายรับ</button></div></div>
          ${cl.length ? `<div class="donut-wrap">${C.donut({ data: cl, top: d.catType === 'expense' ? 'รายจ่าย' : 'รายรับ', bottom: money(ctotal) })}
            <div class="leg-list">${cl.map((x) => `<div class="lrow"><div class="nm"><i class="sw" style="background:${x.color}"></i><span>${esc(x.emoji)} ${esc(x.label)}</span></div><div class="num">${money(x.value)}<span class="pc">${pct(x.value, ctotal)}%</span></div><div class="bar"><i style="width:${pct(x.value, ctotal)}%;background:${x.color}"></i></div></div>`).join('')}</div></div>`
            : '<div class="empty"><div class="big">🍃</div>ยังไม่มีข้อมูลในช่วงนี้</div>'}
      </div>
      <div class="sp"></div>
      <div class="card c-list"><h2>${d.mode === 'day' ? 'รายการของวันนี้' : d.mode === 'year' ? 'สรุปรายเดือน' : 'สรุปวันต่อวัน'}</h2>${d.mode === 'day' ? '' : '<p class="lead">แตะที่แถวเพื่อดูรายละเอียด</p>'}${daily}</div>`;
  }

  /* ================= หน้าจดรายการ ================= */
  function reparse() {
    const a = state.add;
    a.rows = P.parse(a.text, { date: a.date, today: today(), person: (a.person || '').trim(), people: knownPeople(), categories: cats() });
    a.rows.forEach((r) => { r.pot = resolvePot(r); });
  }
  function resolvePot(r) {
    if (r.type !== 'expense' || !DB.hasPot) return null;
    const m = state.add.potMode;
    if (m === 'hand') return null;
    if (m === 'auto') { const p = (r.person || '').trim(), i = p ? allocCfg().names.indexOf(p) : -1; return i >= 0 ? i : null; }
    return parsePot(m);
  }
  function addStrip(date) {
    const l = state.tx.filter((t) => t.date === date), e = total(l, 'expense'), i = total(l, 'income');
    return `<button type="button" class="addstrip" data-act="fc-open" data-k="day" data-d="${date}"><span>📅 ${fmtRow(date)} · จดแล้ว ${l.length} รายการ</span><span>${e ? `<b class="exp">-${money(e)}</b>` : ''}${i ? ` <b class="inc">+${money(i)}</b>` : ''} ›</span></button>`;
  }
  function potWarn(r) {
    const pn = (x) => (x.type === 'expense' && /^[0-2]$/.test(String(x.pot)) ? Number(x.pot) : -1), pi = pn(r);
    if (pi < 0) return '';
    const bal = capCalc(ALL_FROM, ALL_TO).bal[pi], use = sumBy(state.add.rows.filter((x) => pn(x) === pi), (x) => Number(x.amount) || 0);
    return bal - use < 0 ? `<div class="cdwarn potw">⚠ ${esc(allocCfg().names[pi])} มี ${money(bal)} · จ่าย ${money(use)} จะติดลบ ${money(bal - use)} (ส่วนที่ติดลบหักจากทุนที่เหลือ)</div>` : '';
  }
  const nameWarn = (r) => (r.type === 'expense' && !(r.person || '').trim() ? '<div class="nmw potw">ℹ️ ยังไม่ได้ใส่ชื่อ — ไม่บังคับ แต่ใส่ไว้จะรู้ว่าใครใช้</div>' : '');
  function refreshWarns() {
    document.querySelectorAll('.prow').forEach((el) => {
      const r = state.add.rows[Number(el.dataset.i)]; if (!r) return;
      el.querySelectorAll('.potw').forEach((x) => x.remove());
      const h = potWarn(r) + nameWarn(r), w = el.querySelector('.paywrap');
      if (h && w) w.insertAdjacentHTML('afterend', h);
    });
  }
  function viewAdd(v) {
    const a = state.add;
    v.innerHTML = `
      <div class="card addcard c-add">
        ${addStrip(a.date)}
        <div class="addrow">
          <div class="f"><span class="fl">วันที่</span>${dateField('addDate', a.date, 'data-input="add-date"')}</div>
          <div class="f"><span class="fl">ชื่อผู้ใช้</span>${personField('addPerson', a.person, 'data-input="add-person"')}</div>
        </div>
        <datalist id="peopleDL">${knownPeople().map((p) => `<option value="${esc(p)}">`).join('')}</datalist>
        ${knownPeople().length ? `<div class="chips tight">${knownPeople().map((p) => `<button class="chip ${a.person === p ? 'on' : ''}" data-act="add-chip" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
        ${DB.hasPot ? `<div class="paysrc"><div class="qline"><span class="fl">จ่ายจาก</span><button class="qbtn ${a.payHelp ? 'on' : ''}" data-act="pay-help" aria-label="อธิบาย">?</button><button class="linkbtn" data-act="fc-open" data-k="paybal">ดูยอดคงเหลือก่อนจ่าย</button></div>
          ${a.payHelp ? '<div class="helpbox">• ใช้กับรายจ่ายทั้งชุดที่พิมพ์ (เปลี่ยนรายบรรทัดได้ที่แต่ละรายการ)<br>• <b>หักอัตโนมัติ</b>: ถ้าชื่อคนตรงกับชื่อกอง เช่น เกด จะหักจากกองนั้น ถ้าไม่ตรงจะหักจากเงินในมือ<br>• หรือเลือกกอง / กระเป๋าเดียวให้ทั้งชุดเลย</div>' : ''}
          <select data-change="add-potmode">${opt('auto', 'หักอัตโนมัติ', a.potMode === 'auto')}${opt('hand', 'เงินในมือ', a.potMode === 'hand')}${allocCfg().names.map((n, i) => opt(i, 'กอง: ' + n, String(a.potMode) === String(i))).join('')}${payCards().map((c) => opt('c:' + c.id, c.emoji + ' ' + c.name, a.potMode === 'c:' + c.id)).join('')}</select></div>` : (DB.live ? '<p class="hint">ยังเลือก “จ่ายจากกอง” ไม่ได้ ให้รันไฟล์ update-pot.sql ใน Supabase หนึ่งครั้ง</p>' : '')}
        <textarea id="addText" data-input="add-text" placeholder="พิมพ์หรือวางรายการที่นี่">${esc(a.text)}</textarea>
        <div class="qline"><button class="qbtn ${a.help ? 'on' : ''}" data-act="add-help" aria-label="วิธีพิมพ์">?</button>${a.help ? '' : '<span class="muted">วิธีพิมพ์</span>'}</div>
        ${a.help ? `<div class="helpbox">• พิมพ์หลายรายการได้ ขึ้นบรรทัดใหม่หรือเขียนต่อกันก็ได้<br>• ใส่ชื่อ: <code>เกด: ข้าว 50</code> หรือ <code>@เกด ข้าว 50</code><br>• รายรับ ใส่ <code>+</code> นำหน้า เช่น <code>+ ขายของ 300</code><br>• ระบุวัน: <code>เมื่อวาน</code> หรือ <code>27/10</code><br>• ตัวอย่าง: <code>ซื้อถ่านปิ้งย่าง 40 บาท ซื้อขนม 15 บาท</code></div>` : ''}
      </div>
      <div id="preview"></div>`;
    renderPreview();
  }
  function rowHtml(r, i) {
    const opts = catsOf(r.type).map((c) => opt(c.name, c.emoji + ' ' + c.name, c.name === r.category)).join('');
    const col = catInfo(r.category, r.type).color;
    return `<div class="prow" data-i="${i}" style="--rc:${col}">
      <div class="top2"><div class="seg"><button class="${r.type === 'expense' ? 'on' : ''}" data-act="row-type" data-i="${i}" data-v="expense">รายจ่าย</button><button class="${r.type === 'income' ? 'on' : ''}" data-act="row-type" data-i="${i}" data-v="income">รายรับ</button></div>
        ${r.date !== state.add.date ? `<span class="tagdate">📅 ${fmtD(r.date)}</span>` : '<span></span>'}
        <button class="icon del" data-act="row-del" data-i="${i}" aria-label="เอาออก">${ICON.del}</button></div>
      <input value="${esc(r.desc)}" placeholder="รายการ" data-input="row" data-i="${i}" data-f="desc">
      <input class="money-in" inputmode="decimal" value="${r.amount}" data-input="row" data-i="${i}" data-f="amount">
      <div class="two"><select data-change="row" data-i="${i}" data-f="category">${opts}</select>
        ${personField('rowP' + i, r.person, `data-input="row" data-i="${i}" data-f="person"`)}</div>
      ${r.type === 'expense' && DB.hasPot ? `<label class="paywrap"><span>จ่ายจาก</span><select data-change="row" data-i="${i}" data-f="pot">${potOpts(r.pot)}</select></label>${potWarn(r)}${nameWarn(r)}` : ''}
      <button type="button" class="linkbtn" data-act="fc-open" data-k="cat" data-v="${r.type}|${esc(r.category)}">ดูรายการล่าสุดของหมวด ${esc(r.category)}</button>
    </div>`;
  }
  function sumLine() {
    const rows = state.add.rows;
    const inc = sumBy(rows.filter((r) => r.type === 'income'), (r) => r.amount), exp = sumBy(rows.filter((r) => r.type === 'expense'), (r) => r.amount);
    return `<span>${rows.length} รายการ</span><span><span class="exp">จ่าย ${money(exp)}</span> · <span class="inc">รับ ${money(inc)}</span></span>`;
  }
  function renderPreview() {
    const box = $('#preview');
    if (!box) return;
    const rows = state.add.rows;
    if (!rows.length) { box.innerHTML = '<div class="empty slim">รายการที่แยกได้จะขึ้นตรงนี้</div>'; return; }
    box.innerHTML = `<div class="sumline" id="sumline">${sumLine()}</div>${rows.map(rowHtml).join('')}<div class="savepad"></div>
      <div class="savebar"><button class="btn primary block" data-act="add-save">บันทึกทั้งหมด (${rows.length})</button></div>`;
  }
  async function saveAdd(btn) {
    const rows = state.add.rows.filter((r) => r.amount > 0);
    if (!rows.length) return toast('ยังไม่มีรายการที่บันทึกได้', true);
    btn.disabled = true;
    try {
      const made = await DB.addTx(rows.map((r) => ({ date: r.date, type: r.type, amount: r.amount, category: r.category, description: r.desc, person: fillWho({ person: (r.person || '').trim(), type: r.type, pot: r.pot }), pot: r.type === 'expense' ? r.pot : null })));
      state.tx.push(...made);
      const ps = new Set(state.settings.people || []);
      made.forEach((t) => { if (t.person) ps.add(t.person); });
      if (ps.size !== (state.settings.people || []).length) { state.settings.people = [...ps]; saveSetting('people'); }
      state.add.text = ''; state.add.rows = [];
      toast(`บันทึกแล้ว ${made.length} รายการ ✓`);
      render();
    } catch (e) { toast('บันทึกไม่สำเร็จ: ' + (e.message || e), true); btn.disabled = false; }
  }

  /* ================= หน้ารายการ ================= */
  function listBodyHtml() {
    const l = state.list, r = range(l.mode, l.anchor);
    let cur = personFilter(inRange(state.tx, r.from, r.to), l.person);
    if (l.cat) cur = cur.filter((t) => t.category === l.cat);
    if (l.src) cur = cur.filter((t) => t.type === 'expense' && srcInfo(t).key === l.src);
    const q = l.q.trim().toLowerCase();
    if (q) cur = cur.filter((t) => (t.description + ' ' + t.category + ' ' + t.person).toLowerCase().includes(q));
    if (!cur.length) return '<div class="card c-list"><div class="empty"><div class="big">🌿</div>ไม่พบรายการในช่วงนี้</div></div>';
    const inc = total(cur, 'income'), exp = total(cur, 'expense');
    const head = `<div class="sumline"><span>${cur.length} รายการ</span><span><span class="exp">จ่าย ${money(exp)}</span> · <span class="inc">รับ ${money(inc)}</span></span></div>`;

    if (l.mode === 'day') return head + `<div class="card c-list">${srcSummary(cur, l.anchor)}${cur.map((t) => txRow(t)).join('')}</div>`;

    if (l.mode === 'year') {
      const m = new Map();
      cur.forEach((t) => { const k = t.date.slice(0, 7); const o = m.get(k) || { n: 0, inc: 0, exp: 0 }; o.n++; if (t.type === 'income') o.inc += t.amount; else o.exp += t.amount; m.set(k, o); });
      return head + `<div class="card c-list">${[...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([k, o]) => {
        const mi = Number(k.slice(5)) - 1;
        return `<div class="mrow" data-act="list-month" data-date="${k}-01"><div class="mn"><b>${MONTHS[mi]}</b><small class="muted">${o.n} รายการ</small></div><div class="mv"><span class="exp">${o.exp ? '-' + money(o.exp) : '–'}</span><span class="inc">${o.inc ? '+' + money(o.inc) : ''}</span></div>${ICON.next}</div>`;
      }).join('')}</div>`;
    }

    const auto = !!(q || l.cat || l.src);
    const groups = new Map();
    cur.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).forEach((t) => { if (!groups.has(t.date)) groups.set(t.date, []); groups.get(t.date).push(t); });
    return head + `<div class="card c-list">${[...groups.entries()].map(([date, list]) => {
      const di = total(list, 'income'), de = total(list, 'expense'), open = auto || l.open.has(date);
      return `<div class="dgrp ${open ? 'open' : ''}"><div class="dhead" data-act="fc-open" data-k="day" data-d="${date}"><div class="dn"><b>${fmtRow(date)}</b><small class="muted">${list.length} รายการ · แตะดูสรุป</small></div>
        <div class="mv"><span class="exp">${de ? '-' + money(de) : '–'}</span><span class="inc">${di ? '+' + money(di) : ''}</span></div><button class="chevbtn" data-act="list-toggle" data-date="${date}" aria-label="เปิด/ปิดรายการ">${ICON.chev}</button></div>
        ${open ? `<div class="dbody">${srcSummary(list, date)}${list.map((t) => txRow(t)).join('')}</div>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function viewList(v) {
    const l = state.list;
    const allCats = [...new Set(cats().map((c) => c.name))];
    v.innerHTML = `${periodBar('list', l, { noToday: true })}
      <div class="filters">${personSelect('listPerson', l.person, 'data-change="list-person"')}
        <select id="listCat" data-change="list-cat">${opt('', 'ทุกหมวด', !l.cat)}${allCats.map((c) => opt(c, c, l.cat === c)).join('')}</select>
 <select id="listSrc" data-change="list-src">${srcFilterOptions(l.src)}</select>
        <input id="listQ" type="search" placeholder="ค้นหา…" value="${esc(l.q)}" data-input="list-q"></div>
      <div id="listBody">${listBodyHtml()}</div>`;
  }

  /* ---------- หน้าต่าง (modal) ---------- */
  function openModal(html) {
    closeModal();
    const m = document.createElement('div');
    m.className = 'modal-back'; m.id = 'modal';
    document.documentElement.classList.add('nolock');
    m.addEventListener('touchmove', (e) => { if (!e.target.closest('.modal')) e.preventDefault(); }, { passive: false });
    m.innerHTML = `<div class="modal">${html}</div>`;
    m.addEventListener('mousedown', (e) => { if (e.target === m) closeModal(); });
    document.body.appendChild(m);
  }
  function closeModal() { const m = $('#modal'); if (m) m.remove(); document.documentElement.classList.remove('nolock'); }

  function openPicker(k) {
    const st = stOf(k), d = fromISO(st.anchor), y = d.getFullYear(), m = d.getMonth();
    const cy = new Date().getFullYear(), ys = [];
    for (let i = Math.min(cy - 8, y); i <= Math.max(cy + 1, y); i++) ys.push(i);
    const yearSel = (id) => `<select id="${id}">${ys.map((yy) => opt(yy, 'พ.ศ. ' + be(yy), yy === y)).join('')}</select>`;
    let body, hint = '';
    if (st.mode === 'day' || st.mode === 'week') {
      body = `<div class="f"><span class="fl">วันที่</span>${dateField('pkDate', st.anchor)}</div>`;
      if (st.mode === 'week') hint = '<p class="hint">เลือกวันไหนก็ได้ ระบบจะแสดงทั้งสัปดาห์ที่มีวันนั้น</p>';
    } else if (st.mode === 'month') {
      body = `<div class="fields"><label class="f">เดือน<select id="pkMonth">${MONTHS.map((n, i) => opt(i, n, i === m)).join('')}</select></label><label class="f">ปี${yearSel('pkYear')}</label></div>`;
    } else body = `<label class="f">ปี${yearSel('pkYear')}</label>`;
    openModal(`<h3>เลือก${MODE_TH[st.mode]}</h3>${body}${hint}
      <div class="actions"><button class="btn" data-act="pk-today" data-k="${k}">วันนี้</button><button class="btn primary" data-act="pk-save" data-k="${k}">ตกลง</button></div>`);
  }
  function applyPicker(k) {
    const st = stOf(k);
    let a;
    if (st.mode === 'day' || st.mode === 'week') a = ($('#pkDate') || {}).value;
    else if (st.mode === 'month') a = `${$('#pkYear').value}-${pad(Number($('#pkMonth').value) + 1)}-01`;
    else a = `${$('#pkYear').value}-01-01`;
    if (!a) return toast('เลือกวันที่ก่อน', true);
    st.anchor = a; state.sel = {}; if (k === 'list') state.list.open = new Set();
    closeModal(); render(true);
  }

  function editTx(id) {
    const t = state.tx.find((x) => x.id === id);
    if (!t) return;
    const opts = (type, sel) => catsOf(type).map((c) => opt(c.name, c.emoji + ' ' + c.name, c.name === sel)).join('');
    openModal(`<h3>แก้ไขรายการ</h3>
      <div class="fields">
        <div class="f"><span class="fl">วันที่</span>${dateField('mDate', t.date)}</div>
        <label class="f">ประเภท<select id="mType">${opt('expense', 'รายจ่าย', t.type === 'expense')}${opt('income', 'รายรับ', t.type === 'income')}</select></label>
        <label class="f">จำนวนเงิน<input id="mAmt" class="money-in" inputmode="decimal" value="${t.amount}"></label>
        <label class="f">หมวด<select id="mCat">${opts(t.type, t.category)}</select></label>
        ${DB.hasPot ? `<label class="f" id="mPotWrap" ${t.type === 'expense' ? '' : 'hidden'}>จ่ายจาก<select id="mPot">${potOpts(t.pot)}</select></label>` : ''}
      </div>
      <div class="fields one"><label class="f">รายการ<input id="mDesc" value="${esc(t.description)}"></label>
        <div class="f"><span class="fl">ชื่อ</span>${personField('mPerson', t.person)}</div></div>
      <div class="actions"><button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn primary" data-act="tx-save" data-id="${id}">บันทึก</button></div>`);
    $('#mType').addEventListener('change', () => { const ty = $('#mType').value; $('#mCat').innerHTML = opts(ty, P.FALLBACK[ty]); const w = $('#mPotWrap'); if (w) w.hidden = ty !== 'expense'; });
  }
  async function saveTxEdit(id) {
    const patch = { date: $('#mDate').value, type: $('#mType').value, amount: num($('#mAmt').value), category: $('#mCat').value, description: $('#mDesc').value.trim(), person: $('#mPerson').value.trim() };
    if (DB.hasPot) { const pv = $('#mPot') ? $('#mPot').value : ''; patch.pot = patch.type === 'expense' ? parsePot(pv) : null; if (patch.pot != null) patch.pot = String(patch.pot); patch.person = fillWho({ person: patch.person, type: patch.type, pot: patch.pot }); }
    if (!patch.date || !(patch.amount >= 0)) return toast('กรอกวันที่และจำนวนเงินให้ถูกต้อง', true);
    try {
      const updated = await DB.updateTx(id, patch);
      const i = state.tx.findIndex((x) => x.id === id);
      if (i >= 0) state.tx[i] = updated;
      closeModal(); toast('แก้ไขแล้ว ✓'); render(true);
    } catch (e) { toast('แก้ไขไม่สำเร็จ: ' + (e.message || e), true); }
  }
  async function delTx(id) {
    const t = state.tx.find((x) => x.id === id);
    if (!t || !confirm(`ลบ "${t.description || t.category}" ${money(t.amount)} ?`)) return;
    try { await DB.deleteTx(id); state.tx = state.tx.filter((x) => x.id !== id); toast('ลบแล้ว'); render(true); }
    catch (e) { toast('ลบไม่สำเร็จ: ' + (e.message || e), true); }
  }

  function openMove(pot, mv) {
    const cfg = allocCfg();
    state.moveEditId = mv ? mv.id : null;
    openModal(`<h3>${mv ? 'แก้ไขรายการเงินเข้า / ออก' : 'บันทึกเงินเข้า / ออก'}</h3>
      <div class="fields">
        <label class="f">กอง<select id="mvPot">${cfg.names.map((n, i) => opt(i, n, i === pot)).join('')}</select></label>
        <label class="f">ประเภท<select id="mvDir">${opt('out', 'โอนออก (เอาไปใช้)', !mv || mv.dir === 'out')}${opt('in', 'โอนเข้า (ใส่เพิ่ม)', mv && mv.dir === 'in')}</select></label>
        <label class="f">จำนวนเงิน<input id="mvAmt" class="money-in" inputmode="decimal" placeholder="0" value="${mv ? mv.amount : ''}"></label>
        <div class="f"><span class="fl">วันที่</span>${dateField('mvDate', mv ? mv.date : today())}</div>
      </div>
      <div class="fields one"><label class="f">หมายเหตุ<input id="mvNote" placeholder="เช่น เอาไปซื้อของเข้าร้าน" value="${mv ? esc(mv.note) : ''}"></label></div>
      <div class="actions"><button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn primary" data-act="move-save">บันทึก</button></div>`);
  }
  async function saveMove() {
    const row = { pot: Number($('#mvPot').value), dir: $('#mvDir').value, amount: num($('#mvAmt').value), date: $('#mvDate').value, note: $('#mvNote').value.trim() };
    if (!(row.amount > 0) || !row.date) return toast('กรอกจำนวนเงินและวันที่', true);
    try {
      if (state.moveEditId) {
        const u = await DB.updateMove(state.moveEditId, row);
        const i = state.moves.findIndex((m) => m.id === state.moveEditId);
        if (i >= 0) state.moves[i] = u;
      } else state.moves.push(await DB.addMove(row));
      closeModal(); state.potOpen = row.pot; state.potMonth = row.date.slice(0, 7); toast('บันทึกแล้ว ✓'); render(true);
    } catch (e) { toast('บันทึกไม่สำเร็จ: ' + (e.message || e) + (DB.live ? ' (ลองรัน schema.sql ใหม่ใน Supabase)' : ''), true); }
  }

  function openAutoEdit(date, i) {
    const e = existingShop(date);
    if (!e) return;
    const cfg = allocCfg(), cur = entryAmounts(e)[i] || 0;
    state.autoEdit = { date, i };
    openModal(`<h3>แก้ยอดที่แบ่งเข้า “${esc(cfg.names[i])}”</h3>
      <p class="lead">วันที่ ${fmtD(date)} · กำไรของวัน ${money(e.profit)} · ยอดขาย/กำไรของวันไม่เปลี่ยน แก้เฉพาะส่วนที่แบ่งเข้ากองนี้</p>
      <label class="f">จำนวนเงิน (บาท)<input id="aeAmt" class="money-in" inputmode="decimal" value="${cur}"></label>
      <div class="actions"><button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn primary" data-act="auto-save">บันทึก</button></div>`);
  }
  async function saveAutoAmount(date, i, val) {
    const e = existingShop(date);
    if (!e) return;
    const am = entryAmounts(e).slice();
    am[i] = round2(Math.max(0, val));
    const p = Math.max(0, e.profit);
    const alloc = { pcts: am.map((x) => (p > 0 ? round2((x / p) * 100) : 0)), amounts: am };
    try {
      const saved = await DB.saveShop({ date: e.date, sales: e.sales, cost: e.cost, profit: e.profit, note: e.note, alloc });
      const k = state.shopDays.findIndex((x) => x.date === date);
      if (k >= 0) state.shopDays[k] = saved;
      closeModal(); toast('แก้ไขแล้ว ✓'); render(true);
    } catch (er) { toast('แก้ไขไม่สำเร็จ: ' + (er.message || er), true); }
  }

  /* ================= หน้าร้านข้าว ================= */
  // % ตั้งต้นของวันใหม่ = % ของวันล่าสุดที่บันทึก (ถ้ายังไม่มี ใช้ค่าเดิม 50/15)
  function formPcts() {
    const last = state.shopDays.filter((e) => e.alloc && e.alloc.pcts && e.alloc.pcts.length >= 2).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return last ? [last.alloc.pcts[0], last.alloc.pcts[1]] : allocCfg().pcts;
  }
  function openNames() {
    const cfg = allocCfg();
    openModal(`<h3>แก้ชื่อกอง</h3>
      <div class="fields one">${[0, 1, 2].map((i) => `<label class="f">กองที่ ${i + 1}<input id="nmI${i}" value="${esc(cfg.names[i])}"></label>`).join('')}</div>
      <p class="hint">ชื่อใหม่ใช้กับทุกหน้า ส่วน % ตั้งต้นของวันใหม่ คือ % ของวันล่าสุดที่บันทึกไว้</p>
      <div class="actions"><button class="btn" data-act="modal-close">ยกเลิก</button><button class="btn primary" data-act="names-save">บันทึก</button></div>`);
  }
  function blankForm(date) {
    const cfg = Object.assign({}, allocCfg(), { pcts: formPcts() });
    return { date, sales: '', cost: '', profit: '', note: '', rows: [{ mode: 'pct', pct: String(cfg.pcts[0]), amt: '' }, { mode: 'pct', pct: String(cfg.pcts[1]), amt: '' }, { mode: 'rest', pct: '', amt: '' }] };
  }
  function calcSplit(f) {
    const p = Math.max(0, num(f.profit)), out = [];
    f.rows.forEach((r, i) => {
      let a, pc;
      if (r.mode === 'amt') { a = round2(num(r.amt)); pc = p > 0 ? round2((a / p) * 100) : 0; }
      else if (r.mode === 'pct') { pc = num(r.pct); a = round2((p * pc) / 100); }
      else { a = round2(Math.max(0, p - sumBy(out, (x) => x.a))); pc = p > 0 ? round2((a / p) * 100) : 0; }
      out.push({ a, pc });
    });
    return { rows: out, left: round2(p - sumBy(out, (x) => x.a)), p };
  }
  const existingShop = (date) => state.shopDays.find((e) => e.date === date);
  function loadShopDate(date) {
    const e = existingShop(date), f = blankForm(date);
    if (e) {
      f.sales = String(e.sales); f.cost = String(e.cost); f.profit = String(e.profit); f.note = e.note || '';
      const am = entryAmounts(e);
      f.rows = [{ mode: 'amt', pct: '', amt: String(am[0] || 0) }, { mode: 'amt', pct: '', amt: String(am[1] || 0) }, { mode: 'rest', pct: '', amt: '' }]; // ช่องที่ 3 = ส่วนที่เหลือเสมอ
    }
    state.shopUI.form = f;
  }
  function shopPreviewHtml() {
    const f = state.shopUI.form, sp = calcSplit(f);
    const real = num(f.sales) - num(f.profit);
    let left = '';
    if (Math.abs(sp.left) > 0.005) left = sp.left > 0 ? `<div class="warn amber">ยังไม่ได้แบ่ง ${money(sp.left)}</div>` : `<div class="warn red">แบ่งเกินกำไร ${money(-sp.left)}</div>`;
    const stockToday = sumBy(state.tx.filter((t) => t.type === 'expense' && t.category === STOCK && t.date === f.date), (t) => t.amount);
    return `${left}<div class="hint" style="margin:8px 0 12px">ต้นทุนที่แท้จริง (ยอดขาย − กำไร) = <b>${money(real)}</b>${f.profit !== '' && num(f.profit) < 0 ? ' · กำไรติดลบ จะไม่แบ่งเงิน' : ''}</div>
      ${stockToday > 0 && num(f.cost) !== stockToday ? `<button class="chip" data-act="use-stock" data-v="${stockToday}">ใช้ยอด “ซื้อของเข้าร้าน” ของวันนี้เป็นต้นทุน ${money(stockToday)}</button><div class="sp8"></div>` : ''}`;
  }
  function syncSplit() {
    const f = state.shopUI.form, sp = calcSplit(f), act = document.activeElement;
    sp.rows.forEach((x, i) => {
      const p = $('#spP' + i), a = $('#spA' + i);
      if (p && p !== act) p.value = showNum(x.pc);
      if (a && a !== act) a.value = showNum(x.a);
    });
  }
  function updateShopForm() {
    const el = $('#shopPrev');
    if (el) el.innerHTML = shopPreviewHtml();
    syncSplit();
    const b = $('#shopSaveBtn');
    if (b) b.textContent = `${existingShop(state.shopUI.form.date) ? 'อัปเดต' : 'บันทึก'}ยอดวันที่ ${fmtD(state.shopUI.form.date)}`;
  }
  function fillShopForm() {
    const f = state.shopUI.form;
    [['sDate', 'date'], ['sSales', 'sales'], ['sCost', 'cost'], ['sProfit', 'profit'], ['sNote', 'note']].forEach(([id, k]) => { const el = $('#' + id); if (el) el.value = f[k]; });
    const sdi = $('#sDate'); if (sdi) syncDateLabel(sdi);
    updateShopForm();
  }

  function potLedger(i, ym) {
    const rows = [];
    state.shopDays.forEach((e) => { const a = entryAmounts(e)[i] || 0; if (a > 0) rows.push({ date: e.date, label: 'แบ่งจากกำไร' + shopName() + '', amt: a, auto: true, pot: i, p: i }); });
    state.moves.filter((m) => m.pot === i).forEach((m) => rows.push({ date: m.date, label: m.note || (m.dir === 'in' ? 'โอนเข้า' : 'โอนออก'), amt: m.dir === 'in' ? m.amount : -m.amount, id: m.id, p: i }));
    state.tx.filter((t) => t.type === 'expense' && t.pot === i).forEach((t) => rows.push({ date: t.date, label: 'จ่าย: ' + (t.description || t.category), amt: -t.amount, txid: t.id, p: i }));
    const l = ym ? rows.filter((x) => x.date.slice(0, 7) === ym) : rows;
    return l.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }
  function ledRowHtml(x, showPot) {
    const cfg = allocCfg();
    const btns = x.txid ? `<button class="icon tiny" data-act="tx-edit" data-id="${x.txid}" aria-label="แก้ไข">${ICON.edit}</button><button class="icon del tiny" data-act="tx-del" data-id="${x.txid}" aria-label="ลบ">${ICON.del}</button>`
      : x.id ? `<button class="icon tiny" data-act="move-edit" data-id="${x.id}" aria-label="แก้ไข">${ICON.edit}</button><button class="icon del tiny" data-act="move-del" data-id="${x.id}" aria-label="ลบ">${ICON.del}</button>`
      : `<button class="icon tiny" data-act="auto-edit" data-date="${x.date}" data-i="${x.pot}" aria-label="แก้ไข">${ICON.edit}</button><button class="icon del tiny" data-act="auto-del" data-date="${x.date}" data-i="${x.pot}" aria-label="ลบ">${ICON.del}</button>`;
    return `<div class="irow lrw"><span>${fmtShort(x.date)} · ${showPot ? `<i class="sw" style="background:var(--pot${x.p})"></i>${esc(cfg.names[x.p])} · ` : ''}${esc(x.label)}</span><span class="num ${x.amt >= 0 ? 'inc' : 'exp'}">${x.amt >= 0 ? '+' : ''}${money(x.amt)}</span><span class="lbt">${btns}</span></div>`;
  }
  // เหตุการณ์เงินเข้า/ออกของ 3 กอง (ใช้คิดรายเดือน)
  function potEvents() {
    const ev = [];
    state.shopDays.forEach((e) => { const a = entryAmounts(e); [0, 1, 2].forEach((i) => { if (a[i]) ev.push({ d: e.date, p: i, a: a[i] }); }); });
    state.moves.forEach((m) => { if (m.pot >= 0 && m.pot <= 2) ev.push({ d: m.date, p: m.pot, a: m.dir === 'in' ? m.amount : -m.amount }); });
    state.tx.forEach((t) => { if (t.type === 'expense' && typeof t.pot === 'number' && t.pot >= 0 && t.pot <= 2) ev.push({ d: t.date, p: t.pot, a: -t.amount }); });
    return ev;
  }
  function potMonthStats(ev, ym) {
    const from = ym + '-01';
    const s = [0, 1, 2].map(() => ({ open: 0, inn: 0, out: 0 }));
    ev.forEach((e) => { const x = s[e.p]; if (e.d < from) x.open += e.a; else if (e.d.slice(0, 7) === ym) { if (e.a >= 0) x.inn += e.a; else x.out -= e.a; } });
    return s.map((x) => ({ open: round2(x.open), inn: round2(x.inn), out: round2(x.out), bal: round2(x.open + x.inn - x.out) }));
  }
  function potMonthList(ev) {
    const set = new Set([today().slice(0, 7)]);
    ev.forEach((e) => set.add(e.d.slice(0, 7)));
    return [...set].sort().reverse();
  }
  const ymLabel = (ym) => `${MONTHS_S[Number(ym.slice(5, 7)) - 1]} ${be(Number(ym.slice(0, 4)))}`;
  const ymStep = (ym, d) => { const dt = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + d, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; };

  function potCardHtml() {
    const cfg = allocCfg(), ev = potEvents(), now = today().slice(0, 7);
    const ym = state.potMonth || now;
    const ms = potMonthStats(ev, ym);
    const tot = (k) => round2(sumBy(ms, (x) => x[k]));
    const ledger = state.potOpen >= 0 ? potLedger(state.potOpen, ym) : [];
    const months = state.potAll ? potMonthList(ev) : [];
    const mrows = months.map((m) => {
      const st = potMonthStats(ev, m), isOpen = state.potMonthOpen === m, sum = round2(sumBy(st, (x) => x.bal));
      let body = '';
      if (isOpen) {
        const rows = [0, 1, 2].flatMap((i) => potLedger(i, m)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
        body = `<div class="pmbody">${[0, 1, 2].map((i) => `<div class="pmsum"><span><i class="sw" style="background:var(--pot${i})"></i>${esc(cfg.names[i])}</span><small>ยกมา ${money(st[i].open)} · เข้า ${money(st[i].inn)} · ออก ${money(st[i].out)}</small><b class="${st[i].bal < 0 ? 'exp' : ''}">${money(st[i].bal)}</b></div>`).join('')}
          <div class="pmled">${rows.length ? rows.map((x) => ledRowHtml(x, true)).join('') : '<div class="sidehint">เดือนนี้ไม่มีรายการ</div>'}</div></div>`;
      }
      return `<div class="pmwrap ${isOpen ? 'open' : ''}"><div class="pmrow" data-act="pm-row" data-v="${m}"><span class="pml">${ymLabel(m)}</span>${st.map((x) => `<span class="${x.bal < 0 ? 'exp' : ''}">${money(x.bal)}</span>`).join('')}<b>${money(sum)}</b>${ICON.chev}</div>${body}</div>`;
    }).join('');
    return `<div class="card c-pot"><div class="pbar" style="margin-bottom:10px"><h2>เงินแต่ละกอง<button class="icon tiny nm-edit" data-act="names-open" aria-label="แก้ชื่อกอง">${ICON.edit}</button></h2><button class="btn sm primary" data-act="move-open" data-i="-1">+ เงินเข้า / ออก</button></div>
      <div class="pmnav"><button class="icon" data-act="pm-step" data-d="-1" aria-label="เดือนก่อน">${ICON.prev}</button><button class="pmlbl" data-act="pm-pick">${esc(range('month', ym + '-01').label)} <span class="caret">▾</span></button><button class="icon" data-act="pm-step" data-d="1" aria-label="เดือนถัดไป">${ICON.next}</button>${ym !== now ? '<button class="btn sm" data-act="pm-now">เดือนนี้</button>' : ''}</div>
      ${state.potPick ? ymPick('pm-sel', ym) : ''}
      <div class="pots">${[0, 1, 2].map((i) => `<button class="pot ${state.potOpen === i ? 'on' : ''}" data-act="pot-open" data-i="${i}" style="--pc:var(--pot${i})"><span class="pn">${esc(cfg.names[i])}</span><b class="${ms[i].bal < 0 ? 'exp' : ''}">${money(ms[i].bal)}</b><small>ยกมา ${money(ms[i].open)}<br>เข้า ${money(ms[i].inn)} · ออก ${money(ms[i].out)}</small></button>`).join('')}</div>
      <div class="potsum"><div><small>เข้าเดือนนี้</small><b class="inc">${money(tot('inn'))}</b></div><div><small>ออกเดือนนี้</small><b class="exp">${money(tot('out'))}</b></div><div><small>คงเหลือสิ้นเดือน</small><b>${money(tot('bal'))}</b></div></div>
      ${state.potOpen >= 0 ? `<div class="ledger"><div class="ledhead"><b>ประวัติ: ${esc(cfg.names[state.potOpen])} · ${ymLabel(ym)}</b><button class="btn sm" data-act="move-open" data-i="${state.potOpen}">+ เข้า/ออก</button></div>
        ${ledger.length ? ledger.map((x) => ledRowHtml(x, false)).join('') : '<div class="sidehint">เดือนนี้ไม่มีรายการ</div>'}</div>` : ''}
      <button class="linkbtn" data-act="pm-all">${state.potAll ? 'ซ่อนทุกเดือน ▴' : 'ดูทุกเดือนย้อนหลัง ▾'}</button>
      ${state.potAll ? `<div class="pmtable"><div class="pmhead"><span>เดือน</span>${[0, 1, 2].map((i) => `<span><i class="sw" style="background:var(--pot${i})"></i>${esc(cfg.names[i])}</span>`).join('')}<span>รวม</span><i></i></div>
        <p class="hint" style="margin:4px 0 6px">ยอดคงเหลือสิ้นเดือน · แตะแถวเพื่อดูรายการของเดือนนั้น</p>${mrows}</div>` : ''}
    </div>`;
  }

  const RG_OPTS = [['bar', 'ตามด้านบน'], ['today', 'วันนี้'], ['7d', '7 วัน'], ['month', 'เดือนนี้'], ['prev', 'เดือนที่แล้ว'], ['all', 'ทั้งหมด'], ['custom', 'กำหนดเอง']];
  function rgResolve(o, bar) {
    const t = today();
    switch (o.k) {
      case 'today': return { from: t, to: t };
      case '7d': return { from: addDays(t, -6), to: t };
      case 'month': return range('month', t);
      case 'prev': return range('month', addMonths(t, -1));
      case 'all': return { from: '0000-01-01', to: '9999-12-31' };
      case 'custom': { const a = o.from || t, b = o.to || t; return a <= b ? { from: a, to: b } : { from: b, to: a }; }
      default: return bar;
    }
  }
  function rgLabel(o, r) {
    if (o.k === 'all') return 'ทั้งหมดตั้งแต่เริ่มจด';
    if (r.label) return r.label;
    const dt = fromISO(r.to);
    return r.from === r.to ? fmtLong(r.from) : `${fmtShort(r.from)} – ${fmtShort(r.to)} ${be(dt.getFullYear())}`;
  }
  function rgBar(sec, bar) {
    const u = state.shopUI, o = u.rg[sec], r = rgResolve(o, bar);
    const ym = (o.k === 'custom' && o.from ? o.from : today()).slice(0, 7);
    return `<div class="rgbar"><div class="rgchips">${RG_OPTS.map(([k, n]) => `<button class="chip ${o.k === k ? 'on' : ''}" data-act="rg-set" data-s="${sec}" data-v="${k}">${n}</button>`).join('')}</div>
      <div class="rglbl">${esc(rgLabel(o, r))}</div>
      ${o.k === 'custom' ? `<div class="rgcustom"><div class="fields"><label class="f">จากวันที่<input type="date" value="${esc(o.from || r.from)}" data-change="rg-date" data-s="${sec}" data-f="from"></label><label class="f">ถึงวันที่<input type="date" value="${esc(o.to || r.to)}" data-change="rg-date" data-s="${sec}" data-f="to"></label></div>
        <span class="fl">หรือเลือกทั้งเดือน</span>${ymPick('rg-my-' + sec, ym)}</div>` : ''}</div>`;
  }
  function viewShop(v) {
    const u = state.shopUI, cfg = allocCfg();
    if (!u.form) u.form = blankForm(today());
    const f = u.form, r = range(u.mode, u.anchor), sp = calcSplit(f);
    const rS = rgResolve(u.rg.split, r), rD = rgResolve(u.rg.days, r);
    const curS = state.shopDays.filter((e) => e.date >= rS.from && e.date <= rS.to);
    const cur = state.shopDays.filter((e) => e.date >= rD.from && e.date <= rD.to).sort((a, b) => (a.date < b.date ? 1 : -1));
    const parts = [0, 1, 2].map((i) => sumBy(curS, (e) => entryAmounts(e)[i] || 0));
    const bks = buckets(u.mode, u.anchor);
    const idx = new Map(bks.map((b, i) => [b.key, i]));
    const S = bks.map(() => 0), Co = bks.map(() => 0), Pr = bks.map(() => 0);
    state.shopDays.forEach((e) => { const i = idx.get(keyOf(u.mode, e.date)); if (i != null) { S[i] += e.sales; Co[i] += e.cost; Pr[i] += e.profit; } });
    const gw = u.mode === 'month' ? 34 : 44;

    const active = [
      { key: 'sales', name: 'ยอดขาย', color: 'var(--accent)', values: S },
      { key: 'cost', name: 'ต้นทุน', color: 'var(--expense)', values: Co },
      { key: 'profit', name: 'กำไร', color: 'var(--income)', values: Pr },
    ];
    const act = active.filter((s) => u.series[s.key]);
    const chart1 = chartBlock('shop1', 'bars', { labels: bks.map((b) => b.label), minGroupW: gw, series: act.length ? act : active,
      tip: (i) => [bks[i].full, 'ขาย ' + money(S[i]), 'ต้นทุน ' + money(Co[i]), 'กำไร ' + money(Pr[i])] },
    (i) => `<b>${bks[i].full}</b><br>ขาย ${money(S[i])} · ต้นทุน ${money(Co[i])} · <span class="inc">กำไร ${money(Pr[i])}</span>`);

    const rows = cur.map((e) => `<tr><td>${fmtShort(e.date)}</td><td>${money(e.sales)}</td><td>${money(e.cost)}</td><td class="${e.profit >= 0 ? 'inc' : 'exp'}">${money(e.profit)}</td>
      <td class="act"><button class="icon" data-act="shop-edit" data-date="${e.date}" aria-label="แก้ไข">${ICON.edit}</button> <button class="icon del" data-act="shop-del" data-id="${e.id}" aria-label="ลบ">${ICON.del}</button></td></tr>`).join('');

    v.innerHTML = `
      ${!u.formOpen ? `<div class="card c-shop" id="shopForm"><div class="pbar" style="margin:0"><h2>🍚 ${esc(shopFormTitle())}</h2><button class="btn sm primary" data-act="shop-form-toggle">+ จดยอด</button></div></div>` : `<div class="card c-shop" id="shopForm"><div class="pbar" style="margin-bottom:10px"><h2>🍚 ${esc(shopFormTitle())}</h2><button class="btn sm" data-act="shop-form-toggle">ปิด</button></div>
        <div class="fields">
          <div class="f"><span class="fl">วันที่</span>${dateField('sDate', f.date, 'data-input="shop-form" data-f="date"')}</div>
          <label class="f">ยอดขาย (บาท)<input id="sSales" class="money-in" inputmode="decimal" value="${esc(f.sales)}" data-input="shop-form" data-f="sales" placeholder="0"></label>
          <label class="f">ต้นทุน (บาท)<input id="sCost" class="money-in" inputmode="decimal" value="${esc(f.cost)}" data-input="shop-form" data-f="cost" placeholder="0"></label>
          <label class="f">กำไร (บาท)<input id="sProfit" class="money-in" inputmode="decimal" value="${esc(f.profit)}" data-input="shop-form" data-f="profit" placeholder="0"></label>
        </div>
        <div class="splitlbl"><b>แบ่งกำไร</b><button type="button" class="linkbtn" data-act="names-open">แก้ชื่อกอง</button></div><p class="hint" style="margin:0 0 8px">แก้ช่อง 1–2 ได้ทั้ง % และจำนวนเงิน ช่อง 3 คิดส่วนที่เหลือให้เอง</p>
        <div class="split2">${[0, 1, 2].map((i) => `<div class="srow2"><div class="sn">${esc(cfg.names[i])}</div>
          <label class="inpp"><input id="spP${i}" inputmode="decimal" value="${showNum(sp.rows[i].pc)}" data-input="split" data-i="${i}" data-f="pct" ${i === 2 ? 'readonly tabindex="-1"' : ''}><span>%</span></label>
          <label class="inpa"><input id="spA${i}" inputmode="decimal" value="${showNum(sp.rows[i].a)}" data-input="split" data-i="${i}" data-f="amt" ${i === 2 ? 'readonly tabindex="-1"' : ''}><span>฿</span></label></div>`).join('')}</div>
        <div id="shopPrev">${shopPreviewHtml()}</div>
        <div class="fields one"><label class="f">หมายเหตุ (ไม่บังคับ)<input id="sNote" value="${esc(f.note)}" data-input="shop-form" data-f="note"></label></div>
        <button class="btn primary block" id="shopSaveBtn" data-act="shop-save">${existingShop(f.date) ? 'อัปเดต' : 'บันทึก'}ยอดวันที่ ${fmtD(f.date)}</button>
      </div>`}

      ${potCardHtml()}

      ${capCardHtml(u)}

      ${periodBar('shop', u)}
      <div class="card c-pot"><h2>การแบ่งกำไรช่วงนี้<button class="icon tiny nm-edit" data-act="names-open" aria-label="แก้ชื่อกอง">${ICON.edit}</button></h2>${rgBar('split', r)}
        <div class="split">${[0, 1, 2].map((i) => `<div class="srow kbtn" data-act="fc-open" data-k="pot" data-v="${i}"><div>${esc(cfg.names[i])}</div><b>${money(parts[i])}</b></div>`).join('')}</div></div>
      <div class="card c-shop"><h2>ยอดขาย ต้นทุน กำไร</h2><p class="lead">${u.mode === 'day' ? '7 วันล่าสุด' : u.mode === 'year' ? 'รายเดือน' : 'รายวัน'}</p>
        <div class="chips" style="margin-bottom:10px">${active.map((s) => `<button class="chip ${u.series[s.key] ? 'on' : ''}" data-act="shop-ser" data-v="${s.key}">${s.name}</button>`).join('')}</div>
        ${chart1}</div>
      ${shopDaysCard(u, r, rD, cur)}`;
  }
  async function saveShop(btn) {
    const f = state.shopUI.form;
    if (!f.date) return toast('เลือกวันที่ก่อน', true);
    const sp = calcSplit(f);
    const row = { date: f.date, sales: num(f.sales), cost: num(f.cost), profit: num(f.profit), note: (f.note || '').trim() };
    if (row.sales === 0 && row.profit === 0 && row.cost === 0) return toast('กรอกยอดขายหรือกำไรก่อน', true);
    if (sp.left < -0.005 && !confirm(`แบ่งเกินกำไร ${money(-sp.left)} บันทึกต่อไหม?`)) return;
    row.alloc = { pcts: sp.rows.map((x) => x.pc), amounts: sp.rows.map((x) => x.a) };
    btn.disabled = true;
    try {
      const saved = await DB.saveShop(row);
      const i = state.shopDays.findIndex((e) => e.date === saved.date);
      if (i >= 0) state.shopDays[i] = saved; else state.shopDays.push(saved);
      toast('บันทึกยอด' + shopName() + 'แล้ว ✓');
      state.shopUI.anchor = f.date; state.shopUI.formOpen = false; state.sel.shop1 = undefined; state.sel.shop3 = undefined;
      loadShopDate(addDays(f.date, 1) > today() ? today() : addDays(f.date, 1));
      render(true);
    } catch (e) { toast('บันทึกไม่สำเร็จ: ' + (e.message || e), true); }
    btn.disabled = false;
  }

  /* ================= หน้าวิเคราะห์ ================= */
  function viewAna(v) {
    const a = state.ana, r = range(a.mode, a.anchor);
    const pa = step(a.mode, a.anchor, -1), pr = range(a.mode, pa);
    const cur = inRange(state.tx, r.from, r.to), prev = inRange(state.tx, pr.from, pr.to);
    const inc = total(cur, 'income'), exp = total(cur, 'expense'), pinc = total(prev, 'income'), pexp = total(prev, 'expense');
    const delta = (c, p) => (p > 0 ? Math.round(((c - p) / p) * 100) : null);
    const dTxt = (d, goodDown) => (d === null ? '<small class="muted">ไม่มีข้อมูลช่วงก่อน</small>' : `<small class="${(d > 0) === !goodDown ? 'inc' : 'exp'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${Math.abs(d)}% จากช่วงก่อน</small>`);
    const now = today(), endEff = r.to < now ? r.to : now;
    const nDays = r.from > now ? 0 : diffDays(r.from, endEff) + 1;

    // หมวดรายจ่าย เทียบช่วงก่อน
    const cm = new Map(), pm = new Map();
    cur.filter((t) => t.type === 'expense').forEach((t) => cm.set(t.category, (cm.get(t.category) || 0) + t.amount));
    prev.filter((t) => t.type === 'expense').forEach((t) => pm.set(t.category, (pm.get(t.category) || 0) + t.amount));
    const cl = [...cm.entries()].sort((x, y) => y[1] - x[1]).slice(0, 7);
    const cmax = Math.max(1, ...cl.map((x) => x[1]));

    // ใช้จ่ายตามวันในสัปดาห์
    const wdSum = [0, 0, 0, 0, 0, 0, 0], wdCnt = [0, 0, 0, 0, 0, 0, 0];
    for (let d = r.from; d <= endEff; d = addDays(d, 1)) wdCnt[fromISO(d).getDay()]++;
    cur.filter((t) => t.type === 'expense').forEach((t) => { wdSum[fromISO(t.date).getDay()] += t.amount; });
    const order = [1, 2, 3, 4, 5, 6, 0];
    const wdAvg = order.map((w) => (wdCnt[w] ? wdSum[w] / wdCnt[w] : 0));
    const wdTop = wdAvg.indexOf(Math.max(...wdAvg));
    const wChart = chartBlock('ana', 'bars', { labels: order.map((w) => WD_S[w]), minGroupW: 38, height: 180, series: [{ name: 'เฉลี่ย', color: 'var(--accent)', values: wdAvg }],
      tip: (i) => ['วัน' + WD[order[i]], 'เฉลี่ย ' + money(wdAvg[i])] }, (i) => `<b>วัน${WD[order[i]]}</b> ใช้เฉลี่ย ${money(wdAvg[i])} (รวม ${money(wdSum[order[i]])})`);

    const top5 = cur.filter((t) => t.type === 'expense').sort((x, y) => y.amount - x.amount).slice(0, 5);

    // คน
    const pe = new Map();
    cur.filter((t) => t.type === 'expense').forEach((t) => { const k = t.person || '(ไม่ระบุชื่อ)'; pe.set(k, (pe.get(k) || 0) + t.amount); });
    const pl = [...pe.entries()].sort((x, y) => y[1] - x[1]);

    // ร้านข้าว
    const sh = state.shopDays.filter((e) => e.date >= r.from && e.date <= r.to), psh = state.shopDays.filter((e) => e.date >= pr.from && e.date <= pr.to);
    const sProfit = sumBy(sh, (e) => e.profit), sSales = sumBy(sh, (e) => e.sales), pProfit = sumBy(psh, (e) => e.profit);
    const best = sh.slice().sort((x, y) => y.profit - x.profit)[0];

    // ข้อสังเกตอัตโนมัติ
    const tips = [];
    const dExp = delta(exp, pexp);
    if (dExp !== null && Math.abs(dExp) >= 5) tips.push(`${a.mode === 'year' ? 'ปี' : 'เดือน'}นี้รายจ่าย${dExp > 0 ? 'เพิ่มขึ้น' : 'ลดลง'} ${Math.abs(dExp)}% เมื่อเทียบกับช่วงก่อน`);
    if (cl[0] && exp > 0) tips.push(`หมวดที่ใช้มากที่สุดคือ ${cl[0][0]} (${pct(cl[0][1], exp)}% ของรายจ่าย)`);
    cl.forEach(([name, val]) => { const p = pm.get(name) || 0; if (p > 0 && val > p * 1.3 && val - p >= 100) tips.push(`${name} เพิ่มขึ้น ${Math.round(((val - p) / p) * 100)}% (${money(p)} → ${money(val)})`); });
    if (Math.max(...wdAvg) > 0) tips.push(`ใช้จ่ายสูงสุดวัน${WD[order[wdTop]]} (เฉลี่ย ${money(wdAvg[wdTop])})`);
    if (inc > 0 && exp > inc) tips.push(`รายจ่ายมากกว่ารายรับ ${money(exp - inc)}`);
    if (sh.length) tips.push(`${esc(shopName())}มีกำไรเฉลี่ย ${money(sProfit / sh.length)} ต่อวันที่จด${sSales > 0 ? ` (${pct(sProfit, sSales)}% ของยอดขาย)` : ''}`);
    if (!tips.length) tips.push('ข้อมูลยังน้อย จดรายการต่อไปเรื่อยๆ แล้วระบบจะช่วยวิเคราะห์ให้');

    v.innerHTML = `
      ${periodBar('ana', a, { modes: ['month', 'year'], noToday: false })}
      <div class="kpis">
        <div class="kpi k-inc"><span>รายรับ</span><b class="inc">${money(inc)}</b>${dTxt(delta(inc, pinc), false)}</div>
        <div class="kpi k-exp"><span>รายจ่าย</span><b class="exp">${money(exp)}</b>${dTxt(dExp, true)}</div>
        <div class="kpi accent"><span>คงเหลือในมือ</span><b>${money(inc - exp)}</b><small>${nDays > 0 ? 'จ่ายเฉลี่ย ' + money(exp / nDays) + '/วัน' : ''}</small></div>
      </div>
      <div class="card c-ana"><h2>ข้อสังเกต</h2><div class="tips">${tips.map((t) => `<div class="tip">💡 ${esc(t)}</div>`).join('')}</div></div>
      <div class="card c-exp"><h2>หมวดรายจ่าย เทียบช่วงก่อน</h2>
        ${cl.length ? cl.map(([name, val]) => {
          const p = pm.get(name) || 0, dd = delta(val, p), open = state.anaOpen.has(name);
          const items = open ? cur.filter((t) => t.type === 'expense' && t.category === name).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.amount - x.amount)) : [];
          return `<div class="anacat ${open ? 'open' : ''}"><div class="lrow tap" data-act="ana-cat" data-v="${esc(name)}"><div class="nm"><i class="sw" style="background:${catInfo(name, 'expense').color}"></i><span>${esc(catInfo(name, 'expense').emoji)} ${esc(name)}</span></div><div class="num">${money(val)} ${dd === null ? '' : `<span class="pc ${dd > 0 ? 'exp' : 'inc'}">${dd > 0 ? '▲' : '▼'}${Math.abs(dd)}%</span>`}${ICON.chev}</div><div class="bar"><i style="width:${(val / cmax) * 100}%;background:${catInfo(name, 'expense').color}"></i></div></div>
          ${open ? `<div class="anaitems">${items.slice(0, 40).map((t) => `<div class="irow"><span>${fmtShort(t.date)} · ${esc(t.description || name)}${t.person ? ` <small class="muted">${esc(t.person)}</small>` : ''}</span><b class="num">${money(t.amount)}</b></div>`).join('')}${items.length > 40 ? `<div class="sidehint">และอีก ${items.length - 40} รายการ</div>` : ''}<div class="irow tot"><span>รวม ${items.length} รายการ</span><b class="num">${money(val)}</b></div></div>` : ''}</div>`;
        }).join('') : '<div class="empty slim">ยังไม่มีรายจ่ายในช่วงนี้</div>'}
      </div>
      <div class="card c-chart"><h2>ใช้จ่ายแต่ละวันในสัปดาห์</h2><p class="lead">ค่าเฉลี่ยต่อวัน · แตะแท่งเพื่อดูค่า</p>${wChart}</div>
      <div class="grid2">
        <div class="card c-exp"><h2>รายจ่ายก้อนใหญ่ 5 อันดับ</h2>${top5.length ? top5.map((t) => txRow(t, true)).join('') : '<div class="empty slim">ยังไม่มีข้อมูล</div>'}</div>
        <div class="card c-person"><h2>สัดส่วนตามคน</h2>${pl.length ? pl.map(([k, val]) => `<div class="lrow"><div class="nm"><span>👤 ${esc(k)}</span></div><div class="num">${money(val)}<span class="pc">${pct(val, exp)}%</span></div><div class="bar"><i style="width:${pct(val, exp)}%;background:var(--accent)"></i></div></div>`).join('') : '<div class="empty slim">ยังไม่มีข้อมูล</div>'}</div>
      </div>
      <div class="sp"></div>
      <div class="card c-shop"><h2>${esc(shopName())}</h2>${sh.length ? `<div class="kpis four" style="margin-bottom:0">
        <div class="kpi"><span>กำไรรวม</span><b>${money(sProfit)}</b>${dTxt(delta(sProfit, pProfit), false)}</div>
        <div class="kpi"><span>กำไรเฉลี่ย/วัน</span><b>${money(sProfit / sh.length)}</b><small>${sh.length} วันที่จด</small></div>
        <div class="kpi"><span>กำไรต่อยอดขาย</span><b>${sSales > 0 ? pct(sProfit, sSales) + '%' : '–'}</b></div>
        <div class="kpi"><span>วันที่กำไรดีที่สุด</span><b>${best ? money(best.profit) : '–'}</b><small>${best ? fmtShort(best.date) : ''}</small></div></div>` : '<div class="empty slim">ยังไม่มียอด' + shopName() + 'ในช่วงนี้</div>'}</div>`;
  }

  /* ================= หน้าตั้งค่า ================= */
  function acc(id, icon, title, sum, body, cls) {
    const open = !!state.open[id];
    return `<div class="acc ${cls || ''} ${open ? 'open' : ''}"><button class="acc-h" data-act="acc" data-v="${id}"><span class="acc-t">${icon} ${title}</span><span class="acc-s">${sum}</span>${ICON.chev}</button>${open ? `<div class="acc-b">${body}</div>` : ''}</div>`;
  }
  function catBlock(type) {
    const list = cats().map((c, i) => ({ c, i })).filter((x) => x.c.type === type);
    return list.map(({ c, i }) => {
      const open = state.catOpen === c.name, fb = c.name === P.FALLBACK[c.type];
      return `<div class="crow ${open ? 'open' : ''}"><div class="crow-h" data-act="cat-open" data-v="${esc(c.name)}"><span class="ico sm" style="background:${c.color}26">${esc(c.emoji)}</span><span class="cn">${esc(c.name)}</span><small class="muted">${(c.keywords || []).length} คำ</small>${ICON.chev}</div>
        ${open ? `<div class="crow-b"><button class="btn sm" data-act="fc-open" data-k="cat" data-v="${type}|${esc(c.name)}" style="margin-bottom:10px">📊 ดูรายการในหมวดนี้</button><div class="fields three"><label class="f">ชื่อหมวด<input value="${esc(c.name)}" data-change="cat-edit" data-i="${i}" data-f="name" ${fb ? 'disabled' : ''}></label><label class="f">ไอคอน<input value="${esc(c.emoji)}" maxlength="4" data-change="cat-edit" data-i="${i}" data-f="emoji"></label><label class="f">สี<input type="color" value="${esc(c.color)}" data-change="cat-edit" data-i="${i}" data-f="color"></label></div><label class="f">คำสำคัญ (คั่นด้วย ,)<input value="${esc((c.keywords || []).join(', '))}" data-change="cat-kw" data-i="${i}"></label>${fb ? '' : `<button class="btn sm danger" data-act="cat-del" data-i="${i}">ลบหมวดนี้</button>`}</div>` : ''}</div>`;
    }).join('') + `<details class="addcat"><summary class="btn sm">+ เพิ่มหมวด${type === 'income' ? 'รายรับ' : 'รายจ่าย'}</summary>
      <div class="fields three" style="margin-top:12px"><label class="f">ชื่อหมวด<input id="ncName-${type}"></label><label class="f">ไอคอน<input id="ncEmoji-${type}" value="📌"></label><label class="f">สี<input type="color" id="ncColor-${type}" value="${type === 'income' ? '#3fae8a' : '#e0708a'}"></label></div>
      <div class="fields one"><label class="f">คำสำคัญ (คั่นด้วย ,)<input id="ncKw-${type}" placeholder="เช่น ค่าน้ำมัน, เติมน้ำมัน"></label></div>
      <button class="btn primary" data-act="cat-add" data-v="${type}">เพิ่มหมวด</button></details>`;
  }
  function viewSettings(v) {
    const cur = T.get(state.settings.theme);
    const grp = state.themeGroup;
    const themeBody = `<div class="chips">${T.groups.map((g) => `<button class="chip ${g.id === grp ? 'on' : ''}" data-act="theme-group" data-v="${g.id}">${esc(g.name)}</button>`).join('')}</div>
      <div class="theme-grid">${T.byGroup(grp).map((t) => `<button class="tbtn ${t.id === cur.id ? 'on' : ''}" data-act="theme-pick" data-v="${t.id}">
        <div class="tprev" style="background:${t.vars.bg}"><i style="height:60%;background:${t.vars.accent}"></i><i style="height:38%;background:${t.vars.surface};border:1px solid ${t.vars.border}"></i><b style="background:${t.vars.income}"></b></div><span>${esc(t.name)}</span></button>`).join('')}</div>`;
    const peopleBody = `<div class="chips" style="margin-bottom:12px">${(state.settings.people || []).map((p, i) => `<span class="chip"><span data-act="fc-open" data-k="person" data-v="${esc(p)}">${esc(p)} 📊</span> <span class="x" data-act="person-del" data-i="${i}" role="button" aria-label="ลบ">✕</span></span>`).join('') || '<span class="muted">ยังไม่มีชื่อ</span>'}</div>
      <div class="filters"><input id="newPerson" placeholder="เพิ่มชื่อ เช่น เกด"><button class="btn primary" style="flex:0 0 auto" data-act="person-add">เพิ่ม</button></div>`;
    const dataBody = `<p class="lead">${DB.live ? 'ข้อมูลเก็บที่ Supabase ทุกเครื่องในบ้านเห็นชุดเดียวกัน' : 'ตอนนี้เป็น <b>โหมดทดลอง</b> ข้อมูลอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น ใส่ค่า Supabase ใน <code>js/config.js</code> เพื่อใช้ร่วมกันทั้งบ้าน'}</p>
      <div class="chips"><button class="btn sm" data-act="export" data-v="tx">รายรับรายจ่าย (CSV)</button><button class="btn sm" data-act="export" data-v="shop">ยอด${esc(shopName())} (CSV)</button></div>
      <p class="hint">รายการ ${state.tx.length} · ยอด${esc(shopName())} ${state.shopDays.length} วัน · เงินเข้า/ออก ${state.moves.length} รายการ</p>`;
    const nmIn = (id, k, ph, lbl) => `<label class="f">${lbl}<input id="${id}" maxlength="40" value="${esc(state.settings[k] || '')}" data-change="name-set" data-k="${k}" placeholder="${esc(ph)}"></label>`;
    const namesBody = `<p class="lead">เปลี่ยนแล้วทุกจุดในแอพเปลี่ยนตาม ทุกเครื่องในบ้านเห็นเหมือนกัน เว้นว่าง = กลับไปใช้ชื่อเดิม</p>
      ${nmIn('nmApp', 'appName', 'บัญชีบ้านเรา', 'ชื่อแอพ')}${nmIn('nmShop', 'shopName', 'ร้านข้าว', 'ชื่อร้าน / เมนูร้านค้า (เช่น ร้านน้ำ)')}${nmIn('nmForm', 'shopForm', 'จดยอด' + shopName(), 'หัวการ์ดจดยอด (เว้นว่าง = จดยอด + ชื่อร้าน)')}
      <p class="hint">ข้อมูลที่จดไว้แล้วและชื่อหมวด เช่น "ซื้อของเข้าร้าน" ไม่ถูกเปลี่ยน แก้ชื่อหมวดได้ที่ตั้งค่า → หมวดรายจ่าย</p>`;
    const ec = catsOf('expense').length, ic = catsOf('income').length;
    v.innerHTML = `<div class="accs">
      ${acc('names', '🏷️', 'ชื่อในแอพ', esc(appName()) + ' · ' + esc(shopName()), namesBody, 'ca-1')}
      ${acc('greet', '👋', 'ข้อความต้อนรับ', 'แสดงใต้ชื่อแอพ', `<label class="f">ข้อความ (เว้นว่างได้ ถ้าไม่ต้องการ)<input id="greetIn" maxlength="60" value="${esc(state.settings.greeting == null ? 'ขอให้เป็นวันที่ดีนะ' : state.settings.greeting)}" data-change="greeting" placeholder="เช่น ขอให้เป็นวันที่ดี"></label><p class="hint">ตัวอย่างที่จะแสดง: ${greeting()}</p>`)}
      ${acc('theme', '🎨', 'ธีม', esc(cur.name), themeBody, 'ca-0')}
      ${acc('people', '👨‍👩‍👧', 'คนในครอบครัว', `${(state.settings.people || []).length} คน`, peopleBody, 'ca-2')}
      ${acc('catExp', '🔻', 'หมวดรายจ่าย', `${ec} หมวด`, `<p class="lead">แตะหมวดเพื่อแก้คำสำคัญ ระบบใช้คำเหล่านี้แยกหมวดตอนพิมพ์หลายรายการ</p>` + catBlock('expense'), 'exp-acc')}
      ${acc('catInc', '🔺', 'หมวดรายรับ', `${ic} หมวด`, `<p class="lead">แตะหมวดเพื่อแก้คำสำคัญ</p>` + catBlock('income'), 'inc-acc')}
      ${acc('data', '💾', 'ข้อมูล', DB.live ? 'Supabase' : 'โหมดทดลอง', dataBody, 'ca-3')}
      ${acc('danger', '⚠️', 'โซนอันตราย', 'สำรอง · ล้างข้อมูล', dangerBody(), 'ca-danger')}
      <div class="foot"><button class="btn sm danger ghost" data-act="cat-reset">คืนค่าหมวดหมู่เริ่มต้น</button></div></div>`;
  }
  function exportCsv(kind) {
    const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    let head, rows;
    if (kind === 'tx') {
      head = ['วันที่', 'ประเภท', 'จำนวนเงิน', 'หมวด', 'รายการ', 'ชื่อ'];
      rows = state.tx.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((t) => [t.date, t.type === 'income' ? 'รายรับ' : 'รายจ่าย', t.amount, t.category, t.description, t.person]);
    } else {
      const cfg = allocCfg();
      head = ['วันที่', 'ยอดขาย', 'ต้นทุน', 'กำไร', ...cfg.names, 'หมายเหตุ'];
      rows = state.shopDays.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) => [e.date, e.sales, e.cost, e.profit, ...entryAmounts(e), e.note]);
    }
    const csv = '﻿' + [head, ...rows].map((r) => r.map(q).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = (kind === 'tx' ? 'รายรับรายจ่าย-' : '' + shopName() + '-') + today() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- วาดหน้า ---------- */
  function greeting() {
    const g = state.settings.greeting;
    const msg = g == null ? 'ขอให้เป็นวันที่ดีนะ' : g;
    return `สวัสดีวัน${WD[new Date().getDay()]}${msg ? ' · ' + esc(msg) : ''}`;
  }
  function applyNames() {
    const h = document.querySelector('header.top h1'); if (h) h.textContent = appName();
    document.title = appName();
    const m = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (m) m.setAttribute('content', appName());
  }
  function renderTabs() {
    applyNames();
    $('#tabs').innerHTML = TABS.map(([id, label0, svg]) => { const label = id === 'shop' ? shopName() : label0; return `<button class="${state.tab === id ? 'on' : ''}" data-act="tab" data-v="${id}"><svg viewBox="0 0 24 24">${svg}</svg><span>${esc(label)}</span></button>`; }).join('');
    $('#status').innerHTML = greeting();
    $('#demo').innerHTML = DB.live ? '' : '<div class="demopill">⚠️ ยังไม่ได้เชื่อมต่อ Supabase · ข้อมูลอยู่ในเครื่องนี้เท่านั้น ไม่ขึ้นเครื่องอื่น</div>';
  }
  function syncHeader() {
    const h = document.querySelector('header.top');
    if (h) document.documentElement.style.setProperty('--hh', h.offsetHeight + 'px');
  }
  function fitPills(root) {
    (root || document).querySelectorAll('.mcp em').forEach((e) => {
      e.style.fontSize = ''; let fs = 15; e.style.fontSize = fs + 'px';
      while (e.scrollWidth > e.clientWidth + 1 && fs > 9) { fs -= 0.5; e.style.fontSize = fs + 'px'; }
    });
  }
  function render(keepScroll) {
    const y = window.scrollY;
    renderTabs();
    const v = $('#view');
    ({ dash: viewDash, add: viewAdd, list: viewList, shop: viewShop, ana: viewAna, settings: viewSettings }[state.tab] || viewDash)(v);
    document.querySelectorAll('[data-chart]').forEach((box) => { box.scrollLeft = box.scrollWidth; });
    fitPills(); syncHeader();
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }
  function route() {
    const t = (location.hash || '').replace('#/', '');
    state.tab = TABS.some((x) => x[0] === t) ? t : 'dash';
    render();
  }
  function go(tab) {
    if (!TABS.some((x) => x[0] === tab)) tab = 'dash';
    if (location.hash === '#/' + tab) { state.tab = tab; render(); } else location.hash = '#/' + tab;
  }

  /* ---------- เหตุการณ์ ---------- */
  document.addEventListener('click', (e) => {
    const hit = e.target.closest('.c-hit');
    if (hit) {
      const box = hit.closest('[data-chart]'), name = box.dataset.chart, i = Number(hit.dataset.idx);
      state.sel[name] = state.sel[name] === i ? -1 : i;
      const sc = box.scrollLeft;
      box.innerHTML = drawChart(name); box.scrollLeft = sc;
      const rd = $('#read-' + name); if (rd) rd.innerHTML = readText(name);
      if (cache[name].panel) { const sd = $('#side-' + name); if (sd) { sd.innerHTML = cache[name].panel(state.sel[name]); sd.classList.toggle('idle', !(state.sel[name] >= 0)); } }
      return;
    }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, v = el.dataset.v, k = el.dataset.k, i = el.dataset.i != null ? Number(el.dataset.i) : null;
    switch (act) {
      case 'tab': go(v); break;
      case 'p-mode': { const st = stOf(k); st.mode = v; state.sel = {}; state.anaOpen = new Set(); render(true); break; }
      case 'p-prev': case 'p-next': { const st = stOf(k); st.anchor = step(st.mode, st.anchor, act === 'p-next' ? 1 : -1); state.sel = {}; if (k === 'list') state.list.open = new Set(); render(true); break; }
      case 'p-pick': openPicker(k); break;
      case 'pk-save': applyPicker(k); break;
      case 'pk-today': stOf(k).anchor = today(); state.sel = {}; closeModal(); render(true); break;
      case 'p-today': { const st = stOf(k); st.anchor = today(); if (k !== 'ana') st.mode = 'day'; state.sel = {}; state.anaOpen = new Set(); render(true); break; }
      case 'drill': state.dash.mode = el.dataset.m; state.dash.anchor = el.dataset.date; state.sel = {}; render(); break;
      case 'dash-cattype': state.dash.catType = v; render(true); break;
      case 'person-tab': state.personTab[el.dataset.p] = v; render(true); break;
      case 'person-cat': { const k = el.dataset.k; if (state.personCatOpen.has(k)) state.personCatOpen.delete(k); else state.personCatOpen.add(k); render(true); break; }
      case 'person-toggle': if (state.personOpen.has(v)) state.personOpen.delete(v); else state.personOpen.add(v); render(true); break;
      case 'add-chip': state.add.person = state.add.person === v ? '' : v; reparse(); render(true); break;
      case 'add-help': state.add.help = !state.add.help; render(true); break;
      case 'pay-help': state.add.payHelp = !state.add.payHelp; render(true); break;
      case 'row-type': { const r = state.add.rows[i]; if (r.type !== v) { r.type = v; const c = P.classify(r.desc, cats(), v); r.category = c ? c.name : P.FALLBACK[v]; } r.pot = resolvePot(r); renderPreview(); break; }
      case 'row-del': state.add.rows.splice(i, 1); renderPreview(); break;
      case 'add-save': saveAdd(el); break;
      case 'list-toggle': { const d = el.dataset.date; if (state.list.open.has(d)) state.list.open.delete(d); else state.list.open.add(d); $('#listBody').innerHTML = listBodyHtml(); break; }
      case 'list-month': state.list.mode = 'month'; state.list.anchor = el.dataset.date; state.list.open = new Set(); render(); break;
      case 'tx-edit': editTx(el.dataset.id); break;
      case 'tx-del': delTx(el.dataset.id); break;
      case 'tx-save': saveTxEdit(el.dataset.id); break;
      case 'modal-close': closeModal(); break;
      case 'use-stock': state.shopUI.form.cost = String(num(v)); fillShopForm(); break;
      case 'shop-save': saveShop(el); break;
      case 'shop-ser': state.shopUI.series[v] = !state.shopUI.series[v]; if (!Object.values(state.shopUI.series).some(Boolean)) state.shopUI.series[v] = true; render(true); break;
      case 'shop-edit': state.shopUI.formOpen = true; loadShopDate(el.dataset.date); render(true); { const sf = $('#shopForm'); if (sf) sf.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break;
      case 'shop-del': {
        const en = state.shopDays.find((x) => x.id === el.dataset.id);
        if (en && confirm(`ลบยอดวันที่ ${fmtD(en.date)} ?`)) DB.deleteShop(en.id).then(() => { state.shopDays = state.shopDays.filter((x) => x.id !== en.id); toast('ลบแล้ว'); render(true); }).catch((er) => toast('ลบไม่สำเร็จ: ' + (er.message || er), true));
        break;
      }
      case 'pm-step': state.potMonth = ymStep(state.potMonth || today().slice(0, 7), Number(el.dataset.d)); render(true); break;
      case 'pm-now': state.potMonth = ''; render(true); break;
      case 'pm-all': state.potAll = !state.potAll; render(true); break;
      case 'pm-row': state.potMonthOpen = state.potMonthOpen === v ? '' : v; render(true); break;
      case 'pot-open': fcOpen('pot', String(i), (state.potMonth || today().slice(0, 7)) + '-01'); break;
      case 'shop-day': state.shopUI.selDay = el.dataset.date; render(true); break;
      case 'shop-cal': { const u = state.shopUI, [y, m] = (u.calYm || today().slice(0, 7)).split('-').map(Number), n = new Date(y, m - 1 + Number(el.dataset.d), 1); u.calYm = `${n.getFullYear()}-${pad(n.getMonth() + 1)}`; u.selDay = ''; render(true); break; }
      case 'move-open': openMove(i >= 0 ? i : 0); break;
      case 'move-save': saveMove(); break;
      case 'move-edit': { const m = state.moves.find((x) => x.id === el.dataset.id); if (m) openMove(m.pot, m); break; }
      case 'auto-edit': openAutoEdit(el.dataset.date, i); break;
      case 'auto-save': saveAutoAmount(state.autoEdit.date, state.autoEdit.i, num($('#aeAmt').value)); break;
      case 'auto-del': if (confirm(`ตั้งยอดที่แบ่งเข้ากองนี้ของวันที่ ${fmtD(el.dataset.date)} เป็น ฿0 ?\n(ยอดขายและกำไรของวันยังอยู่ แก้กลับได้ภายหลัง)`)) saveAutoAmount(el.dataset.date, i, 0); break;
      case 'move-del': if (confirm('ลบรายการเงินเข้า/ออกนี้?')) DB.deleteMove(el.dataset.id).then(() => { state.moves = state.moves.filter((m) => m.id !== el.dataset.id); render(true); }).catch((er) => toast('ลบไม่สำเร็จ: ' + (er.message || er), true)); break;
      case 'names-open': openNames(); break;
      case 'names-save': {
        const names = [0, 1, 2].map((n) => $('#nmI' + n).value.trim() || DEF_ALLOC.names[n]);
        state.settings.alloc = { names, pcts: allocCfg().pcts };
        saveSetting('alloc'); closeModal(); toast('บันทึกชื่อกองแล้ว ✓'); render(true);
        break;
      }
      case 'shop-form-toggle': state.shopUI.formOpen = !state.shopUI.formOpen; render(true); if (state.shopUI.formOpen) { const sf = $('#shopForm'); if (sf) sf.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break;
      case 'acc': state.open[v] = !state.open[v]; render(true); break;
      case 'cat-open': state.catOpen = state.catOpen === v ? null : v; render(true); break;
      case 'theme-group': state.themeGroup = v; render(true); break;
      case 'theme-pick': state.settings.theme = v; T.apply(v); saveSetting('theme'); render(true); break;
      case 'person-add': {
        const n = $('#newPerson').value.trim();
        if (!n) return;
        if (!(state.settings.people || []).includes(n)) { state.settings.people = (state.settings.people || []).concat(n); saveSetting('people'); }
        render(true); break;
      }
      case 'person-del': state.settings.people.splice(i, 1); saveSetting('people'); render(true); break;
      case 'cat-add': {
        const name = $('#ncName-' + v).value.trim();
        if (!name) return toast('ใส่ชื่อหมวดก่อน', true);
        if (cats().some((c) => c.name === name)) return toast('มีหมวดชื่อนี้แล้ว', true);
        const nc = { name, emoji: $('#ncEmoji-' + v).value.trim() || '📌', color: $('#ncColor-' + v).value, type: v, keywords: $('#ncKw-' + v).value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) };
        const list = cats().map((c) => Object.assign({}, c));
        const fi = list.findIndex((c) => c.name === P.FALLBACK[v]);
        list.splice(fi >= 0 ? fi : list.length, 0, nc);
        state.settings.categories = list; saveSetting('categories'); toast('เพิ่มหมวดแล้ว ✓'); render(true);
        break;
      }
      case 'cat-del': {
        const c = cats()[i];
        if (c && confirm(`ลบหมวด "${c.name}" ? (รายการเดิมที่อยู่ในหมวดนี้จะยังอยู่)`)) {
          state.settings.categories = cats().filter((_, n) => n !== i).map((x) => Object.assign({}, x)); state.catOpen = null; saveSetting('categories'); render(true);
        }
        break;
      }
      case 'cat-reset':
        if (confirm('คืนหมวดหมู่และคำสำคัญเป็นค่าเริ่มต้น ?')) { state.settings.categories = JSON.parse(JSON.stringify(P.DEFAULT_CATEGORIES)); saveSetting('categories'); render(true); }
        break;
      case 'export': exportCsv(v); break;
      case 'kpi-open': state.kpiView = v; state.fcOn = false; state.kpiBase = null; state.kpiP = { sel: 'range', a: state.dash.anchor || today(), pick: false, py: 0 }; kpiModal(); break;
      case 'fc-open': fcOpen(el.dataset.k, el.dataset.v, el.dataset.d); break;
      case 'fc-tab': state.fcTab = v; fcModal(); break;
      case 'fc-view': state.fcView = v; fcModal(); break;
      case 'kpi-psel': { const p = state.kpiP; if (p.sel === 'range') p.a = kpiBase().anchor; else if (p.sel === 'all') p.a = today(); p.sel = v; p.pick = false; p.py = 0; kpiRefresh(); break; }
      case 'kpi-pstep': { const p = state.kpiP; if (p.sel === 'all') break; if (p.sel === 'range') { p.sel = kpiBase().mode; p.a = kpiBase().anchor; } p.a = step(p.sel, p.a, Number(el.dataset.d)); p.py = 0; kpiRefresh(); break; }
      case 'kpi-ppick': { const p = state.kpiP; if (p.sel === 'range' || p.sel === 'week') break; p.pick = !p.pick; p.py = Number((p.a || today()).slice(0, 4)); kpiRefresh(); break; }
      case 'kpi-py': { const p = state.kpiP; p.py = (p.py || Number(p.a.slice(0, 4))) + Number(el.dataset.d); kpiRefresh(); break; }
      case 'kpi-pm': { const p = state.kpiP; p.a = v + '-15'; p.pick = false; kpiRefresh(); break; }
      case 'kpi-pyr': { const p = state.kpiP; p.a = v + '-06-15'; p.pick = false; kpiRefresh(); break; }
      case 'kpi-pmonth': { const p = state.kpiP; p.sel = 'month'; p.a = v + '-15'; p.pick = false; p.py = 0; kpiRefresh(); break; }
      case 'adj-del': { if (!confirm('ลบรายการปรับยอดนี้?')) break; if (el.dataset.id) { state.settings.adjLog = adjLog().filter((e) => e.id !== el.dataset.id); saveSetting('adjLog'); } else { state.settings.cashAdj = 0; saveSetting('cashAdj'); } render(true); kpiModal(); break; }
      case 'kpi-cat': if (state.kpiOpen.has(el.dataset.k)) state.kpiOpen.delete(el.dataset.k); else state.kpiOpen.add(el.dataset.k); kpiRefresh(); break;
      case 'kpi-adjust': closeModal(); openAdjust(); break;
      case 'kpi-edit': state.kpiEdit = !state.kpiEdit; state.kpiAdd = false; render(true); break;
      case 'kpi-addtoggle': state.kpiAdd = !state.kpiAdd; render(true); break;
      case 'kpi-del': state.settings.kpis = kpiIds().filter((k) => k !== v); saveSetting('kpis'); render(true); break;
      case 'kpi-add': state.settings.kpis = kpiIds().concat(v); state.kpiAdd = false; saveSetting('kpis'); render(true); break;
      case 'backup': downloadBackup(''); break;
      case 'dz-start': dzConfirm(); break;
      case 'dz-go': dzGo(el); break;
      case 'import-local': importLocal(el); break;
      case 'discard-local': {
        const c = DB.localCounts(), n = c.tx + c.shop + c.moves;
        if (confirm(`ลบข้อมูล ${n} รายการที่จดไว้ในเครื่องนี้ทิ้ง โดยไม่ย้ายขึ้น Supabase ?\n(ลบแล้วเอากลับคืนไม่ได้)`)) { DB.clearLocal(); toast('ลบข้อมูลในเครื่องนี้แล้ว'); render(true); }
        break;
      }
      case 'ana-cat': if (state.anaOpen.has(v)) state.anaOpen.delete(v); else state.anaOpen.add(v); render(true); break;
      case 'pot-view': state.potView = v; render(true); break;
      case 'd-open': {
        if (Date.now() - (state.swipedAt || 0) < 500) break;
        const inp = $('#' + el.dataset.t);
        if (!inp) break;
        try { inp.showPicker(); } catch (er) { inp.style.pointerEvents = 'auto'; inp.focus(); inp.click(); }
        break;
      }
      case 'd-step': { const inp = $('#' + el.dataset.t); if (inp) setDate(inp, addDays(inp.value || today(), Number(el.dataset.d))); break; }
      case 'rg-set': { const o = state.shopUI.rg[el.dataset.s], k = el.dataset.v; if (k === 'custom' && o.k !== 'custom') { const rb = range(state.shopUI.mode, state.shopUI.anchor), cr = rgResolve(o, rb); o.from = cr.from === '0000-01-01' ? today() : cr.from; o.to = cr.to === '9999-12-31' ? today() : cr.to; } o.k = k; render(true); break; }
      case 'pf-open': pfPop(el.dataset.t); break;
      case 'card-add': openCard(null); break;
      case 'card-quick': openCard(null, { name: el.dataset.n, emoji: el.dataset.e, src: el.dataset.src }); break;
      case 'card-edit': openCard(el.dataset.id); break;
      case 'card-skip': { const list = (state.settings.cards || []).map((c) => (c.id === el.dataset.id ? Object.assign({}, c, { skipOther: true }) : c)); state.settings.cards = list; saveSetting('cards'); toast('ตั้งค่าแล้ว ✓'); render(true); if (state.cardView) cardModal(); break; }
      case 'cd-preset': { const w = $('#cdWallet'), k = $('#cdSkip'); if (v === 'person') { w.checked = false; k.checked = true; } else { w.checked = true; k.checked = false; } cdRefresh(); break; }
      case 'card-open': { const c = (state.settings.cards || []).find((x) => x.id === el.dataset.id); if (c) { state.cardView = { id: c.id, sel: 'range', r: range(state.dash.mode, state.dash.anchor), ym: '', pick: false, tab: 'inc' }; cardModal(); } break; }
      case 'cv-step': { const v = state.cardView; if (v.sel !== 'month') v.ym = v.sel === 'range' ? v.r.from.slice(0, 7) : today().slice(0, 7); v.sel = 'month'; v.ym = ymStep(v.ym, Number(el.dataset.d)); cardModal(); break; }
      case 'cv-range': state.cardView.sel = 'range'; state.cardView.pick = false; cardModal(); break;
      case 'cv-pick': { const v = state.cardView; v.pick = !v.pick; v.py = Number((v.ym || v.r.from).slice(0, 4)); cardModal(); break; }
      case 'cv-tab': state.cardView.tab = el.dataset.v; cardModal(); break;
      case 'cv-yr': { const v = state.cardView; v.py = (v.py || new Date().getFullYear()) + Number(el.dataset.d); cardModal(); break; }
      case 'cv-m': { const v = state.cardView; v.ym = el.dataset.v; v.sel = 'month'; v.pick = false; cardModal(); break; }
      case 'cv-all': state.cardView.sel = 'all'; state.cardView.pick = false; cardModal(); break;
      case 'pm-pick': state.potPick = !state.potPick; render(true); break;
      case 'card-save': saveCard(); break;
      case 'cd-cats': state.cdCatOpen = !state.cdCatOpen; cdRefresh(); break;
      case 'cd-cat': { const a = state.cdCats[el.dataset.t], n = el.dataset.p, ix = a.indexOf(n); if (ix >= 0) a.splice(ix, 1); else a.push(n); cdRefresh(); break; }
      case 'cd-person': { const n = el.dataset.p, a = state.cdPeople, ix = a.indexOf(n); if (ix >= 0) a.splice(ix, 1); else a.push(n); const nm = $('#cdName'); if (nm && (!nm.value.trim() || nm.dataset.auto === '1')) { nm.value = a.join(', '); nm.dataset.auto = '1'; } cdRefresh(); break; }
      case 'card-del': if (confirm('ลบการ์ดนี้?')) { state.settings.cards = (state.settings.cards || []).filter((c) => c.id !== state.cardEdit); saveSetting('cards'); closeModal(); render(true); } break;
      case 'adj-open': openAdjust(); break;
      case 'adj-save': saveAdjust(false); break;
      case 'adj-clear': saveAdjust(true); break;
      default: break;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target, kind = el.dataset.input;
    if (el.id === 'dzWord') { const g = $('#dzGo'); if (g) g.disabled = el.value.trim() !== 'ลบ'; return; }
    if (el.classList && el.classList.contains('dhid')) syncDateLabel(el);
    if (!kind) return;
    if (kind === 'add-text') { state.add.text = el.value; reparse(); renderPreview(); }
    else if (kind === 'add-date') { state.add.date = el.value || today(); reparse(); renderPreview(); }
    else if (kind === 'add-person') { state.add.person = el.value; document.querySelectorAll('[data-act="add-chip"]').forEach((c) => c.classList.toggle('on', c.dataset.v === el.value.trim())); reparse(); renderPreview(); }
    else if (kind === 'row') {
      const r = state.add.rows[Number(el.dataset.i)], f = el.dataset.f;
      if (!r) return;
      if (f === 'amount') { r.amount = num(el.value); const s = $('#sumline'); if (s) s.innerHTML = sumLine(); refreshWarns(); }
      else {
        r[f] = el.value;
        if (f === 'person' && state.add.potMode === 'auto') {
          r.pot = resolvePot(r);
          const ps = el.closest('.prow') && el.closest('.prow').querySelector('[data-f="pot"]');
          if (ps) ps.value = r.pot == null ? '' : String(r.pot);
        }
        if (f === 'person') refreshWarns();
      }
    } else if (kind === 'list-q') { state.list.q = el.value; $('#listBody').innerHTML = listBodyHtml(); }
    else if (kind === 'shop-form') {
      const f = el.dataset.f;
      if (f === 'date') { if (!el.value) return; loadShopDate(el.value); fillShopForm(); }
      else { state.shopUI.form[f] = el.value; updateShopForm(); }
    } else if (kind === 'split') {
      const row = state.shopUI.form.rows[Number(el.dataset.i)];
      const idx = Number(el.dataset.i);
      if (idx === 2 && el.value.trim() === '') row.mode = 'rest'; // ล้างช่องส่วนที่ 3 = กลับไปคิดส่วนที่เหลือให้เอง
      else if (el.dataset.f === 'pct') { row.mode = 'pct'; row.pct = el.value; } else { row.mode = 'amt'; row.amt = el.value; }
      updateShopForm();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target, kind = el.dataset.change;
    if (el.id === 'restoreFile') { if (el.files[0]) restoreFile(el.files[0]); el.value = ''; return; }
    if (!kind) return;
    if (kind === 'shop-dv') { state.shopUI.dv = el.value; render(true); return; }
    if (kind === 'kpi-date') { if (el.value) { state.kpiP.a = el.value; state.kpiP.pick = false; kpiRefresh(); } return; }
    if (kind === 'dz-tick') { state.dz[el.dataset.k] = el.checked; return; }
    if (kind === 'dash-person') { state.dash.person = el.value; state.sel = {}; render(true); }
    else if (kind === 'pm-sel') { state.potMonth = ymFromSel(el); render(true); }
    else if (kind === 'list-person') { state.list.person = el.value; render(true); }
    else if (kind === 'list-cat') { state.list.cat = el.value; render(true); }
    else if (kind === 'list-src') { state.list.src = el.value; render(true); }
    else if (kind === 'add-potmode') { state.add.potMode = el.value; reparse(); renderPreview(); }
    else if (kind === 'row') { const r = state.add.rows[Number(el.dataset.i)]; if (r) { if (el.dataset.f === 'pot') { r.pot = parsePot(el.value); refreshWarns(); } else r[el.dataset.f] = el.value; if (el.dataset.f === 'category') { const pr = el.closest('.prow'); if (pr) pr.style.setProperty('--rc', catInfo(el.value, r.type).color); } } }
    else if (kind === 'name-set') { const k = el.dataset.k; if (k === 'shopName') { const old = shopName(), h = Array.isArray(state.settings.shopNameHist) ? state.settings.shopNameHist.slice() : []; if (old && el.value.trim() !== old && !h.includes(old)) { h.push(old); state.settings.shopNameHist = h; saveSetting('shopNameHist'); } } state.settings[k] = el.value.trim(); saveSetting(k); applyNames(); render(true); toast('บันทึกชื่อแล้ว ✓'); }
    else if (kind === 'greeting') { state.settings.greeting = el.value.trim(); saveSetting('greeting'); renderTabs(); toast('บันทึกข้อความแล้ว ✓'); }
    else if (kind === 'rg-date') { const o = state.shopUI.rg[el.dataset.s]; o[el.dataset.f] = el.value; render(true); }
    else if (kind === 'rg-my-split' || kind === 'rg-my-days') { const o = state.shopUI.rg[kind.slice(6)], ym = ymFromSel(el); o.from = ym + '-01'; o.to = range('month', ym + '-01').to; render(true); }
    else if (kind === 'cat-edit') catEdit(Number(el.dataset.i), el.dataset.f, el.value);
    else if (kind === 'cat-kw') {
      const list = cats().map((c) => Object.assign({}, c)), c = list[Number(el.dataset.i)];
      if (c) { c.keywords = el.value.split(/[,\n،]/).map((s) => s.trim()).filter(Boolean); state.settings.categories = list; saveSetting('categories'); toast('บันทึกคำสำคัญแล้ว ✓'); }
    }
  });

  // ปัดซ้าย/ขวาที่ช่องวันที่ = เลื่อนวัน
  let swp = null;
  document.addEventListener('touchstart', (e) => { const b = e.target.closest && e.target.closest('.dshow'); swp = b ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: b.dataset.t } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!swp) return;
    const t = e.changedTouches[0], dx = t.clientX - swp.x, dy = t.clientY - swp.y, id = swp.t;
    swp = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { const inp = $('#' + id); if (inp) { state.swipedAt = Date.now(); setDate(inp, addDays(inp.value || today(), dx < 0 ? 1 : -1)); } }
  }, { passive: true });

  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !DB.live || Date.now() - state.lastLoad < 30000 || state.tab === 'add' || $('#modal')) return;
    try { const d = await DB.loadAll(); state.tx = d.tx; state.shopDays = d.shop; state.moves = d.moves || []; state.lastLoad = Date.now(); if (state.tab !== 'settings') render(true); } catch (e) { /* ignore */ }
  });

  /* ---------- เริ่มต้น ---------- */
  function applySettings(s) {
    const st = state.settings;
    if (s.theme) st.theme = s.theme;
    if (Array.isArray(s.categories) && s.categories.length) st.categories = s.categories;
    if (Array.isArray(s.people)) st.people = s.people;
    if (s.alloc) st.alloc = s.alloc;
    if (s.capital != null) st.capital = Number(s.capital) || 0;
    if (s.capDays != null) st.capDays = Number(s.capDays) || 7;
    if (s.cashAdj != null) st.cashAdj = Number(s.cashAdj) || 0;
    if (Array.isArray(s.cards)) st.cards = s.cards;
    if (Array.isArray(s.kpis)) st.kpis = s.kpis;
    if (Array.isArray(s.adjLog)) st.adjLog = s.adjLog;
    if (Array.isArray(s.shopNameHist)) st.shopNameHist = s.shopNameHist;
    if (typeof s.greeting === 'string') st.greeting = s.greeting;
    ['appName', 'shopName', 'shopForm'].forEach((k) => { if (typeof s[k] === 'string') st[k] = s[k]; });
    state.shopUI.form = null;
    T.apply(st.theme);
    state.themeGroup = T.get(st.theme).group;
  }
  async function catEdit(i, f, val) {
    const list = cats().map((c) => Object.assign({}, c)), c = list[i]; if (!c) return;
    if (f === 'name') {
      const nv = val.trim(), old = c.name;
      if (!nv || nv === old) return render(true);
      if (list.some((x, n) => n !== i && x.type === c.type && x.name === nv)) { toast('มีหมวดชื่อนี้อยู่แล้ว', true); return render(true); }
      const hit = state.tx.filter((t) => t.type === c.type && t.category === old);
      try { for (const t of hit) { const u = await DB.updateTx(t.id, { category: nv }); const k = state.tx.findIndex((x) => x.id === t.id); if (k >= 0) state.tx[k] = u; } }
      catch (e) { toast('เปลี่ยนชื่อไม่สำเร็จ: ' + (e.message || e), true); return render(true); }
      c.name = nv; state.catOpen = nv;
      const pre = c.type === 'income' ? 'inc' : 'exp', key = c.type === 'income' ? 'catsIn' : 'catsOut';
      const cl = (state.settings.cards || []).map((cd) => { const x = Object.assign({}, cd); if (x.src === pre + '|cat|' + old) x.src = pre + '|cat|' + nv; if (Array.isArray(x[key])) x[key] = x[key].map((n) => (n === old ? nv : n)); return x; });
      state.settings.cards = cl; saveSetting('cards');
      toast(`เปลี่ยนชื่อแล้ว ✓ (${hit.length} รายการ)`);
    } else c[f] = val;
    state.settings.categories = list; saveSetting('categories'); render(true);
  }
  function syncCats() {
    const have = new Set(cats().map((c) => c.type + '|' + c.name)), add = [];
    state.tx.forEach((t) => { const k = t.type + '|' + t.category; if (t.category && !have.has(k)) { have.add(k); add.push({ name: t.category, emoji: t.type === 'income' ? '💰' : '📦', color: '#a7a9ad', type: t.type, keywords: [] }); } });
    if (add.length) { state.settings.categories = [...cats(), ...add]; saveSetting('categories'); }
  }
  async function boot() {
    try {
      const d = await DB.loadAll();
      state.tx = d.tx; state.shopDays = d.shop; state.moves = d.moves || []; applySettings(d.settings || {}); syncCats();
      if (d.potMissing) setTimeout(() => toast('ยังไม่ได้เพิ่มคอลัมน์ “จ่ายจากกอง” — รันไฟล์ supabase/update-pot.sql หนึ่งครั้ง', true), 1600);
      if (d.movesMissing) setTimeout(() => toast('ยังไม่มีตาราง pot_moves — รัน supabase/schema.sql ใหม่เพื่อใช้ระบบเงินเข้า/ออก', true), 800);
    } catch (e) {
      console.error(e);
      $('#view').innerHTML = `<div class="card"><h2>เชื่อมต่อฐานข้อมูลไม่สำเร็จ</h2><p class="lead">${esc(e.message || e)}</p><p class="hint">ตรวจสอบว่ารันไฟล์ <code>supabase/schema.sql</code> แล้ว และใส่ URL / anon key ใน <code>js/config.js</code> ถูกต้อง</p></div>`;
      renderTabs();
      return;
    }
    route();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitPills());
  window.addEventListener('resize', () => { fitPills(); syncHeader(); });
  window.__app = { state, render, boot };
  boot();
})();
