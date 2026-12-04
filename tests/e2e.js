const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const URL = process.env.URL || 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SIZES = [[360, 640], [390, 844], [768, 1024], [1440, 900]];
let fails = 0; const log = (ok, m) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });

async function fresh(browser, w, h, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, ...extra });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  return { ctx, page, errs };
}
async function setup(page) {
  await page.goto(URL); await page.waitForSelector('#setupForm');
  const f = page.locator('#setupForm');
  await f.locator('[name=age]').fill('25'); await f.locator('[name=height]').fill('175'); await f.locator('[name=weight]').fill('80');
  const g = f.locator('[name=goal]'); if (await g.count()) await g.fill('75');
  await f.locator('button[type=submit]').click(); await page.waitForSelector('#setupForm', { state: 'detached' });
}
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const TABS = ['today', 'meals', 'train', 'progress', 'review', 'settings'];

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  for (const [w, h] of SIZES) {
    const { ctx, page, errs } = await fresh(browser, w, h);
    await setup(page);
    for (const t of TABS) {
      await page.locator(`[data-nav=${t}]:visible`).first().click(); await page.waitForTimeout(80);
      const o = await overflow(page); log(o <= 0, `${w}x${h} ${t}: no horizontal overflow (${o})`);
      await page.screenshot({ path: path.join(SHOTS, `${w}-${t}.png`), fullPage: false });
    }
    // sub-tabs
    for (const [tab, subs] of [['meals', ['recipes', 'shop']], ['progress', ['body', 'archive']], ['review', ['guide']]]) {
      await page.locator(`[data-nav=${tab}]:visible`).first().click();
      for (const s of subs) { await page.locator(`[data-a=${tab === 'meals' ? 'msub' : tab === 'progress' ? 'psub' : 'rsub'}][data-id=${s}]`).click(); const o = await overflow(page); log(o <= 0, `${w}x${h} ${tab}/${s}: no overflow (${o})`); }
    }
    log(errs.length === 0, `${w}x${h} console clean ${errs.join(' | ')}`);
    await ctx.close();
  }
  // functional tests at 390x844
  {
    const { ctx, page, errs } = await fresh(browser, 390, 844);
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await setup(page);
    // tick an item, reload, persist
    const first = page.locator('#view .item .cb').first(); await first.click();
    const before = await page.locator('#view .item.is-done').count();
    await page.reload(); await page.waitForSelector('#view .item');
    const after = await page.locator('#view .item.is-done').count();
    log(before > 0 && before === after, `tick persists after reload (${before}->${after})`);
    // water
    const keyData = await page.evaluate(() => Object.keys(localStorage));
    log(keyData.length === 1 && keyData[0].startsWith('hpos'), 'single namespaced key ' + keyData);
    // rollover: advance to next day
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage)[0])); window.__k = Object.keys(s.days || {}); });
    await page.clock.setSystemTime(new Date(2026, 11, 5, 0, 5, 0)); await page.clock.runFor(20000); await page.waitForTimeout(100);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage)[0])));
    log(!!st.archive['2026-12-04'], 'rollover archived 2026-12-04: ' + Object.keys(st.archive));
    log(await page.locator('#view .item.is-done').count() === 0, 'new day starts clean');
    // archive view shows it
    await page.locator('[data-nav=progress]:visible').first().click(); await page.locator('[data-a=psub][data-id=archive]').click(); await page.locator('[data-a=afilter][data-id=all]').click();
    log(await page.locator('#psub tbody tr').count() >= 1, 'archive lists the archived day');
    // workout focus mode
    await page.locator('[data-nav=train]:visible').first().click(); await page.locator('[data-a=startWorkout]').first().click();
    await page.waitForSelector('#focus'); await page.locator('[data-a=fWarmGo]').first().click();
    await page.locator('#fW').fill('20'); await page.locator('#fR').fill('10'); await page.locator('[data-a=fDone]').click();
    log(await page.locator('#restT').count() === 1, 'rest timer shown after set');
    await page.reload(); await page.waitForSelector('#focus');
    log(await page.locator('#restT').count() === 1, 'focus mode resumes after reload');
    await page.locator('[data-a=fPause]').click(); await page.waitForSelector('#focus', { state: 'detached' });
    // export
    await page.locator('[data-nav=settings]:visible').first().click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a=export]').click()]);
    const file = path.join(SHOTS, 'backup.json'); await dl.saveAs(file);
    const exp = JSON.parse(fs.readFileSync(file, 'utf8')); log(exp.app === 'gym-os' && exp.data.profile.done, 'export JSON valid');
    // Clear all + undo
    await page.locator('[data-a=clearAll]').click(); await page.locator('[data-a=sheetOk]').click();
    await page.waitForSelector('#setupForm'); log(true, 'clear all -> setup shown');
    await page.locator('.toast [data-act], .toast button').first().click(); await page.waitForTimeout(150);
    log(await page.locator('#setupForm').count() === 0 && (await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage)[0])).profile.done)), 'undo restores data');
    // invalid import
    fs.writeFileSync(path.join(SHOTS, 'bad.json'), '{"hello":1}');
    await page.locator('[data-nav=settings]:visible').first().click();
    await page.setInputFiles('#importFile', path.join(SHOTS, 'bad.json')); await page.waitForTimeout(150);
    log((await page.locator('.toast').allTextContents()).join().includes('ليس نسخة'), 'invalid import rejected');
    // valid import
    await page.setInputFiles('#importFile', file); await page.locator('[data-a=sheetOk]').click(); await page.waitForTimeout(150);
    log((await page.locator('.toast').allTextContents()).join().includes('الاستيراد'), 'valid import accepted');
    // reset today
    await page.locator('[data-nav=today]:visible').first().click(); await page.locator('#view .item .cb').first().click();
    await page.locator('[data-nav=settings]:visible').first().click(); await page.locator('[data-a=resetToday]').click(); await page.locator('[data-a=sheetOk]').click();
    await page.locator('[data-nav=today]:visible').first().click(); log(await page.locator('#view .item.is-done').count() === 0, 'reset today clears ticks');
    // keyboard: tab reaches a nav button and enter activates
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); const foc = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? a.tagName + '.' + a.className : ''; }); log(!!foc, 'keyboard focus moves (' + foc + ')');
    // dark theme contrast sanity: toggle
    await page.locator('#themeBtn').click(); log(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'theme toggle -> dark');
    await page.screenshot({ path: path.join(SHOTS, 'dark-today.png') });
    log(errs.length === 0, 'functional console clean ' + errs.join(' | '));
    await ctx.close();
  }
  // blocked storage
  {
    const { ctx, page, errs } = await fresh(browser, 390, 844);
    await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    await page.goto(URL); await page.waitForTimeout(300);
    log(await page.locator('#warn:not([hidden])').count() === 1, 'blocked storage shows warning');
    await ctx.close();
  }
  await browser.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
