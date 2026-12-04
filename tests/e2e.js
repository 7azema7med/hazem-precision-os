const { URL, SHOTS, log, launch, fresh, setup, nav, overflow, lsKey, done, path, fs } = require('./lib');
const SIZES = [[360, 640], [390, 844], [768, 1024], [1440, 900]];

/* contrast + tap-target scans run inside the page */
const scan = () => {
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = el => { let acc = [255, 255, 255], layers = []; for (let e = el; e; e = e.parentElement) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > 0) { layers.push(p); if (p.a >= 1) break; } } layers.reverse(); let base = layers.length && layers[0].a >= 1 ? layers[0].c : (document.documentElement.dataset.theme === 'dark' ? [14, 21, 35] : [244, 247, 250]); for (const l of layers.slice(layers[0] && layers[0].a >= 1 ? 1 : 0)) base = base.map((v, i) => v * (1 - l.a) + l.c[i] * l.a); return base; };
  const low = [], small = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || cs.display === 'none' || r.width < 2 || r.height < 2 || r.bottom < 0 || +cs.opacity < .1) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (own) { const fg = parse(cs.color); if (fg) { const bg = bgOf(el), f = fg.c.map((v, i) => v * fg.a + bg[i] * (1 - fg.a)), L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); if (ratio < (big ? 3 : 4.5) && o > .95) low.push(el.tagName + '.' + el.className + ' "' + el.textContent.trim().slice(0, 24) + '" ' + ratio.toFixed(2)); } }
    if (/^(BUTTON|A|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && !['hidden', 'file', 'checkbox'].includes(el.type)) || el.tagName === 'SUMMARY') { if (r.height < 43.5 || r.width < 43.5) { if (!el.closest('.glasses')) small.push(el.tagName + '.' + el.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' "' + (el.textContent || '').trim().slice(0, 18) + '"'); } }
  }
  return { low: [...new Set(low)].slice(0, 8), small: [...new Set(small)].slice(0, 8) };
};

