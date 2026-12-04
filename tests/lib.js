const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const { createMock } = require('./mock');
const URL = process.env.URL || 'file:///' + path.resolve(__dirname, '..', 'index.html').split(path.sep).join('/');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const log = (ok, m) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
const launch = () => chromium.launch({ executablePath: CHROME, headless: true });
async function fresh(browser, w, h, extra = {}) {
  const mockOpt = extra.mock; const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, acceptDownloads: true }, Object.assign({}, extra, { mock: undefined })));
  const mock = mockOpt || createMock(); await mock.attach(ctx);
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  return { ctx, page, errs, mock };
}
async function setup(page, url) {
  await page.goto(url || URL); await page.waitForSelector('#setupForm');
  const f = page.locator('#setupForm');
  await f.locator('[name=age]').fill('25'); await f.locator('[name=height]').fill('175'); await f.locator('[name=weight]').fill('80');
  const g = f.locator('[name=goal]'); if (await g.count()) await g.fill('75');
  await f.locator('button[type=submit]').click(); await page.waitForSelector('#setupForm', { state: 'detached' });
}
const nav = (page, t) => page.locator(`[data-nav=${t}]:visible`).first().click();
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const lsKey = p => p.evaluate(() => JSON.parse(localStorage.getItem('hpos.v1')));
const done = async (n) => { console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0); };
module.exports = { chromium, path, fs, URL, SHOTS, log, launch, fresh, setup, nav, overflow, lsKey, done, getFails: () => fails };
