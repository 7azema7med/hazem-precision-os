/* =====================================================================
   PLANNER MATH (pure functions: no DOM, no storage) — unit-tested in tests/unit.js
   ===================================================================== */
const PLAN_SLOTS = ['b', 'l', 's', 'd'];
const sumMac = list => list.reduce((t, o) => ({ k: t.k + (o ? o.kcal : 0), p: t.p + (o ? o.p : 0), c: t.c + (o ? o.c : 0), f: t.f + (o ? o.f : 0) }), { k: 0, p: 0, c: 0, f: 0 });
/* Day status vs targets: 'ok' | 'low' | 'high' | 'lowp' */
function dayStatus(t, T) {
  const w = [];
  if (t.k < T.kcal * 0.9) w.push({ id: 'low', t: `السعرات ${Math.round(T.kcal - t.k)} أقل من الهدف` });
  else if (t.k > T.kcal * 1.1) w.push({ id: 'high', t: `السعرات ${Math.round(t.k - T.kcal)} أكثر من الهدف` });
  if (t.p < T.protein * 0.9) w.push({ id: 'lowp', t: `البروتين ينقص ${Math.round(T.protein - t.p)} جم` });
  return w;
}
function candidates(slot, opts) {
  const o = opts || {};
  return OPTIONS.filter(x => x.slot === slot && x.tag !== 'free' && !(x.id === 'L2') && (o.allowAdded !== false || !x.added) && (o.allowCustom !== false || x.src !== 'custom') && (o.workoutDay || (x.tag !== 'pre' && x.tag !== 'post')));
}
/* Best 4-meal day for the targets. `used` = {id:count} for variety, `once` = ids allowed once per plan (weekly options). */
function bestDay(T, opts) {
  const o = opts || {}, used = o.used || {}, banned = new Set(o.banned || []), pools = PLAN_SLOTS.map(s => candidates(s, o).filter(x => !banned.has(x.id)));
  let best = null, bestScore = Infinity;
  const score = (k, p, c, f, ids) => {
    let s = Math.abs(k - T.kcal) / 40 + Math.max(0, T.protein - p) / 3 + Math.max(0, p - T.protein - 25) / 10 + Math.abs(f - T.fat) / 40;
    for (const id of ids) s += (used[id] || 0) * 2.5;
    return s;
  };
  for (const b of pools[0]) for (const l of pools[1]) {
    const k1 = b.kcal + l.kcal, p1 = b.p + l.p, c1 = b.c + l.c, f1 = b.f + l.f;
    for (const s of pools[2]) for (const d of pools[3]) {
      const k = k1 + s.kcal + d.kcal, p = p1 + s.p + d.p;
      if (k > T.kcal * 1.15 || k < T.kcal * 0.8) continue;
      const sc = score(k, p, c1 + s.c + d.c, f1 + s.f + d.f, [b.id, l.id, s.id, d.id]);
      if (sc < bestScore) { bestScore = sc; best = { b: b.id, l: l.id, s: s.id, d: d.id }; }
    }
  }
  return best;
}
/* mode 'variety': different meals each day (weekly options at most once). mode 'cook': two repeating patterns so you cook once. */
function autoPlan(dates, T, mode, opts) {
  const out = {}, used = {}, weeklyUsed = new Set(), o = opts || {};
  const weekly = OPTIONS.filter(x => x.tag === 'weekly').map(x => x.id);
  let pats = [];
  dates.forEach((k, i) => {
    let sel;
    if (mode === 'cook') {
      const pi = Math.min(Math.floor(i / 4), 1);
      if (!pats[pi]) pats[pi] = bestDay(T, Object.assign({}, o, { used: pi ? Object.fromEntries(Object.values(pats[0]).map(id => [id, 100])) : {}, banned: weekly }));
      sel = pats[pi];
    } else {
      sel = bestDay(T, Object.assign({}, o, { used, workoutDay: !!(o.isTrain && o.isTrain(k)), banned: weeklyUsed.size ? weekly : [] }));
      for (const id of Object.values(sel)) { used[id] = (used[id] || 0) + 1; if (weekly.includes(id)) weeklyUsed.add(id); }
    }
    out[k] = Object.assign({}, sel);
  });
  return out;
}
/* Fill remaining gap with the single best snack/quick item. gap = {k,p}. Returns up to 3 suggestions. */
function topUp(gap, extra) {
  const pool = OPTIONS.filter(x => x.slot === 's' && x.tag !== 'free').map(x => ({ n: x.name, k: x.kcal, p: x.p, c: x.c, f: x.f, id: x.id })).concat(extra || []);
  return pool.filter(x => x.k <= Math.max(gap.k, 0) + 120 && x.p > 0).map(x => ({ x, s: Math.abs(gap.k - x.k) / 40 + Math.max(0, gap.p - x.p) / 3 - x.p / 20 })).sort((a, b) => a.s - b.s).slice(0, 3).map(r => r.x);
}
const fmtQty = (id, g) => {
  const f = FD[id]; let s = '';
  if (f.u) { const n = Math.round(g / f.u[0] * 2) / 2; s = (n < 1 ? 1 : n) + ' ' + f.u[1] + ' (≈ ' + Math.round(g) + ' جم)'; }
  else if (g >= 1000) s = (Math.round(g / 100) / 10) + ' كجم'; else s = Math.round(g) + ' جم';
  return s;
};
/* sel = { dateKey: {b,l,s,d,(w)} }. Returns { items:[{id,g,n,cat,qty,meals}], skipped:[names without ingredients] } */
function shoppingList(sel) {
  const tot = {}, skipped = new Set(), meals = {};
  for (const k of Object.keys(sel)) for (const s of Object.keys(sel[k])) {
    const o = OPT[sel[k][s]]; if (!o) continue;
    if (!o.ings) { skipped.add(o.name); continue; }
    for (const [id, g] of o.ings) { tot[id] = (tot[id] || 0) + g; (meals[id] = meals[id] || new Set()).add(o.name); }
  }
  const items = Object.keys(tot).map(id => ({ id, g: tot[id], n: FD[id].n, cat: FD[id].cat, qty: fmtQty(id, tot[id]), meals: [...meals[id]] }));
  const order = ['بروتين', 'ألبان وبيض', 'نشويات', 'خضار وفاكهة', 'دهون ومكسرات', 'متفرقات'];
  items.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || b.g - a.g);
  return { items, skipped: [...skipped] };
}
/* Cook-once prep: identical meals merged + total raw weight of each cookable food with per-day portions. */
function prepList(sel) {
  const meals = {}, cook = {};
  for (const k of Object.keys(sel).sort()) for (const s of Object.keys(sel[k])) {
    const o = OPT[sel[k][s]]; if (!o) continue;
    (meals[o.id] = meals[o.id] || { id: o.id, name: o.name, slot: o.slot, days: [] }).days.push(k);
    if (o.ings) for (const [id, g] of o.ings) if (FD[id].cook) (cook[id] = cook[id] || { id, n: FD[id].n, total: 0, portions: [] }, cook[id].total += g, cook[id].portions.push({ day: k, g, meal: o.name }));
  }
  return { meals: Object.values(meals).filter(m => m.days.length > 1).sort((a, b) => b.days.length - a.days.length), cook: Object.values(cook).filter(c => c.portions.length > 1).sort((a, b) => b.total - a.total) };
}
