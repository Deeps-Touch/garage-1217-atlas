// Compare what a first visit actually transfers: main garage vs atlas (headless real Chrome, same machine/network).
// Not a claim about public internet speed. Cold = new browser context with cache disabled, warm = new context with HTTP cache.
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'audit')
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
function summarise(reqs) {
  const by = {}; let total = 0
  for (const r of reqs) { let u; try { u = new URL(r.url) } catch { continue }; const k = u.pathname.endsWith('.glb') ? (u.pathname.includes('/models/') ? 'GLB models' : 'other GLB') : u.pathname.startsWith('/assets/') ? (u.pathname.endsWith('.js') ? 'JS' : u.pathname.endsWith('.css') ? 'CSS' : 'fonts') : u.pathname.startsWith('/posters') ? 'posters' : 'html/other'; by[k] = (by[k] || 0) + 1; total += r.sizes.responseBodySize > 0 ? r.sizes.responseBodySize : 0 }
  // request.sizes is only accurate after response finished/gc; use content-length header via response not trivial in FINISHED event. fallback CDP total transfer below if needed.
  return { by, total }
}
async function run(browser, url, label, useCache = false) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable')
  let dataLen = 0, encoded = 0, glbs = [], failed = []
  cdp.on('Network.loadingFinished', (e) => { dataLen += e.encodedDataLength || 0 })
  cdp.on('Network.responseReceived', (e) => { if (e.response.url.endsWith('.glb')) glbs.push({ url: e.response.url.split('/').pop(), size: e.response.encodedDataLength || 0, fromDiskCache: e.response.fromDiskCache, status: e.response.status }) })
  cdp.on('Network.loadingFailed', (e) => { if (e.type !== 'Ping' && e.type !== 'Other') failed.push(e.errorText) })
  const start = Date.now()
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  // wait for their respective ready states
  if (label === 'atlas') await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 90000 })
  else await page.waitForFunction(() => !!document.querySelector('canvas'), null, { timeout: 90000 }).catch(() => {})
  await page.waitForTimeout(4000)
  const elapsed = Date.now() - start
  const perf = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const res = performance.getEntriesByType('resource'); let transfer = 0; for (const r of res) transfer += r.transferSize || 0; return { domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), resCount: res.length, initialNavTransfer: n.transferSize, resourceTransfer: transfer } }).catch(() => ({}))
  const info = await page.evaluate(() => ({ title: document.title, canvases: document.querySelectorAll('canvas').length, canvasesMom: document.querySelectorAll('canvas').length })).catch(() => ({}))
  const shotName = `first-load-${label}-${Date.now()}.png`
  await page.screenshot({ path: path.join(OUT, shotName) })
  console.log(label, JSON.stringify({ elapsedMs: elapsed, glbs, perf, info, failed, shotName }))
  await ctx.close()
}
;(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
  const atlas = process.argv[2] || 'http://127.0.0.1:7336/'
  const main = process.argv[3] || 'https://deeps-touch.github.io/garage-1217/'
  // warm once each, then measure
  await run(browser, atlas, 'atlas-warmup'); await run(browser, main, 'main-warmup')
  const out = { at: new Date().toISOString(), atlasUrl: atlas, mainUrl: main, runs: [] }
  for (const [label, url] of [['atlas', atlas], ['main', main]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 } }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable')
    let encoded = 0; const glbs = []; const res = {}
    cdp.on('Network.loadingFinished', (e) => { encoded += e.encodedDataLength })
    cdp.on('Network.responseReceived', (e) => { const r = e.response; if (r.url.endsWith('.glb') || r.url.includes('.glb?')) glbs.push({ name: r.url.split('/').pop().split('?')[0], compressedBytes: r.encodedDataLength, transferBytes: r.headers['content-length'] ? Number(r.headers['content-length']) : null, cache: r.fromDiskCache }); let k = r.mimeType || 'other'; res[k] = (res[k] || 0) + 1 })
    const t = Date.now(); await page.goto(url, { waitUntil: 'domcontentloaded' })
    if (label === 'atlas') await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 90000 })
    else await page.waitForFunction(() => !!document.querySelector('canvas'), null, { timeout: 90000 }).catch(() => {})
    await page.waitForTimeout(5000)
    const wall = Date.now() - t
    const perf = await page.evaluate(() => { const rs = performance.getEntriesByType('resource'); return { resources: rs.length, transferSizeSum: rs.reduce((s, r) => s + (r.transferSize || 0), 0), decodedBodySizeSum: rs.reduce((s, r) => s + (r.decodedBodySize || 0), 0) } })
    console.log('RESULT', label, JSON.stringify({ wallMs: wall, cdpEncodedBytesAcrossAllResponses: encoded, glbs, resTypes: res, perf }))
    out.runs.push({ label, wallMs: wall, cdpEncodedBytes: encoded, glbs, resTypes: res, perf })
    await ctx.close()
  }
  fs.writeFileSync(path.join(OUT, 'first-load-benchmark.json'), JSON.stringify(out, null, 2))
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
