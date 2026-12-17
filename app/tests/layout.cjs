// Atlas layout extras: full page capture, mobile capture, modal + category check, and cold latency samples.
const { chromium } = require('playwright-core')
const path = require('path'); const fs = require('fs')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'shots'); fs.mkdirSync(OUT, { recursive: true })
const BASE = process.env.APP_URL || 'http://127.0.0.1:7336'
const CHROME = process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
;(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
  // desktop full page + about modal + poster modal
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage(); const errs = []
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
  await page.goto(BASE + '/?car=aito-m9', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id === 'aito-m9' && !document.querySelector('.stage-loading'), null, { timeout: 60000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(OUT, 'atlas-full.png'), fullPage: true })
  await page.locator('.text-link', { hasText: '关于这份图鉴' }).click(); await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(OUT, 'atlas-about.png') })
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  await page.locator('.mini-poster').click(); await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(OUT, 'atlas-poster-modal.png') })
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  // categories + search
  await page.locator('.cat', { hasText: '赛车' }).click(); await page.waitForTimeout(150)
  console.log('race cards', await page.locator('.rail-card').count())
  await page.locator('.cat', { hasText: '全部' }).click()
  await page.locator('.rail-search input').fill('lambo'); await page.waitForTimeout(150)
  console.log('search lambo', await page.locator('.rail-card').count())
  await page.locator('.rail-search input').fill('')
  // keyboard cycle
  const before = await page.evaluate(() => window.__atlas.getState().id)
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300)
  console.log('ArrowRight', before, '->', await page.evaluate(() => window.__atlas.getState().id))
  await ctx.close()

  // mobile
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  const mp = await mctx.newPage(); const merrs = []
  mp.on('pageerror', (e) => merrs.push(e.message))
  await mp.goto(BASE + '/?car=xiaomi-su7-ultra', { waitUntil: 'domcontentloaded' })
  await mp.waitForFunction(() => window.__atlas && window.__atlas.getState().id === 'xiaomi-su7-ultra' && !document.querySelector('.stage-loading'), null, { timeout: 60000 }).catch(() => console.log('mobile load timeout'))
  await mp.waitForTimeout(600)
  await mp.screenshot({ path: path.join(OUT, 'atlas-mobile.png') })
  await mp.locator('.mobile-fab').click(); await mp.waitForTimeout(350)
  await mp.screenshot({ path: path.join(OUT, 'atlas-mobile-list.png') })
  console.log('mobile errors', merrs.length, merrs[0] || '')
  await mctx.close()
  console.log('desktop errors', errs.length, errs[0] || '')
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
