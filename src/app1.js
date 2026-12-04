/* =====================================================================
   CORE: helpers, icons, time (local dates), storage, state, logic
   ===================================================================== */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rnd = (n, d = 0) => { const m = Math.pow(10, d); return Math.round(n * m) / m; };
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ICONS = {
  home: '<path d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5"/>',
  utensils: '<path d="M5 3v8a2 2 0 0 0 2 2v8M9 3v8a2 2 0 0 1-2 2M7 3v6M17 21V3c-2 1-3.5 4-3.5 8h3.5"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M13 16V8M18 16v-9"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  cup: '<path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>', chevron: '<path d="M9 6l6 6-6 6"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>', upload: '<path d="M12 17V5M7 9l5-5 5 5M4 21h16"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>', alert: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8a2 2 0 0 0 2-1.6L21 7H6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  yt: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  scale: '<path d="M12 3v18M6 21h12M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>', moonz: '<path d="M4 12h6l-6 7h6M14 4h5l-5 6h5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  heart: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>', pause: '<path d="M8 5v14M16 5v14"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const ltr = s => `<bdi class="ltr">${esc(s)}</bdi>`;

/* ---------------- Local-date helpers (never UTC) ---------------- */
const p2 = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => dkey(new Date());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const wdOf = k => parseKey(k).getDay();               // 0=Sun..6=Sat
const weekStart = k => addDays(k, -((wdOf(k) + 1) % 7)); // Egypt week starts Saturday
const DAYNAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fmtDate = k => { const d = parseKey(k); return DAYNAMES[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const tmin = t => { const [h, m] = String(t).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

/* ---------------- State, storage, migration ---------------- */
const KEY = 'hpos.v1', SCHEMA = 2;
const ALL_SLOTS = ['b', 'l', 's', 'd', 'w'];
const blank = () => ({
  schema: SCHEMA,
  profile: { done: false, name: '', sex: 'm', age: 0, height: 0, weight: 0, activity: 1.4, goal: 0, start: '' },
  settings: { units: 'kg', theme: 'light', accent: 'navy', kcal: 2050, protein: 160, carb: 218, fat: 60, water: 3500, steps: 8000, haptics: true, sound: true, showAdded: true,
    trainDays: [6, 1, 3], times: { b: '08:30', l: '14:00', s: '17:30', d: '21:00', workout: '18:30', sleep: '23:30' } },
  days: {}, archive: {}, history: [], prs: {}, body: [], grocery: { checked: {}, prices: {} }, session: null,
  plan: { n: 1, dismissed: false }, custom: [], meta: { ts: {}, h: {}, synced: {}, dead: {} }, backup: { last: 0, snooze: 0 }, conflicts: [],
  freeze: { used: [] }, lastDate: '',
  ui: { tab: 'today', mealsSub: 'today', progSub: 'overview', moreSub: 'hub', revFilter: 'all', archFilter: 'week' }
});
const newDay = () => ({ sel: {}, eaten: {}, extras: [], water: 0, steps: 0, sleepH: 0, supp: {}, sleep: false, posture: {}, walk: false, workout: null, notes: '', mvd: false });
let S = blank(), storageErr = null, undoSnap = null;
const MIGRATIONS = { 1: o => { if (o.settings && o.settings.theme === 'system') o.settings.theme = 'light'; return o; } }; /* v1 -> v2: light is the default theme; adds plan/custom/meta */
function migrate(o) {
  if (!o || typeof o !== 'object') return null;
  let v = Number.isInteger(o.schema) ? o.schema : 0;
  if (v > SCHEMA) return null;
  while (v < SCHEMA) { if (MIGRATIONS[v]) o = MIGRATIONS[v](o); v++; o.schema = v; }
  return o;
}
const isKey = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
/* Rebuild state from untrusted data: only known fields, correct types. */
function normalize(raw) {
  const o = migrate(raw); if (!o) return null;
  const b = blank();
  if (isObj(o.profile)) { const p = o.profile; b.profile = { done: !!p.done, name: String(p.name || '').slice(0, 40), sex: p.sex === 'f' ? 'f' : 'm', age: clamp(num(p.age), 0, 120), height: clamp(num(p.height), 0, 250), weight: clamp(num(p.weight), 0, 400), activity: clamp(num(p.activity) || 1.4, 1, 2.5), goal: clamp(num(p.goal), 0, 400), start: isKey(p.start) ? p.start : '' }; }
  if (isObj(o.settings)) {
    const s = o.settings, d = b.settings;
    d.units = s.units === 'lb' ? 'lb' : 'kg'; d.theme = ['system', 'light', 'dark'].includes(s.theme) ? s.theme : 'light';
    d.accent = ACCENTS[s.accent] ? s.accent : 'navy'; d.kcal = clamp(num(s.kcal) || 2050, 800, 6000); d.protein = clamp(num(s.protein) || 160, 20, 400);
    d.water = clamp(num(s.water) || 3500, 500, 8000); d.carb = clamp(num(s.carb) || 218, 20, 800); d.fat = clamp(num(s.fat) || 60, 10, 300); d.steps = clamp(num(s.steps) || 8000, 1000, 40000); d.haptics = s.haptics !== false; d.sound = s.sound !== false; d.showAdded = s.showAdded !== false;
    if (Array.isArray(s.trainDays)) d.trainDays = s.trainDays.map(Number).filter(n => n >= 0 && n <= 6).slice(0, 7);
    if (isObj(s.times)) for (const k in d.times) if (/^\d{2}:\d{2}$/.test(s.times[k])) d.times[k] = s.times[k];
  }
  b.custom = registerCustom(Array.isArray(o.custom) ? o.custom : []);
  if (isObj(o.plan)) b.plan = { n: [1, 2, 3, 7].includes(+o.plan.n) ? +o.plan.n : 1, dismissed: !!o.plan.dismissed };
  if (isObj(o.meta)) for (const f of ['ts', 'synced', 'dead']) if (isObj(o.meta[f])) for (const k in o.meta[f]) if (typeof k === 'string' && k.length < 90 && isFinite(o.meta[f][k])) b.meta[f][k] = +o.meta[f][k];
  if (isObj(o.meta) && isObj(o.meta.h)) for (const k in o.meta.h) if (typeof o.meta.h[k] === 'string' && k.length < 90) b.meta.h[k] = o.meta.h[k].slice(0, 20);
  if (isObj(o.backup)) b.backup = { last: num(o.backup.last), snooze: num(o.backup.snooze) };
  if (Array.isArray(o.conflicts)) b.conflicts = o.conflicts.slice(0, 20).filter(isObj).map(c => ({ key: String(c.key || '').slice(0, 90), at: num(c.at), loser: String(c.loser || '').slice(0, 20000) }));
  if (isObj(o.days)) for (const k in o.days) if (isKey(k) && isObj(o.days[k])) {
    const x = o.days[k], d = newDay();
    if (isObj(x.sel)) for (const s of ALL_SLOTS) if (OPT[x.sel[s]] && (OPT[x.sel[s]].slot === s || (s === 'w' && OPT[x.sel[s]].slot === 's'))) d.sel[s] = x.sel[s];
    if (isObj(x.eaten)) for (const s of ALL_SLOTS) if (x.eaten[s]) d.eaten[s] = true;
    if (Array.isArray(x.extras)) d.extras = x.extras.slice(0, 50).map(e => ({ id: String(e.id || uid()), n: String(e.n || 'أكل إضافي').slice(0, 60), k: clamp(num(e.k), 0, 5000), p: clamp(num(e.p), 0, 300), c: clamp(num(e.c), 0, 800), f: clamp(num(e.f), 0, 400) }));
    d.water = clamp(num(x.water), 0, 20000); d.steps = clamp(num(x.steps), 0, 100000); d.sleepH = clamp(num(x.sleepH), 0, 24);
    if (isObj(x.supp)) for (const s of ['creatine', 'omega', 'coffee']) if (x.supp[s]) d.supp[s] = true;
    d.sleep = !!x.sleep; d.walk = !!x.walk; d.mvd = !!x.mvd; d.notes = String(x.notes || '').slice(0, 2000);
    if (isObj(x.posture)) for (const p of POSTURE) if (x.posture[p.id]) d.posture[p.id] = true;
    if (isObj(x.workout)) d.workout = { done: !!x.workout.done, day: DAY_KEYS.includes(x.workout.day) ? x.workout.day : 'A' };
    b.days[k] = d;
  }
  if (isObj(o.archive)) for (const k in o.archive) if (isKey(k) && isObj(o.archive[k])) { const a = o.archive[k]; b.archive[k] = { pct: clamp(num(a.pct), 0, 100), kcal: num(a.kcal), p: num(a.p), c: num(a.c), f: num(a.f), steps: num(a.steps), sleepH: num(a.sleepH), water: num(a.water), workout: !!a.workout, mvd: !!a.mvd, done: num(a.done), total: num(a.total) }; }
  if (Array.isArray(o.history)) b.history = o.history.slice(-500).filter(h => isObj(h) && isKey(h.date) && DAY_KEYS.includes(h.day) && Array.isArray(h.ex)).map(h => ({
    id: String(h.id || uid()), date: h.date, day: h.day, volume: num(h.volume), sets: num(h.sets), mins: num(h.mins), prs: Array.isArray(h.prs) ? h.prs.map(String).slice(0, 30) : [],
    ex: h.ex.slice(0, 20).map(e => ({ id: String(e.id), en: String(e.en || e.id), alt: !!e.alt, sets: Array.isArray(e.sets) ? e.sets.slice(0, 20).map(s => ({ w: num(s.w), r: num(s.r) })) : [] })) }));
  if (isObj(o.prs)) for (const k in o.prs) if (isObj(o.prs[k])) b.prs[String(k)] = { e1: num(o.prs[k].e1), w: num(o.prs[k].w), r: num(o.prs[k].r), date: isKey(o.prs[k].date) ? o.prs[k].date : '' };
  if (Array.isArray(o.body)) b.body = o.body.slice(-1000).filter(e => isObj(e) && isKey(e.date)).map(e => ({ date: e.date, weight: num(e.weight), waist: num(e.waist), neck: num(e.neck), chest: num(e.chest), arm: num(e.arm), thigh: num(e.thigh) }));
  if (isObj(o.grocery)) { if (isObj(o.grocery.checked)) for (const k in o.grocery.checked) if (o.grocery.checked[k]) b.grocery.checked[k] = true; if (isObj(o.grocery.prices)) for (const k in o.grocery.prices) b.grocery.prices[k] = clamp(num(o.grocery.prices[k]), 0, 100000); }
  if (isObj(o.freeze) && Array.isArray(o.freeze.used)) b.freeze.used = o.freeze.used.filter(isKey);
  if (isObj(o.session) && DAY_KEYS.includes(o.session.day) && isKey(o.session.date)) {
    const s = o.session;
    b.session = { paused: !!s.paused, id: String(s.id || uid()), date: s.date, day: s.day, idx: clamp(num(s.idx), 0, 20), set: clamp(num(s.set), 0, 20), phase: ['warm', 'work', 'rest', 'summary'].includes(s.phase) ? s.phase : 'warm',
      log: isObj(s.log) ? Object.fromEntries(Object.entries(s.log).map(([k, v]) => [k, Array.isArray(v) ? v.slice(0, 20).map(x => ({ w: num(x.w), r: num(x.r) })) : []])) : {},
      alt: isObj(s.alt) ? s.alt : {}, cur: isObj(s.cur) ? { w: num(s.cur.w), r: num(s.cur.r) } : { w: 0, r: 0 }, rest: isObj(s.rest) ? { end: num(s.rest.end), total: num(s.rest.total) } : null,
      prs: Array.isArray(s.prs) ? s.prs.map(String) : [], started: num(s.started) || Date.now(), warm: Array.isArray(s.warm) ? s.warm.map(Boolean).slice(0, 4) : [] };
  }
  b.lastDate = isKey(o.lastDate) ? o.lastDate : '';
  if (isObj(o.ui)) { const tmap = { review: 'more', settings: 'more', train: 'train' }; b.ui.tab = ['today', 'meals', 'train', 'progress', 'more'].includes(o.ui.tab) ? o.ui.tab : (tmap[o.ui.tab] || 'today'); b.ui.mealsSub = ['today', 'planner', 'recipes', 'shop'].includes(o.ui.mealsSub) ? o.ui.mealsSub : 'today'; b.ui.progSub = ['overview', 'body'].includes(o.ui.progSub) ? o.ui.progSub : 'overview'; b.ui.moreSub = ['hub', 'review', 'archive', 'settings', 'account', 'data'].includes(o.ui.moreSub) ? o.ui.moreSub : 'hub'; b.ui.revFilter = ['all', 'adjusted', 'confirm', 'ok', 'note'].includes(o.ui.revFilter) ? o.ui.revFilter : 'all'; b.ui.archFilter = ['week', 'month', 'all'].includes(o.ui.archFilter) ? o.ui.archFilter : 'week'; }
  return b;
}
/* Custom (user-typed) meals live in OPTIONS/OPT like the coach's, marked src:'custom'. */
function registerCustom(list) {
  for (let i = OPTIONS.length - 1; i >= 0; i--) if (OPTIONS[i].src === 'custom') { delete OPT[OPTIONS[i].id]; OPTIONS.splice(i, 1); }
  const out = [];
  for (const c of list.slice(0, 200)) {
    if (!isObj(c) || !/^C-[\w-]{1,30}$/.test(String(c.id)) || !['b', 'l', 's', 'd'].includes(c.slot) || OPT[c.id]) continue;
    const o = { id: String(c.id), slot: c.slot, name: String(c.name || 'وجبتي').slice(0, 80), kcal: clamp(num(c.kcal), 0, 3000), p: clamp(num(c.p), 0, 300), c: clamp(num(c.c), 0, 500), f: clamp(num(c.f), 0, 300), ing: String(c.ing || '').slice(0, 400), how: String(c.how || '').slice(0, 400), src: 'custom', added: true, custom: true };
    OPTIONS.push(o); OPT[o.id] = o; out.push({ id: o.id, slot: o.slot, name: o.name, kcal: o.kcal, p: o.p, c: o.c, f: o.f, ing: o.ing, how: o.how });
  }
  return out;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const n = normalize(JSON.parse(raw)); if (n) S = n; else storageErr = 'تعذّرت قراءة البيانات المحفوظة (إصدار غير معروف). لم يتم حذفها.'; }
  } catch (e) { storageErr = 'المتصفح يمنع حفظ البيانات (الوضع الخاص أو التخزين معطّل). ما تعمله لن يُحفظ بعد إغلاق الصفحة.'; }
}
/* IndexedDB mirror: a second copy so a cleared/blocked localStorage does not lose everything. */
const IDB = {
  db: null,
  open() { if (this.db) return this.db; this.db = new Promise(res => { try { if (!window.indexedDB) return res(null); const r = indexedDB.open('hpos-mirror', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }); return this.db; },
  async put(json) { const db = await this.open(); if (!db) return; try { db.transaction('s', 'readwrite').objectStore('s').put(json, KEY); } catch (e) { } },
  async get() { const db = await this.open(); if (!db) return null; return new Promise(res => { try { const q = db.transaction('s').objectStore('s').get(KEY); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); },
  async del() { const db = await this.open(); if (!db) return; try { db.transaction('s', 'readwrite').objectStore('s').delete(KEY); } catch (e) { } }
};
let lastSaved = null;
function paintSaved() { const el = $('#saveTime'); if (!el) return; el.textContent = lastSaved ? 'تم الحفظ ' + p2(lastSaved.getHours()) + ':' + p2(lastSaved.getMinutes()) : 'لم يُحفظ بعد'; }
function save() {
  try { touchMeta(S.meta, recordsOf(S), Date.now(), !!S.profile.done); } catch (e) { }
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); lastSaved = new Date(); if (storageErr && storageErr.startsWith('تعذّر الحفظ')) { storageErr = null; } paintWarn(); paintSaved(); }
  catch (e) { storageErr = 'تعذّر الحفظ: التخزين ممتلئ أو ممنوع. صدّر نسخة احتياطية الآن من الإعدادات.'; paintWarn(); }
  IDB.put(json);
  if (typeof scheduleSync === 'function') scheduleSync();
}
function paintWarn() { const w = $('#warn'); if (!w) return; w.hidden = !storageErr; w.textContent = storageErr || ''; }

/* ---------------- Day access ---------------- */
const dayOf = k => S.days[k] || newDay();               // read-only (never creates)
const D = (k = today()) => S.days[k] || (S.days[k] = newDay()); // writer

/* ---------------- Profile / energy math ---------------- */
function curWeightKg() { if (S.body.length) { const w = [...S.body].reverse().find(e => e.weight > 0); if (w) return w.weight; } return S.profile.weight || 0; }
function energy() {
  const P = S.profile; const w = curWeightKg();
  if (!P.done || !w || !P.height || !P.age) return null;
  const bmr = 10 * w + 6.25 * P.height - 5 * P.age + (P.sex === 'f' ? -161 : 5);
  const tdee = bmr * P.activity, kc = S.settings.kcal, def = tdee - kc;
  const rate = def * 7 / 7700;
  return { w: rnd(w, 1), bmr: rnd(bmr), tdee: rnd(tdee), def: rnd(def), pct: rnd(def / tdee * 100), rate: rnd(rate, 2), bw: rnd(rate / w * 100, 2) };
}
function safety() {
  const E = energy(), out = [], s = S.settings;
  if (s.kcal < 1500) out.push({ lvl: 'bad', t: `هدف السعرات (${s.kcal}) أقل من 1,500 سعرة. هذا منخفض ويحتاج موافقة الكوتش أو الطبيب.` });
  if (E) {
    if (s.kcal < E.bmr) out.push({ lvl: 'bad', t: `هدف السعرات (${s.kcal}) أقل من BMR الخاص بك (${E.bmr}). لا تستمر بذلك دون موافقة الكوتش أو الطبيب.` });
    if (E.pct > 25) out.push({ lvl: 'warn', t: `العجز ${E.pct}% من حرقك اليومي (أعلى من 25%). خطر فقدان عضل وإرهاق. راجع الكوتش.` });
    if (E.bw > 1) out.push({ lvl: 'warn', t: `معدل النزول المتوقع ${E.bw}% من وزنك أسبوعياً (أكثر من 1%). راجع الكوتش أو الطبيب.` });
    if (E.def < 0) out.push({ lvl: 'note', t: `أنت فوق حرقك اليومي التقديري، فلن ينزل الوزن بهذه السعرات.` });
  }
  if (s.protein / (curWeightKg() || 80) > 3) out.push({ lvl: 'warn', t: 'هدف البروتين أعلى من 3 جم/كجم. لا فائدة إضافية وقد يضر لو عندك مشكلة كلى.' });
  return out;
}

/* ---------------- Meals & totals ---------------- */
const isoNum = k => Math.floor(parseKey(k).getTime() / 864e5);
function recentUse(optId, k, days = 6) { // days since last chosen/eaten (for weekly-limit options)
  for (let i = 1; i <= days; i++) { const d = S.days[addDays(k, -i)]; if (d && d.sel && Object.values(d.sel).includes(optId) && d.eaten && d.eaten[OPT[optId].slot]) return i; }
  return 0;
}
function suggest(slot, k, mvd) {
  const pool = slotOptions(slot).filter(o => !o.added && !o.flag && o.tag !== 'weekly' && o.tag !== 'free');
  const pref = mvd ? pool.filter(o => o.tag === 'emergency') : [];
  const list = pref.length ? pref : pool;
  const idx = (isoNum(k) + ['b', 'l', 's', 'd'].indexOf(slot) * 2) % list.length;
  return list[idx];
}
const chosen = (slot, k = today()) => { const d = dayOf(k); return OPT[d.sel[slot]] || suggest(slot, k, d.mvd); };
function totals(k = today()) {
  const d = dayOf(k), z = () => ({ k: 0, p: 0, c: 0, f: 0 }), e = z(), pl = z();
  for (const s of ALL_SLOTS) { const o = s === 'w' ? OPT[d.sel.w] : chosen(s, k); if (!o) continue; pl.k += o.kcal; pl.p += o.p; pl.c += o.c; pl.f += o.f; if (d.eaten[s]) { e.k += o.kcal; e.p += o.p; e.c += o.c; e.f += o.f; } }
  for (const x of d.extras) { for (const t of [e, pl]) { t.k += x.k; t.p += x.p; t.c += (x.c || 0); t.f += (x.f || 0); } }
  const R = Math.round;
  return { eatenK: R(e.k), eatenP: R(e.p), eatenC: R(e.c), eatenF: R(e.f), planK: R(pl.k), planP: R(pl.p), planC: R(pl.c), planF: R(pl.f) };
}

/* ---------------- Checklist ---------------- */
const isTrainDay = k => S.settings.trainDays.includes(wdOf(k)) || !!dayOf(k).workout || (S.session && S.session.date === k);
function items(k = today()) {
  const d = dayOf(k), T = S.settings.times, st = S.settings, L = [];
  const add = (o) => L.push(o);
  for (const sl of SLOTS) {
    const o = chosen(sl.id, k);
    add({ id: 'meal:' + sl.id, group: 'الوجبات', t: sl.name, sub: (d.sel[sl.id] ? '' : 'مقترح: ') + o.name + ' - ' + o.kcal + ' سعرة', done: !!d.eaten[sl.id], time: T[sl.id], ess: sl.id === 'l', icon: sl.icon });
  }
  if (d.sel.w && OPT[d.sel.w]) add({ id: 'meal:w', group: 'الوجبات', t: 'سناك حول التمرين', sub: OPT[d.sel.w].name + ' - ' + OPT[d.sel.w].kcal + ' سعرة', done: !!d.eaten.w, time: T.workout, icon: 'cup' });
  add({ id: 'water', group: 'الماء', t: 'الماء', sub: d.water + ' / ' + st.water + ' مل', done: d.water >= st.water, time: '12:00', ess: true, icon: 'drop' });
  add({ id: 'creatine', group: 'المكملات', t: 'كرياتين 5 جم', sub: 'أي وقت، حتى أيام الراحة', done: !!d.supp.creatine, time: T.b, ess: true, icon: 'plus' });
  add({ id: 'omega', group: 'المكملات', t: 'أوميجا 3 + فيتامين د3 (2000 وحدة)', sub: 'بعد وجبة فيها دهون', done: !!d.supp.omega, time: T.l, icon: 'plus' });
  if (isTrainDay(k)) {
    const w = tmin(T.workout);
    add({ id: 'coffee', group: 'التمرين', t: 'قهوة سادة قبل التمرين', sub: 'قبل التمرين بـ 45 دقيقة (ولا كافيين قبل النوم بـ 8 ساعات)', done: !!d.supp.coffee, time: p2(Math.floor((w - 45) / 60)) + ':' + p2((w - 45) % 60), icon: 'cup' });
    add({ id: 'workout', group: 'التمرين', t: 'التمرين ' + (d.workout ? DAYS[d.workout.day].name : DAYS[nextDay()].name), sub: d.workout && d.workout.done ? 'تم' : 'ابدأ وضع التركيز', done: !!(d.workout && d.workout.done), time: T.workout, ess: true, icon: 'dumbbell' });
    add({ id: 'walk', group: 'التمرين', t: 'مشي سريع 15 دقيقة بعد التمرين', sub: 'ميل خفيف', done: !!d.walk, time: p2(Math.floor((w + 75) / 60) % 24) + ':' + p2((w + 75) % 60), icon: 'flame' });
  }
  const pc = POSTURE.filter(p => d.posture[p.id]).length;
  add({ id: 'posture', group: 'الجسم', t: 'روتين الوضعية (5 دقائق)', sub: pc + ' / ' + POSTURE.length + ' تمارين', done: pc === POSTURE.length, time: '16:00', icon: 'heart' });
  add({ id: 'steps', group: 'الجسم', t: 'خطواتك اليوم (' + st.steps.toLocaleString('en') + '+)', sub: d.steps ? d.steps.toLocaleString('en') + ' خطوة' : 'اختياري: سجّل عدد الخطوات', done: d.steps >= st.steps, time: '20:00', icon: 'flame' });
  add({ id: 'sleep', group: 'الجسم', t: 'نمت 7.5 ساعة تقريباً (ليلة أمس)', sub: d.sleepH ? d.sleepH + ' ساعة' : 'النوم يحمي العضل ويقلل الجوع', done: !!d.sleep || d.sleepH >= 7.5, time: '07:30', icon: 'moonz' });
  return L.sort((a, b) => tmin(a.time) - tmin(b.time));
}
const activeItems = k => { const all = items(k); return dayOf(k).mvd ? all.filter(i => i.ess).slice(0, 3) : all; };
function pctOf(k) { const a = activeItems(k); if (!a.length) return 0; return Math.round(a.filter(i => i.done).length / a.length * 100); }
function nextDay() { const h = S.history; if (!h.length) return 'A'; return DAY_KEYS[(DAY_KEYS.indexOf(h[h.length - 1].day) + 1) % 3]; }
function summarize(k) { const d = dayOf(k), t = totals(k), a = activeItems(k); return { pct: pctOf(k), kcal: t.eatenK, p: t.eatenP, c: t.eatenC, f: t.eatenF, steps: d.steps, sleepH: d.sleepH, water: d.water, workout: !!(d.workout && d.workout.done), mvd: !!d.mvd, done: a.filter(i => i.done).length, total: a.length }; }
const complete = (sum) => sum && (sum.pct >= 70 || (sum.mvd && sum.pct >= 100));

/* Archive previous days; keeps rolling at local midnight. */
function rollover(silent) {
  const t = today(); let n = 0, last = null;
  for (const k of Object.keys(S.days)) if (k < t && !S.archive[k]) { S.archive[k] = summarize(k); n++; if (!last || k > last) last = k; }
  const changed = S.lastDate !== t; S.lastDate = t;
  if (n || changed) save();
  if (n && !silent) toast(`تم أرشفة يوم ${fmtDate(last)} (${S.archive[last].pct}%). يوم جديد، ابدأ بخطوة صغيرة.`);
  return changed;
}
/* Forgiving streak: a "complete" day is >= 70% (or all essentials on a gentle day). One missed day is absorbed by a freeze; a freeze is earned every 7 days. */
function streakInfo() {
  const t = today(), keys = Object.keys(S.archive).concat(Object.keys(S.days).filter(k => k <= t)); if (!keys.length) return { n: 0, frozen: 0, free: 1 };
  const first = keys.sort()[0]; let n = 0, free = 1, frozen = 0, k = first;
  while (k <= t) {
    const sum = k === t ? summarize(k) : (S.archive[k] || (S.days[k] ? summarize(k) : null));
    if (complete(sum)) { n++; if (n % 7 === 0) free = Math.min(2, free + 1); }
    else if (k !== t) { if (free > 0 && n > 0) { free--; frozen++; } else n = 0; }
    k = addDays(k, 1);
  }
  return { n, frozen, free };
}
