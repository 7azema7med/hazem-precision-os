/* =====================================================================
   CLOUD SYNC (Supabase REST + Auth over fetch; no SDK, no CDN).
   localStorage stays the primary store. Everything here is best-effort and must never block the UI.
   Only the PUBLISHABLE key is used (public by design); access is limited per user by Row Level Security.
   ===================================================================== */
const SB = { url: 'https://krjrqxuokbzwmqalfszx.supabase.co', key: 'sb_publishable_RB92-oErnqCY08d0hDZUPQ_njrixhu5' };
const AUTH_KEY = 'hpos.v1.auth', SYNC_KEY = 'hpos.v1.sync';
const sync = { state: 'local', last: 0, err: '', busy: false, again: false, timer: 0, retryAt: 0, otpSent: '' };
let auth = null, syncMeta = { lastPull: '' };
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
function authLoad() { auth = lsGet(AUTH_KEY); syncMeta = lsGet(SYNC_KEY) || { lastPull: '' }; if (auth && !auth.refresh_token) auth = null; sync.state = auth ? 'idle' : 'local'; sync.last = syncMeta.last || 0; }
function authSave() { lsSet(AUTH_KEY, auth); lsSet(SYNC_KEY, syncMeta); }
const signedIn = () => !!(auth && auth.access_token);
function setSync(state, err) { sync.state = state; sync.err = err || ''; paintSync(); }
const STATE_TXT = { local: 'محفوظ على جهازك', idle: 'تم الحفظ', syncing: 'جارٍ المزامنة...', offline: 'غير متصل - سيتم الحفظ لاحقاً', error: 'خطأ في المزامنة', unconfigured: 'المزامنة غير مفعّلة بعد', expired: 'سجّل الدخول من جديد' };
function paintSync() {
  const el = $('#syncChip'); if (el) { const t = STATE_TXT[sync.state] || ''; el.textContent = signedIn() || sync.state === 'unconfigured' ? t : ''; el.dataset.s = sync.state; el.hidden = !el.textContent; }
  const box = $('#syncBox'); if (box) box.innerHTML = syncStatusHTML();
}
function syncStatusHTML() {
  const t = sync.last ? new Date(sync.last) : null, when = t ? p2(t.getHours()) + ':' + p2(t.getMinutes()) : '';
  const cls = { error: 'bad', expired: 'bad', unconfigured: 'warn', offline: 'warn' }[sync.state] || 'ok';
  return `<div class="note ${cls === 'ok' ? 'ok' : cls}" role="status"><b>${STATE_TXT[sync.state]}</b>${sync.err ? ' - ' + esc(sync.err) : ''}${when ? '<br>آخر مزامنة ناجحة: ' + when : ''}</div>`;
}
async function sbFetch(path, o = {}, token) {
  const headers = Object.assign({ apikey: SB.key, Authorization: 'Bearer ' + (token || SB.key) }, o.headers || {});
  if (o.body && typeof o.body !== 'string') { o.body = JSON.stringify(o.body); headers['Content-Type'] = 'application/json'; }
  const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), o.timeout || 15000);
  try { return await fetch(SB.url + path, Object.assign({}, o, { headers, signal: ctrl.signal })); } finally { clearTimeout(tm); }
}
async function ensureToken() {
  if (!auth) throw Object.assign(new Error('no auth'), { code: 'noauth' });
  if (auth.expires_at && auth.expires_at * 1000 - Date.now() > 60000) return auth.access_token;
  const r = await sbFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: auth.refresh_token } });
  if (r.status === 400 || r.status === 401) { auth = null; authSave(); setSync('expired'); throw Object.assign(new Error('expired'), { code: 'expired' }); }
  if (!r.ok) throw new Error('refresh ' + r.status);
  setSession(await r.json()); return auth.access_token;
}
function setSession(j) {
  if (!j || !j.access_token || !j.refresh_token || !j.user) throw new Error('bad session');
  auth = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: String(j.user.id), email: String(j.user.email || '') } };
  authSave();
}
/* ---------- sign in (email + one-time code, or magic link) ---------- */
async function sendCode(email) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, msg: 'اكتب بريداً إلكترونياً صحيحاً' };
  try {
    const r = await sbFetch('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: { email, create_user: true } });
    if (r.status === 429) return { ok: false, msg: 'طلبات كثيرة. انتظر دقيقة ثم حاول.' };
    if (!r.ok) return { ok: false, msg: 'تعذّر إرسال الكود (' + r.status + ')' };
    sync.otpSent = email; return { ok: true };
  } catch (e) { return { ok: false, msg: 'لا يوجد اتصال بالإنترنت' }; }
}
async function verifyCode(email, code) {
  code = String(code || '').replace(/\s/g, '');
  if (!/^\d{6,10}$/.test(code)) return { ok: false, msg: 'الكود من 6 إلى 10 أرقام' };
  try {
    const r = await sbFetch('/auth/v1/verify', { method: 'POST', body: { type: 'email', email, token: code } });
    if (!r.ok) return { ok: false, msg: 'الكود غير صحيح أو انتهت صلاحيته' };
    setSession(await r.json()); sync.otpSent = ''; setSync('idle'); schedulePull(true); return { ok: true };
  } catch (e) { return { ok: false, msg: 'تعذّر التحقق. تأكد من الاتصال.' }; }
}
function readMagicLink() { // #access_token=...&refresh_token=... after clicking the email link
  const h = location.hash; if (!h || !h.includes('access_token=')) return false;
  const q = new URLSearchParams(h.slice(1)); const at = q.get('access_token'), rt = q.get('refresh_token');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  if (!at || !rt) return false;
  try { const p = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); setSession({ access_token: at, refresh_token: rt, expires_at: +q.get('expires_at') || p.exp, user: { id: p.sub, email: p.email } }); return true; } catch (e) { return false; }
}
async function signOut() {
  const a = auth; auth = null; S.meta.synced = {}; syncMeta = { lastPull: '' }; authSave(); setSync('local');
  if (a) { try { await sbFetch('/auth/v1/logout', { method: 'POST' }, a.access_token); } catch (e) { } }
}
async function deleteCloud() {
  const tok = await ensureToken();
  const r = await sbFetch('/rest/v1/gymos_records?user_id=eq.' + encodeURIComponent(auth.user.id), { method: 'DELETE' }, tok);
  if (!r.ok) throw new Error('delete ' + r.status);
}
/* ---------- push / pull ---------- */
const toIso = ms => new Date(ms).toISOString();
function rowsFor(keys, recs) {
  return keys.map(key => { const dead = !!S.meta.dead[key]; return { key, data: dead ? null : recs[key], deleted: dead, schema: SCHEMA, updated_at: toIso(S.meta.ts[key] || Date.now()) }; });
}
async function pushDirty(tok, useKeepalive) {
  const recs = recordsOf(S), keys = [...new Set([...Object.keys(recs), ...Object.keys(S.meta.dead)])].filter(k => isDirty(S.meta, k));
  if (!keys.length) return 0;
  for (let i = 0; i < keys.length; i += 100) {
    const chunk = keys.slice(i, i + 100), rows = rowsFor(chunk, recs);
    const body = JSON.stringify(rows);
    const r = await sbFetch('/rest/v1/gymos_records?on_conflict=user_id,key&select=key,updated_at', { method: 'POST', body, headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, keepalive: !!useKeepalive && body.length < 60000 }, tok);
    if (!r.ok) throw Object.assign(new Error('push ' + r.status), { status: r.status, body: await r.text().catch(() => '') });
    if (useKeepalive) break; /* fire-and-forget: response unreadable, so records stay dirty and are re-sent (idempotent) on the next sync */
    /* the server ignores a row that is older than the cloud copy (last-write-wins guard); only rows it accepted count as synced, the rest stay dirty so the next pull can report a conflict instead of losing them */
    const acc = await r.json().catch(() => null); if (!Array.isArray(acc)) { for (const k of chunk) S.meta.synced[k] = S.meta.ts[k] || 0; continue; }
    const ok = new Set(acc.map(x => x.key)); for (const k of chunk) if (ok.has(k)) S.meta.synced[k] = S.meta.ts[k] || 0; else sync.rejected = true;
  }
  return keys.length;
}
async function pullRemote(tok) {
  let rows = [], from = syncMeta.lastPull || '';
  for (let page = 0; page < 20; page++) {
    const q = '/rest/v1/gymos_records?select=key,data,deleted,schema,updated_at,synced_at&order=synced_at.asc&limit=1000' + (from ? '&synced_at=gt.' + encodeURIComponent(from) : '');
    const r = await sbFetch(q, {}, tok);
    if (!r.ok) throw Object.assign(new Error('pull ' + r.status), { status: r.status, body: await r.text().catch(() => '') });
    const got = await r.json(); if (!Array.isArray(got)) throw new Error('bad response');
    rows = rows.concat(got); if (got.length < 1000) break; from = got[got.length - 1].synced_at;
  }
  return rows;
}
function validRow(r) { return r && typeof r.key === 'string' && r.key.length < 90 && /^(profile|settings|grocery|freeze|prs|custom|plan|day:\d{4}-\d{2}-\d{2}|arch:\d{4}-\d{2}-\d{2}|hist:[\w-]{1,40}|body:\d{4}-\d{2}-\d{2})$/.test(r.key) && (r.deleted === true || (r.data && typeof r.data === 'object')) && !isNaN(Date.parse(r.updated_at)); }
async function syncOnce(opts = {}) {
  if (!signedIn()) return;
  if (sync.busy) { sync.again = true; return; }
  if (!navigator.onLine) { setSync('offline'); return; }
  if (sync.retryAt > Date.now() && !opts.force) return;
  sync.busy = true; setSync('syncing');
  try {
    const tok = await ensureToken();
    touchMeta(S.meta, recordsOf(S), Date.now(), !!S.profile.done);
    const remote = await pullRemote(tok);
    const rows = remote.filter(validRow).map(r => ({ key: r.key, data: r.data, deleted: !!r.deleted, ts: Date.parse(r.updated_at), schema: r.schema || 1 })).filter(r => r.schema <= SCHEMA);
    const maxSynced = remote.length ? remote[remote.length - 1].synced_at : '';
    const plan = planMerge(S.meta, recordsOf(S), rows);
    if (plan.apply.length) applyRemote(plan.apply, plan.conflicts);
    if (maxSynced) syncMeta.lastPull = maxSynced;
    await pushDirty(tok, false);
    if (sync.rejected) { sync.rejected = false; sync.again = true; }
    sync.last = Date.now(); syncMeta.last = sync.last; sync.retryAt = 0; authSave();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    setSync('idle');
    if (plan.apply.length) { rerenderSoft(); toast('تم تحديث بياناتك من السحابة' + (plan.conflicts.length ? ' (حُفظت نسختك المختلفة في الإعدادات > الحساب)' : '')); }
  } catch (e) {
    if (e.code === 'expired' || e.code === 'noauth') { /* state already set */ }
    else if (e.status === 404 || /PGRST205|42P01/.test(e.body || '')) { sync.retryAt = Date.now() + 10 * 60000; setSync('unconfigured'); }
    else if (e.name === 'AbortError' || e instanceof TypeError) { sync.retryAt = Date.now() + 30000; setSync('offline'); }
    else if (e.status === 401 || e.status === 403) { setSync('error', 'غير مصرّح (' + e.status + ')'); sync.retryAt = Date.now() + 60000; }
    else { sync.retryAt = Date.now() + 60000; setSync('error', 'تعذّرت المزامنة، سنعيد المحاولة'); }
  } finally { sync.busy = false; if (sync.again) { sync.again = false; scheduleSync(); } }
}
function applyRemote(accepted, conflicts) {
  const recs = overlay(recordsOf(S), accepted);
  const raw = stateFromRecords(recs, Object.assign({}, S, { schema: SCHEMA }));
  const next = normalize(raw); if (!next) return;
  next.session = S.session; next.ui = S.ui; next.lastDate = S.lastDate; next.meta = S.meta; next.backup = S.backup; next.conflicts = S.conflicts;
  for (const c of conflicts) next.conflicts.unshift({ key: c.key, at: Date.now(), loser: JSON.stringify(c.loser).slice(0, 20000) });
  next.conflicts = next.conflicts.slice(0, 20);
  S = next;
  const nr = recordsOf(S);
  for (const r of accepted) { S.meta.ts[r.key] = r.ts; S.meta.synced[r.key] = r.ts; if (r.deleted) { delete S.meta.h[r.key]; delete S.meta.dead[r.key]; } else S.meta.h[r.key] = hash53(JSON.stringify(nr[r.key])); }
  applyTheme(); rollover(true);
}
function rerenderSoft() { const su = $('#setup'); if (su && S.profile.done) su.remove(); if (!$('#scrim') && !$('#focus') && !document.activeElement?.matches?.('input,textarea,select')) render(); }
/* debounce: write to localStorage immediately (save()), push to the cloud ~1.5 s later */
function scheduleSync() { if (!signedIn()) return; clearTimeout(sync.timer); sync.timer = setTimeout(() => syncOnce(), 1500); }
function schedulePull(force) { clearTimeout(sync.timer); sync.timer = setTimeout(() => syncOnce({ force }), force ? 50 : 800); }
/* last-chance flush when the tab is hidden/closed: fetch with keepalive survives page unload */
function flushNow() {
  if (!signedIn() || !auth.access_token || !navigator.onLine) return;
  try { touchMeta(S.meta, recordsOf(S), Date.now(), !!S.profile.done); if (auth.expires_at * 1000 - Date.now() < 30000) return; pushDirty(auth.access_token, true).then(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }).catch(() => { }); } catch (e) { }
}
/* gentle activity signal for the free Supabase plan: one tiny read of the public keepalive table */
async function pingSupabase() {
  const last = lsGet('hpos.v1.ping') || 0; if (Date.now() - last < 6 * 3600 * 1000 || !navigator.onLine) return;
  try { const r = await sbFetch('/rest/v1/keepalive?select=id&limit=1', {}); lsSet('hpos.v1.ping', Date.now() + (r.ok ? 0 : 24 * 3600 * 1000)); } catch (e) { }
}
function syncInit() {
  authLoad(); const magic = readMagicLink(); if (magic) { sync.state = 'idle'; }
  window.addEventListener('online', () => { if (signedIn()) schedulePull(true); /* pull first, then push: never push over newer cloud data blindly */ });
  window.addEventListener('offline', () => { if (signedIn()) setSync('offline'); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); else if (signedIn()) schedulePull(); });
  window.addEventListener('pagehide', flushNow);
  window.addEventListener('focus', () => { if (signedIn()) schedulePull(); });
  setInterval(() => { if (signedIn() && document.visibilityState === 'visible') syncOnce(); }, 45000);
  setTimeout(pingSupabase, 3000);
  if (signedIn()) schedulePull(true);
}
