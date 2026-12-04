// In-memory fake of the Supabase endpoints the app uses (auth OTP + gymos_records with RLS-like per-user rows + keepalive).
const HOST = /krjrqxuokbzwmqalfszx\.supabase\.co/;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
function createMock() {
  const m = { mode: 'ok', rows: {}, log: [], clock: Date.now(), code: '123456', pings: 0, rateLimit: false };
  const uid = e => 'u-' + Buffer.from(e).toString('hex').slice(0, 12);
  const userOf = req => { const a = req.headers()['authorization'] || ''; const t = a.replace('Bearer ', ''); return t.startsWith('tok-') ? { email: t.slice(4), id: uid(t.slice(4)) } : null; };
  const session = e => ({ access_token: 'tok-' + e, refresh_token: 'ref-' + e, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid(e), email: e } });
  m.attach = async ctx => ctx.route(HOST, async route => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname, method = req.method();
    const out = (status, body, extra) => route.fulfill({ status, headers: Object.assign({ 'content-type': 'application/json' }, CORS, extra || {}), body: body === undefined ? '' : JSON.stringify(body) });
    m.log.push(method + ' ' + p + url.search.slice(0, 60));
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    let body = {}; try { body = JSON.parse(req.postData() || 'null') || {}; } catch (e) { }
    if (p === '/auth/v1/otp') { if (m.rateLimit) return out(429, { msg: 'rate' }); return out(200, {}); }
    if (p === '/auth/v1/verify') return body.token === m.code ? out(200, session(body.email)) : out(403, { msg: 'bad code' });
    if (p === '/auth/v1/token') { const e = String(body.refresh_token || '').replace('ref-', ''); return e ? out(200, session(e)) : out(400, {}); }
    if (p === '/auth/v1/logout') return out(204);
    if (p === '/rest/v1/keepalive') { m.pings++; return m.mode === 'noTable' ? out(404, { code: 'PGRST205', message: 'Could not find the table' }) : out(200, [{ id: 1 }]); }
    if (p === '/rest/v1/gymos_records') {
      if (m.mode === 'noTable') return out(404, { code: 'PGRST205', message: "Could not find the table 'public.gymos_records'" });
      const u = userOf(req); if (!u) return out(401, { message: 'JWT' });
      const mine = m.rows[u.id] = m.rows[u.id] || {};
      if (method === 'GET') { const gt = url.searchParams.get('synced_at'); let rows = Object.values(mine).sort((a, b) => a.synced_at.localeCompare(b.synced_at)); if (gt && gt.startsWith('gt.')) rows = rows.filter(r => r.synced_at > gt.slice(3)); return out(200, rows.slice(0, 1000)); }
      if (method === 'POST') { const list = Array.isArray(body) ? body : [body], acc = []; for (const r of list) { const old = mine[r.key]; if (old && new Date(r.updated_at) < new Date(old.updated_at)) continue; m.clock += 1000; mine[r.key] = Object.assign({}, r, { synced_at: new Date(m.clock).toISOString() }); acc.push({ key: r.key, updated_at: r.updated_at }); } return out(201, acc); }
      if (method === 'DELETE') { m.rows[u.id] = {}; return out(204); }
    }
    return out(404, { message: 'unmocked ' + p });
  });
  m.count = email => Object.keys(m.rows[uid(email)] || {}).length;
  m.get = (email, key) => (m.rows[uid(email)] || {})[key];
  m.put = (email, key, data, updatedMs) => { m.clock += 1000; (m.rows[uid(email)] = m.rows[uid(email)] || {})[key] = { key, data, deleted: false, schema: 2, updated_at: new Date(updatedMs).toISOString(), synced_at: new Date(m.clock).toISOString() }; };
  return m;
}
module.exports = { createMock };
