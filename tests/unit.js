// Unit tests for the pure logic: planner math, meal data, sync merge, state normalisation. Run: node tests/unit.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
let pass = 0, fail = 0; const test = (n, f) => { try { f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '\n   ', e.message.split('\n')[0]); } };
const store = {}; const ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, Date, Math, JSON, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, documentElement: { setAttribute() { }, style: { setProperty() { } } } }, window: { addEventListener() { }, matchMedia: () => ({ matches: false, addEventListener() { } }) }, navigator: {}, location: { hash: '', origin: 'x', pathname: '/' }, history: {}, fetch: () => Promise.reject(new Error('no net')), AbortController, URLSearchParams };
vm.createContext(ctx);
for (const f of ['data', 'meals', 'app1', 'train', 'plan', 'synccore', 'planner', 'sync']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), ctx, { filename: f });
const R = s => vm.runInContext(s, ctx);
const T = { kcal: 2050, protein: 160, carb: 218, fat: 60 };

/* ---------- meals data ---------- */
test('coach options unchanged: 29 options (incl. free jelly) with the PDF numbers', () => { assert.strictEqual(R("OPTIONS.filter(o => o.src === 'coach').length"), 29); assert.strictEqual(R("OPT.B1.kcal + ',' + OPT.B1.p"), '575,41'); assert.strictEqual(R("OPT.L9.kcal + ',' + OPT.L9.p"), '665,66'); });
test('added options: macros recomputed from grams match stored values', () => {
  const bad = R(`ADDED.filter(a => { const t = a.ings.reduce((s, [id, g]) => [s[0] + FD[id].k * g / 100, s[1] + FD[id].p * g / 100, s[2] + FD[id].c * g / 100, s[3] + FD[id].f * g / 100], [0, 0, 0, 0]);
    return Math.abs(Math.round(t[0] / 5) * 5 - a.kcal) > 0 || Math.round(t[1]) !== a.p || Math.round(t[2]) !== a.c || Math.round(t[3]) !== a.f; }).map(a => a.id)`);
  assert.deepStrictEqual([...bad], []);
});
test('added options: at least 40 and every slot has alternatives', () => { assert.ok(R('ADDED.length') >= 40); for (const s of ['b', 'l', 's', 'd']) assert.ok(R(`ADDED.filter(a => a.slot === '${s}').length`) >= 4, s); assert.ok(R("ADDED.some(a => a.tag === 'pre')") && R("ADDED.some(a => a.tag === 'post')")); });
test('every coach option has ingredient list for shopping', () => { assert.deepStrictEqual([...R("OPTIONS.filter(o => o.src === 'coach' && !o.ings).map(o => o.id)")], []); });
test('Atwater sanity for added options (net carbs, +-8%)', () => { assert.deepStrictEqual([...R("ADDED.filter(a => { const x = a.p * 4 + (a.c - a.fib) * 4 + a.fib * 2 + a.f * 9; return Math.abs(x - a.kcal) / a.kcal > .08; }).map(a => a.id)")], []); });

