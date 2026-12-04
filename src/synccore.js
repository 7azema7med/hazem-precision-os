/* =====================================================================
   SYNC CORE (pure: no DOM, no network, no storage) — unit-tested in tests/unit.js
   A "record" is one syncable unit of the state, with its own last-write timestamp:
     profile, settings, grocery, freeze, prs, custom, plan, day:<date>, arch:<date>, hist:<id>, body:<date>
   ===================================================================== */
const SYNC_SINGLETONS = ['profile', 'settings', 'grocery', 'freeze', 'prs', 'custom', 'plan'];
function recordsOf(s) {
  const r = {};
  for (const k of SYNC_SINGLETONS) r[k] = s[k];
  for (const k in s.days) r['day:' + k] = s.days[k];
  for (const k in s.archive) r['arch:' + k] = s.archive[k];
  for (const h of s.history) r['hist:' + h.id] = h;
  for (const b of s.body) r['body:' + b.date] = b;
  return r;
}
/* cyrb53: small, fast, non-cryptographic hash used only to detect "did this record change". */
function hash53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const newMeta = () => ({ ts: {}, h: {}, synced: {}, dead: {} });
/* Mark records whose content changed since last call with `now`; mark vanished records as tombstones.
   `track` false (setup not done): remember the hash but do not bump the timestamp, so blank defaults never overwrite real cloud data. */
function touchMeta(meta, recs, now, track) {
  const seen = new Set();
  for (const key in recs) {
    seen.add(key); const h = hash53(JSON.stringify(recs[key]));
    if (meta.h[key] !== h) { meta.h[key] = h; if (track || meta.dead[key]) { meta.ts[key] = now; } delete meta.dead[key]; }
  }
  if (track) for (const key in recs) if (!meta.ts[key]) meta.ts[key] = now;
  for (const key in meta.h) if (!seen.has(key)) { delete meta.h[key]; meta.dead[key] = now; meta.ts[key] = now; }
  return meta;
}
const isDirty = (meta, key) => (meta.ts[key] || 0) > (meta.synced[key] || 0);
/* remoteRows: [{key, data, deleted, ts(ms)}]. Returns what to apply locally, what to push, and conflicts (loser kept).
   Last-write-wins per record; when BOTH sides changed since the last sync, the loser's copy is returned in `conflicts` so nothing is lost silently. */
function planMerge(meta, recs, remoteRows) {
  const apply = [], conflicts = [], seen = new Set();
  for (const r of remoteRows) {
    seen.add(r.key);
    const L = meta.ts[r.key] || 0, dirty = isDirty(meta, r.key), exists = recs[r.key] !== undefined;
    if (r.ts > L) {
      apply.push(r);
      if (dirty && exists && !r.deleted && JSON.stringify(recs[r.key]) !== JSON.stringify(r.data)) conflicts.push({ key: r.key, kept: 'remote', loser: recs[r.key], ts: L });
    } else if (r.ts < L) { /* local newer: stays dirty, will be pushed */ }
    else meta.synced[r.key] = r.ts;
  }
  const push = [];
  for (const key of new Set([...Object.keys(recs), ...Object.keys(meta.dead)])) {
    if (!isDirty(meta, key)) continue;
    const row = remoteRows.find(x => x.key === key);
    if (row && row.ts >= (meta.ts[key] || 0)) continue; // remote wins (already in apply)
    push.push(key);
  }
  return { apply, push, conflicts };
}
/* Overlay accepted remote rows onto a records map (pure). */
function overlay(recs, rows) { const o = Object.assign({}, recs); for (const r of rows) { if (r.deleted) delete o[r.key]; else o[r.key] = r.data; } return o; }
/* Rebuild a raw (unsanitised) state object from a records map; caller runs normalize() on the result. */
function stateFromRecords(recs, base) {
  const s = Object.assign({}, base, { days: {}, archive: {}, history: [], body: [] });
  for (const k of SYNC_SINGLETONS) if (recs[k] !== undefined) s[k] = recs[k];
  for (const key in recs) {
    if (key.startsWith('day:')) s.days[key.slice(4)] = recs[key];
    else if (key.startsWith('arch:')) s.archive[key.slice(5)] = recs[key];
    else if (key.startsWith('hist:')) s.history.push(recs[key]);
    else if (key.startsWith('body:')) s.body.push(recs[key]);
  }
  s.history.sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id)); s.body.sort((a, b) => a.date.localeCompare(b.date));
  return s;
}