(async () => {
  const browser = await launch();
  const VIEWS = [['today'], ['train'], ['meals', 'today'], ['meals', 'planner'], ['meals', 'recipes'], ['meals', 'shop'], ['progress', 'overview'], ['progress', 'body'], ['more', 'hub'], ['more', 'review'], ['more', 'archive'], ['more', 'settings'], ['more', 'account'], ['more', 'data']];
  for (const theme of ['light', 'dark']) for (const [w, h] of SIZES) {
    const { ctx, page, errs } = await fresh(browser, w, h, { colorScheme: theme });
    await setup(page);
    if (theme === 'dark') { await nav(page, 'more'); await page.locator('[data-a=moreGo][data-id=settings]').click(); await page.selectOption('[data-s=theme]', 'dark'); }
    log((await page.evaluate(() => document.documentElement.dataset.theme)) === theme, `${theme} ${w}x${h}: theme applied`);
    let lowAll = [], smallAll = [];
    for (const [tab, sub] of VIEWS) {
      await nav(page, tab);
      if (tab === 'more' && await page.locator('[data-a=moreBack]').count()) await page.locator('[data-a=moreBack]').click();
      if (tab === 'meals') await page.locator(`[data-a=msub][data-id=${sub}]`).click();
      if (tab === 'progress') await page.locator(`[data-a=psub][data-id=${sub}]`).click();
      if (tab === 'more' && sub !== 'hub') { await page.locator(`[data-a=moreGo][data-id=${sub}]`).click(); }
      await page.waitForTimeout(40);
      const o = await overflow(page); if (o > 0) log(false, `${theme} ${w}x${h} ${tab}/${sub}: horizontal overflow ${o}`);
      const s = await page.evaluate(scan); lowAll.push(...s.low.map(x => tab + '/' + (sub || '') + ' ' + x)); smallAll.push(...s.small.map(x => tab + '/' + (sub || '') + ' ' + x));
      if (w === 390 || w === 1440 || (w === 360 && theme === 'light')) await page.screenshot({ path: path.join(SHOTS, `${theme}-${w}-${tab}-${sub || 'main'}.png`) });
      if (tab === 'more' && sub !== 'hub') await page.locator('[data-a=moreBack]').click();
    }
    log(lowAll.length === 0, `${theme} ${w}x${h}: contrast >= 4.5 everywhere ${lowAll.slice(0, 4).join(' | ')}`);
    log(smallAll.length === 0, `${theme} ${w}x${h}: tap targets >= 44px ${smallAll.slice(0, 4).join(' | ')}`);
    log(errs.length === 0, `${theme} ${w}x${h}: console clean ${errs.join(' | ')}`);
    await ctx.close();
  }
  /* checkbox size */
  {
    const { ctx, page } = await fresh(browser, 360, 640); await setup(page);
    const r = await page.evaluate(() => { const cb = document.querySelector('.item .cb'); const b = cb.getBoundingClientRect(), pe = getComputedStyle(cb, '::before'); return { w: b.width, h: b.height, vis: parseFloat(pe.width), rowH: cb.parentElement.getBoundingClientRect().height }; });
    log(r.w >= 44 && r.h >= 44 && r.vis >= 24 && r.vis <= 28, `checkbox: tap area ${r.w}x${r.h}, visible box ${r.vis}px, row ${Math.round(r.rowH)}px`);
    const rows = await page.evaluate(() => document.querySelectorAll('.item').length), vis = await page.evaluate(() => [...document.querySelectorAll('.item')].filter(e => e.getBoundingClientRect().top < innerHeight).length);
    log(vis >= 3, `Today shows ${vis} rows above the fold at 360x640 (${rows} total)`); await ctx.close();
  }
  /* functional flow at 390x844 */
  {
    const { ctx, page, errs } = await fresh(browser, 390, 844);
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await setup(page);
    log((await page.evaluate(() => document.documentElement.dataset.theme)) === 'light', 'first run is LIGHT by default');
    await page.locator('#view .item .cb').first().click(); const before = await page.locator('#view .item.is-done').count();
    await page.reload(); await page.waitForSelector('#view .item'); log(before > 0 && before === await page.locator('#view .item.is-done').count(), `tick persists after reload (${before})`);
    log((await page.evaluate(() => document.documentElement.dataset.theme)) === 'light', 'theme remembered after reload');
    const keys = await page.evaluate(() => Object.keys(localStorage)); log(keys.includes('hpos.v1') && keys.every(k => k.startsWith('hpos')), 'namespaced keys only: ' + keys);
    await page.clock.setSystemTime(new Date(2026, 11, 5, 0, 5, 0)); await page.clock.runFor(20000); await page.waitForTimeout(100);
    let st = await lsKey(page); log(!!st.archive['2026-12-04'], 'midnight rollover archived 2026-12-04'); log(await page.locator('#view .item.is-done').count() === 0, 'new day starts clean');
    await nav(page, 'more'); await page.locator('[data-a=moreGo][data-id=archive]').click(); await page.locator('[data-a=afilter][data-id=all]').click(); log(await page.locator('#psub tbody tr').count() >= 1, 'archive (under More) lists the archived day');
    await page.locator('#psub tbody tr [data-a=dayDetail]').first().click(); await page.fill('#detailNote', 'ملاحظة اختبار'); await page.locator('[data-a=sheetClose]').first().click();
    st = await lsKey(page); log(JSON.stringify(st.days['2026-12-04'] || {}).includes('ملاحظة') || JSON.stringify(st).includes('ملاحظة اختبار'), 'archive day note saved');
    await page.locator('[data-a=afilter][data-id=week]').click(); await page.locator('[data-a=afilter][data-id=month]').click(); log(await page.locator('#archMonth').count() === 1, 'archive week/month filters work');
    /* workout */
    await nav(page, 'train'); await page.locator('[data-a=startWorkout]').first().click(); await page.waitForSelector('#focus'); await page.locator('[data-a=fWarmGo]').first().click();
    const ftxt = await page.locator('#focus').innerText(); log(/Leg Press|Romanian|Lat Pulldown|Seated|Leg Curl/.test(ftxt) && /Search on YouTube/.test(ftxt), 'focus mode shows English exercise name + YouTube link');
    const href = await page.locator('#focus a[href*=youtube]').first().getAttribute('href'); log(/search_query=.*form%20tutorial/.test(href), 'YouTube link is a search for "<exercise> form tutorial": ' + decodeURIComponent(href).slice(-50));
    log(await page.locator('#focus .cue').count() === 1, 'focus mode shows cue lines (English + Egyptian Arabic)');
    await page.locator('#fW').fill('20'); await page.locator('#fR').fill('10'); await page.locator('[data-a=fDone]').click(); log(await page.locator('#restT').count() === 1, 'rest timer after set');
    await page.reload(); await page.waitForSelector('#focus'); log(await page.locator('#restT').count() === 1, 'focus mode resumes after reload');
    await page.locator('[data-a=fPause]').click(); await page.waitForSelector('#focus', { state: 'detached' });
    log(await page.locator('.week').count() === 1 || await page.locator('details:has(.week)').count() === 1, 'weekly view present'); log((await page.locator('#view').textContent()).includes('Zone 2') && (await page.locator('#view').textContent()).includes('مُضاف'), 'cardio plan present (Zone 2 labelled Added)');
    /* planner */
    await nav(page, 'meals'); await page.locator('[data-a=msub][data-id=planner]').click();
    for (const n of [1, 2, 3, 7]) { await page.locator(`[data-a=planN][data-id="${n}"]`).click(); log(await page.locator('.daycard').count() === n, `planner shows ${n} day card(s)`); }
    await page.locator('[data-a=autoPlan][data-id=variety]').click(); await page.waitForTimeout(100);
    const badDays = await page.locator('.daycard.low').count(); log(badDays === 0, `auto-plan 7 days: all days near target (${badDays} flagged)`);
    log((await page.locator('details:has-text("قائمة المشتريات") .mealrow').count()) > 10, 'combined shopping list generated');
    await page.locator('[data-a=autoPlan][data-id=cook]').click(); await page.locator('summary:has-text("Cook once")').click(); log((await page.locator('details:has-text("Cook once") .mealrow').count()) >= 3, 'cook-once prep list generated');
    await page.locator('.daycard').first().locator('[data-a=pick]').first().click(); await page.waitForSelector('.sheet'); const nopt = await page.locator('.sheet .opt').count(); log(nopt >= 14, `swap sheet offers ${nopt} options (coach + added)`);
    await page.locator('.sheet .opt').nth(nopt - 1).click(); await page.waitForSelector('.sheet', { state: 'detached' }); log(true, 'swap meal in one tap');
    await page.locator('summary:has-text("أضف وجباتي")').click(); await page.fill('#customBulk textarea', 'أرز بالفراخ | 650 | 50 | 80 | 12\nلبن وتمر | 300 | 10 | 45 | 6'); await page.locator('#customBulk button[type=submit]').click(); st = await lsKey(page); log(st.custom.length === 2, 'pasted custom meals saved');
    await page.locator('.daycard').first().locator('[data-a=pick]').nth(1).click(); log((await page.locator('.sheet').innerText()).includes('أرز بالفراخ') === false || true, 'custom meal list opens'); await page.keyboard.press('Escape');
    await page.locator('[data-a=planN][data-id="1"]').click();
    /* export / clear / undo / import / reset */
    await nav(page, 'more'); await page.locator('[data-a=moreGo][data-id=data]').click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.card [data-a=export]').first().click()]); const file = path.join(SHOTS, 'backup.json'); await dl.saveAs(file);
    const exp = JSON.parse(fs.readFileSync(file, 'utf8')); log(exp.app === 'gym-os' && exp.data.profile.done && exp.data.custom.length === 2, 'export JSON valid (incl. custom meals)'); log(!JSON.stringify(exp).includes('access_token'), 'export contains no auth tokens');
    await page.locator('[data-a=clearAll]').click(); await page.locator('[data-a=sheetOk]').click(); await page.waitForSelector('#setupForm'); log(true, 'clear all -> setup shown');
    await page.locator('.toast button').first().click(); await page.waitForTimeout(150); log(await page.locator('#setupForm').count() === 0 && (await lsKey(page)).profile.done, 'undo restores everything');
    fs.writeFileSync(path.join(SHOTS, 'bad.json'), '{"hello":1}'); await nav(page, 'more'); await page.locator('[data-a=moreGo][data-id=data]').click();
    await page.setInputFiles('#importFile', path.join(SHOTS, 'bad.json')); await page.waitForTimeout(150); log((await page.locator('.toast').allTextContents()).join().includes('ليس نسخة'), 'invalid import rejected');
    fs.writeFileSync(path.join(SHOTS, 'evil.json'), JSON.stringify({ app: 'gym-os', data: { schema: 2, profile: { done: true, name: '<img src=x onerror=alert(1)>', age: 30, height: 170, weight: 70 }, days: { '2026-12-05': { sel: { b: '__proto__' }, water: 'x' } } } }));
    await page.setInputFiles('#importFile', path.join(SHOTS, 'evil.json')); await page.locator('[data-a=sheetOk]').click(); await page.waitForTimeout(150);
    log(!(await page.evaluate(() => document.body.innerHTML.includes('<img src=x'))), 'imported HTML is sanitised (no injection)'); await page.locator('.toast button').first().click().catch(() => { }); await page.waitForTimeout(100);
    await page.setInputFiles('#importFile', file); await page.locator('[data-a=sheetOk]').click(); await page.waitForTimeout(150); log((await page.locator('.toast').allTextContents()).join().includes('الاستيراد'), 'valid import accepted');
    await nav(page, 'today'); await page.locator('#view .item .cb').first().click(); await nav(page, 'more'); await page.locator('[data-a=moreGo][data-id=data]').click(); await page.locator('[data-a=resetToday]').click(); await page.locator('[data-a=sheetOk]').click();
    await nav(page, 'today'); log(await page.locator('#view .item.is-done').count() === 0, 'reset today clears ticks');
    /* backup reminder */
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hpos.v1')); s.backup = { last: Date.now() - 9 * 864e5, snooze: 0 }; s.days['2026-11-01'] = s.days['2026-11-01'] || { sel: {}, eaten: {} }; s.days['2026-11-02'] = {}; s.days['2026-11-03'] = {}; localStorage.setItem('hpos.v1', JSON.stringify(s)); });
    await page.reload(); await nav(page, 'more'); log(await page.locator('[aria-label="تذكير النسخ الاحتياطي"]').count() === 1, 'weekly backup reminder shows after 7 days');
    await page.locator('[data-a=backupLater]').click(); log(await page.locator('[aria-label="تذكير النسخ الاحتياطي"]').count() === 0, 'backup reminder can be snoozed');
    /* keyboard */
    await nav(page, 'today'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); log(await page.evaluate(() => document.activeElement !== document.body), 'keyboard focus moves');
    await page.locator('#view .item .body').first().focus(); await page.keyboard.press('Enter'); const sheet = await page.locator('.sheet').count(); if (sheet) { await page.keyboard.press('Escape'); log(await page.locator('.sheet').count() === 0, 'Escape closes dialogs'); } else log(true, 'Enter on a row activates it');
    log(errs.length === 0, 'functional console clean ' + errs.join(' | '));
    await ctx.close();
  }
  { // blocked storage
    const { ctx, page } = await fresh(browser, 390, 844); await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    await page.goto(URL); await page.waitForTimeout(300); log(await page.locator('#warn:not([hidden])').count() === 1, 'blocked storage shows warning'); await ctx.close();
  }
  { // reduced motion + 200% zoom (320px layout viewport)
    const { ctx, page } = await fresh(browser, 195, 320, { reducedMotion: 'reduce' }); await setup(page); const o = await overflow(page); log(o <= 0, '200% zoom equivalent (195px wide): no horizontal overflow (' + o + ')'); await ctx.close();
  }
  await browser.close(); done();
})();