/* ---------- planner math ---------- */
const dates = n => Array.from({ length: n }, (_, i) => '2026-12-' + String(5 + i).padStart(2, '0'));
for (const n of [1, 2, 3, 7]) test(`autoPlan ${n} day(s) reaches targets (kcal +-10%, protein >= 90%)`, () => {
  ctx.__d = dates(n); ctx.__T = T; const out = R("(() => { const p = autoPlan(__d, __T, 'variety'); return __d.map(k => { const t = sumMac(PLAN_SLOTS.map(s => OPT[p[k][s]])); return { k: t.k, p: t.p, ids: PLAN_SLOTS.map(s => p[k][s]) }; }); })()");
  for (const d of out) { assert.ok(Math.abs(d.k - 2050) <= 205, 'kcal ' + d.k); assert.ok(d.p >= 144, 'protein ' + d.p); assert.ok(!d.ids.includes('L2'), 'liver must never be auto-picked'); }
});
test('variety mode: weekly options at most once per 7 days and meals vary', () => {
  ctx.__d = dates(7); const r = R("(() => { const p = autoPlan(__d, __T, 'variety'); const all = __d.flatMap(k => PLAN_SLOTS.map(s => p[k][s])); const wk = all.filter(id => OPT[id].tag === 'weekly').length; return { wk, distinct: new Set(all).size }; })()");
  assert.ok(r.wk <= 1, 'weekly ' + r.wk); assert.ok(r.distinct >= 16, 'distinct ' + r.distinct);
});
test('cook mode: at most 2 distinct patterns over 7 days', () => { const n = R("(() => { const p = autoPlan(__d, __T, 'cook'); return new Set(__d.map(k => JSON.stringify(p[k]))).size; })()"); assert.ok(n <= 2, 'patterns ' + n); });
test('dayStatus flags low/high kcal and low protein', () => {
  assert.strictEqual(R("dayStatus({ k: 2050, p: 160 }, { kcal: 2050, protein: 160 }).length"), 0);
  assert.ok(R("dayStatus({ k: 1500, p: 160 }, { kcal: 2050, protein: 160 }).some(w => w.id === 'low')"));
  assert.ok(R("dayStatus({ k: 2500, p: 160 }, { kcal: 2050, protein: 160 }).some(w => w.id === 'high')"));
  assert.ok(R("dayStatus({ k: 2050, p: 100 }, { kcal: 2050, protein: 160 }).some(w => w.id === 'lowp')"));
});
test('shoppingList sums quantities across days exactly', () => {
  const r = R("(() => { const s = shoppingList({ a: { l: 'L1' }, b: { l: 'L1' }, c: { l: 'L1' } }); const g = id => (s.items.find(i => i.id === id) || {}).g; return { chk: g('chk'), pasta: g('pasta'), qty: s.items.find(i => i.id === 'chk').qty }; })()");
  assert.strictEqual(r.chk, 600); assert.strictEqual(r.pasta, 270); assert.strictEqual(r.qty, '600 جم');
});
test('shoppingList: units (eggs) and kg formatting', () => { assert.strictEqual(R("fmtQty('egg', 150)"), '3 بيضة (≈ 150 جم)'); assert.strictEqual(R("fmtQty('chk', 2700)"), '2.7 كجم'); });
test('shoppingList: custom meals without ingredients are skipped, not crashed', () => {
  R("S.custom = registerCustom([{ id: 'C-t1', slot: 'l', name: 'وجبتي', kcal: 600, p: 40, c: 60, f: 15 }])");
  const r = R("shoppingList({ a: { l: 'C-t1' } })"); assert.deepStrictEqual([...r.skipped], ['وجبتي']); assert.strictEqual(r.items.length, 0); R("S.custom = registerCustom([])");
});
test('prepList merges identical meals and portions of cookable foods', () => {
  const r = R("(() => { const p = prepList({ '2026-12-05': { l: 'L1', d: 'D3' }, '2026-12-06': { l: 'L1', d: 'D3' }, '2026-12-07': { l: 'L1', d: 'D6' } }); return { meals: p.meals.map(m => [m.id, m.days.length]), chk: p.cook.find(c => c.id === 'chk') }; })()");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.meals)).sort(), [['D3', 2], ['L1', 3]].sort());
  assert.strictEqual(r.chk.total, 200 * 3 + 160 * 2 + 150); assert.strictEqual(r.chk.portions.length, 6);
});
test('topUp suggests something that closes a protein gap', () => { const r = R("topUp({ k: 300, p: 30 })"); assert.ok(r.length > 0 && r[0].p >= 15); });
test('custom line parser accepts pipe format and rejects junk', () => {
  const r = R("parseCustomLines('أرز بالفراخ | 650 | 50 | 80 | 12\\nكلام فاضي\\nسلطة | -5 | 1', 'l')"); assert.strictEqual(r.out.length, 1); assert.strictEqual(r.out[0].kcal, 650); assert.strictEqual(r.bad.length, 2);
});

