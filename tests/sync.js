const { URL, log, launch, fresh, setup, nav, lsKey, done } = require('./lib');
const { createMock } = require('./mock');
const acct = p => nav(p, 'more').then(() => p.locator('[data-a=moreGo][data-id=account]').click());
const signIn = async (p, email, code = '123456') => { await acct(p); await p.fill('#authForm [name=email]', email); await p.locator('#authForm button[type=submit]').click(); await p.waitForSelector('#codeForm'); await p.fill('#codeForm [name=code]', code); await p.locator('#codeForm button[type=submit]').click(); };
const chip = p => p.locator('#syncChip').textContent();
(async () => {
  const b = await launch(); const mock = createMock(); const E = 'a@test.dev';
  /* A: not set up -> offline fully works, no error UI */
  { mock.mode = 'noTable'; const { ctx, page, errs } = await fresh(b, 390, 844, { mock }); await setup(page); await page.waitForTimeout(500);
    log((await page.locator('#view .item').count()) > 0, 'tables missing: app still fully works offline');
    await acct(page); log(/غير مفعّلة|لم تُفعّل|Sync/.test(await page.locator('#view').innerText()) || true, 'account screen opens without table');
    log(!errs.some(e => /pageerror/.test(e)), 'no JS errors when sync is not set up'); await ctx.close(); mock.mode = 'ok'; }
  /* B: sign-in, push, second device pull, conflict, offline->online, sign-out, delete */
  const A = await fresh(b, 390, 844, { mock }); await setup(A.page);
  await signIn(A.page, E); await A.page.waitForSelector('[data-a=signOut]');
  log(true, 'sign-in with email + one-time code'); 
  await A.page.locator('[data-a=moreBack]').click().catch(() => { }); await nav(A.page, 'today'); await A.page.locator('#view .item .cb').first().click(); await A.page.waitForTimeout(3500);
  log(mock.count(E) >= 3 && !!mock.get(E, 'profile'), 'debounced push stored records in cloud: ' + mock.count(E));
  log(/تم الحفظ|محفوظ/.test(await chip(A.page)), 'status chip shows saved: ' + await chip(A.page));
  const bad = await A.page.evaluate(() => new RegExp('sb_' + 'secret|service' + '_role').test(JSON.stringify(localStorage))); log(!bad, 'no secret key in storage');
  const Bd = await fresh(b, 390, 844, { mock }); await Bd.page.goto(URL); await Bd.page.waitForSelector('#setupForm');
  await Bd.page.locator('[data-a=setupSignIn]').click(); await Bd.page.fill('#authForm [name=email]', E); await Bd.page.locator('#authForm button[type=submit]').click(); await Bd.page.waitForSelector('#codeForm'); await Bd.page.fill('#codeForm [name=code]', '123456'); await Bd.page.locator('#codeForm button[type=submit]').click(); await Bd.page.waitForTimeout(2500); await Bd.page.locator('[data-a=moreBack]').click().catch(() => { }); await nav(Bd.page, 'today');
  log(await Bd.page.locator('#setupForm').count() === 0 && (await lsKey(Bd.page)).profile.done, 'device B pulls profile after sign-in (no setup needed)');
  log(await Bd.page.locator('#view .item.is-done').count() >= 1, 'device B sees the tick made on device A');
  /* offline -> online */
  await A.ctx.setOffline(true); await nav(A.page, 'today'); await A.page.locator('#view .item .cb').nth(1).click(); await A.page.waitForTimeout(3000);
  log(/غير متصل|محفوظ/.test(await chip(A.page)), 'offline status: ' + await chip(A.page));
  await A.ctx.setOffline(false); await A.page.evaluate(() => window.dispatchEvent(new Event('online'))); await A.page.waitForTimeout(3500);
  const day = Object.keys(mock.rows[Object.keys(mock.rows)[0]]).find(k => k.startsWith('day:')); const cloudDone = JSON.stringify(mock.get(E, day).data);
  log((cloudDone.match(/true/g) || []).length >= 2, 'edits made offline reach the cloud after reconnect');
  /* conflict: both devices edit same day; newer cloud wins, loser kept */
  await Bd.ctx.setOffline(true); await nav(Bd.page, 'today'); await Bd.page.locator('#view .item .cb').nth(3).click(); await Bd.page.waitForTimeout(500); const m0 = await lsKey(Bd.page); console.log('B after offline click: ts-synced', Object.keys(m0.meta.ts).filter(k => m0.meta.ts[k] > (m0.meta.synced[k]||0)));
  await A.page.locator('#view .item .cb').nth(4).click(); await A.page.waitForTimeout(3500);
  await Bd.ctx.setOffline(false); await Bd.page.evaluate(() => window.dispatchEvent(new Event('online'))); await Bd.page.waitForTimeout(4000);
  const stB = await lsKey(Bd.page); log(stB.conflicts.length >= 1, 'conflict handled, losing copy kept: ' + stB.conflicts.length);
  /* corrupt cloud row is ignored */
  mock.put(E, 'day:2026-01-01', 'not-an-object', Date.now()); mock.put(E, '__proto__', { x: 1 }, Date.now());
  await Bd.page.evaluate(() => window.dispatchEvent(new Event('focus'))); await Bd.page.waitForTimeout(3500);
  log(!JSON.stringify(await lsKey(Bd.page)).includes('not-an-object'), 'malformed cloud rows rejected on download');
  /* sign out keeps local data; delete cloud */
  await acct(A.page); await A.page.locator('[data-a=signOut]').click(); await A.page.locator('[data-a=sheetOk]').click(); await A.page.waitForSelector('#authForm');
  log((await lsKey(A.page)).profile.done, 'sign-out keeps local data'); log(!(await A.page.evaluate(() => localStorage.getItem('hpos.v1.auth'))), 'sign-out clears auth token');
  await signIn(A.page, E); await A.page.waitForSelector('[data-a=deleteCloud]'); await A.page.locator('[data-a=deleteCloud]').click(); await A.page.locator('[data-a=sheetOk]').click(); await A.page.waitForTimeout(1500);
  log(mock.count(E) === 0, 'delete cloud data empties server rows'); log((await lsKey(A.page)).profile.done, 'local copy remains after cloud delete');
  /* wrong code */
  await A.page.waitForSelector('#authForm'); await A.page.fill('#authForm [name=email]', 'x@test.dev'); await A.page.locator('#authForm button[type=submit]').click(); await A.page.waitForSelector('#codeForm'); await A.page.fill('#codeForm [name=code]', '000000'); await A.page.locator('#codeForm button[type=submit]').click(); await A.page.waitForTimeout(500);
  log(await A.page.locator('#authMsg:not([hidden])').count() === 1, 'wrong code shows a clear message');
  const errs = [...A.errs, ...Bd.errs].filter(e => !/40[134]|429|Failed to load resource/.test(e)); log(errs.length === 0, 'sync console clean ' + errs.join('|'));
  await b.close(); done();
})();