/* ---------- sync merge ---------- */
test('touchMeta: unchanged keeps ts; change bumps; vanished becomes tombstone', () => {
  const r = R(`(() => { const m = newMeta(); touchMeta(m, { 'day:2026-12-05': { a: 1 }, profile: { x: 1 } }, 1000, true);
    touchMeta(m, { 'day:2026-12-05': { a: 1 }, profile: { x: 1 } }, 2000, true); const same = m.ts['day:2026-12-05'];
    touchMeta(m, { 'day:2026-12-05': { a: 2 }, profile: { x: 1 } }, 3000, true); const changed = m.ts['day:2026-12-05'];
    touchMeta(m, { 'day:2026-12-05': { a: 2 } }, 4000, true); return { same, changed, dead: m.dead.profile, ts: m.ts.profile }; })()`);
  assert.strictEqual(r.same, 1000); assert.strictEqual(r.changed, 3000); assert.strictEqual(r.dead, 4000); assert.strictEqual(r.ts, 4000);
});
test('touchMeta: blank state (setup not done) does not bump timestamps, so defaults never beat cloud data', () => {
  const r = R(`(() => { const m = newMeta(); touchMeta(m, { settings: { t: 1 } }, 5000, false); const before = m.ts.settings || 0; touchMeta(m, { settings: { t: 1 } }, 6000, true); return { before, after: m.ts.settings }; })()`);
  assert.strictEqual(r.before, 0); assert.strictEqual(r.after, 6000);
});
const MERGE = (meta, recs, rows) => { ctx.__m = meta; ctx.__r = recs; ctx.__rows = rows; return JSON.parse(JSON.stringify(R('planMerge(__m, __r, __rows)'))); };
test('planMerge: remote newer applies', () => { const p = MERGE({ ts: { a: 100 }, synced: { a: 100 }, dead: {} }, { a: { v: 1 } }, [{ key: 'a', data: { v: 2 }, ts: 200 }]); assert.strictEqual(p.apply.length, 1); assert.strictEqual(p.push.length, 0); assert.strictEqual(p.conflicts.length, 0); });
test('planMerge: local newer is pushed, not overwritten', () => { const p = MERGE({ ts: { a: 300 }, synced: { a: 100 }, dead: {} }, { a: { v: 3 } }, [{ key: 'a', data: { v: 2 }, ts: 200 }]); assert.strictEqual(p.apply.length, 0); assert.deepStrictEqual(p.push, ['a']); });
test('planMerge: both changed since last sync -> remote wins but local copy is kept as conflict (nothing lost silently)', () => {
  const p = MERGE({ ts: { a: 150 }, synced: { a: 100 }, dead: {} }, { a: { v: 'mine' } }, [{ key: 'a', data: { v: 'theirs' }, ts: 200 }]);
  assert.strictEqual(p.apply.length, 1); assert.strictEqual(p.conflicts.length, 1); assert.deepStrictEqual(p.conflicts[0].loser, { v: 'mine' });
});
test('planMerge: same timestamp is a no-op', () => { const p = MERGE({ ts: { a: 200 }, synced: { a: 200 }, dead: {} }, { a: { v: 1 } }, [{ key: 'a', data: { v: 1 }, ts: 200 }]); assert.strictEqual(p.apply.length + p.push.length + p.conflicts.length, 0); });
test('planMerge: local-only dirty records are pushed; tombstones too', () => { const p = MERGE({ ts: { n: 50, gone: 60 }, synced: {}, dead: { gone: 60 } }, { n: { v: 1 } }, []); assert.deepStrictEqual(p.push.sort(), ['gone', 'n']); });
test('planMerge: remote delete applies', () => { const p = MERGE({ ts: { a: 100 }, synced: { a: 100 }, dead: {} }, { a: { v: 1 } }, [{ key: 'a', data: null, deleted: true, ts: 200 }]); assert.strictEqual(p.apply.length, 1); assert.strictEqual(p.apply[0].deleted, true); });
test('planMerge: new device (blank, ts 0) takes everything from the cloud', () => { const p = MERGE({ ts: {}, synced: {}, dead: {} }, { profile: { done: false }, settings: {} }, [{ key: 'profile', data: { done: true }, ts: 500 }, { key: 'day:2026-12-05', data: { water: 500 }, ts: 400 }]); assert.strictEqual(p.apply.length, 2); assert.strictEqual(p.push.length, 0); assert.strictEqual(p.conflicts.length, 0); });
test('records round trip: stateFromRecords(recordsOf(S)) keeps days/history/body', () => {
  const ok = R(`(() => { const s = blank(); s.days['2026-12-05'] = newDay(); s.days['2026-12-05'].water = 750; s.history.push({ id: 'h1', date: '2026-12-05', day: 'A', volume: 1, sets: 1, mins: 1, prs: [], ex: [] }); s.body.push({ date: '2026-12-05', weight: 80, waist: 0, neck: 38, chest: 0, arm: 0, thigh: 0 });
    const n = normalize(stateFromRecords(recordsOf(s), s)); return n.days['2026-12-05'].water === 750 && n.history.length === 1 && n.body[0].neck === 38; })()`);
  assert.ok(ok);
});
test('overlay applies remote rows and removes deleted records', () => { const o = R("overlay({ a: 1, b: 2 }, [{ key: 'a', data: 9 }, { key: 'b', deleted: true }, { key: 'c', data: 3 }])"); assert.deepStrictEqual(JSON.parse(JSON.stringify(o)), { a: 9, c: 3 }); });
test('validRow rejects unexpected keys and malformed rows (untrusted download)', () => {
  const v = r => { ctx.__x = r; return R('validRow(__x)'); };
  assert.ok(v({ key: 'day:2026-12-05', data: {}, updated_at: '2026-12-05T10:00:00Z' })); assert.ok(!v({ key: '__proto__', data: {}, updated_at: '2026-12-05T10:00:00Z' })); assert.ok(!v({ key: 'day:x', data: {}, updated_at: '2026-12-05T10:00:00Z' })); assert.ok(!v({ key: 'profile', data: 'str', updated_at: '2026-12-05T10:00:00Z' })); assert.ok(!v({ key: 'profile', data: {}, updated_at: 'nope' }));
});

/* ---------- state / normalisation ---------- */
test('normalize keeps neck measurement (regression) and drops junk', () => {
  const r = R(`(() => { const n = normalize({ schema: 2, body: [{ date: '2026-12-05', weight: 80, neck: 38, evil: '<x>' }, { date: 'bad' }], days: { 'nope': {} } }); return { neck: n.body[0].neck, len: n.body.length, days: Object.keys(n.days).length, evil: n.body[0].evil }; })()`);
  assert.strictEqual(r.neck, 38); assert.strictEqual(r.len, 1); assert.strictEqual(r.days, 0); assert.strictEqual(r.evil, undefined);
});
test('migration v1 -> v2: light theme becomes the default for stored "system"; blank default is light', () => {
  assert.strictEqual(R("normalize({ schema: 1, settings: { theme: 'system' } }).settings.theme"), 'light'); assert.strictEqual(R("blank().settings.theme"), 'light'); assert.strictEqual(R("normalize({ schema: 2, settings: { theme: 'dark' } }).settings.theme"), 'dark');
});
test('normalize rejects a newer schema; keeps custom meals registered', () => {
  assert.strictEqual(R('normalize({ schema: 99 })'), null);
  assert.strictEqual(R("(() => { const n = normalize({ schema: 2, custom: [{ id: 'C-abc', slot: 'l', name: 'x', kcal: 500, p: 30, c: 50, f: 10 }], days: { '2026-12-05': { sel: { l: 'C-abc' } } } }); const ok = n.days['2026-12-05'].sel.l === 'C-abc'; registerCustom([]); return ok; })()"), true);
});
test('no personal metrics hard-coded in the shipped sources', () => {
  const src = ['data', 'meals', 'app1', 'app2', 'app3', 'planner', 'sync', 'plan', 'train', 'synccore'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8')).join('\n') + fs.readFileSync(path.join(__dirname, '..', 'tools', 'recompute.js'), 'utf8');
  assert.ok(!/\b86(\.0)? ?(كجم|kg)|\b180 ?(سم|cm)|w ?= ?86|h ?= ?180|a ?= ?22\b/.test(src), 'personal metric found');
});
test('no secret keys in the repo files', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === 'node_modules' || e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(path.join(__dirname, '..'))) { if (/\.(png|json)$/.test(f) && f.includes('shots')) continue; const t = fs.readFileSync(f, 'utf8'); if (path.basename(f) === 'unit.js') continue; assert.ok(!/sb_secret_|service_role/.test(t), 'secret-like text in ' + f); }
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
