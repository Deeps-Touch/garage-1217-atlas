// Atlas smoke: first paint does NOT fetch inactive car GLBs; select car lazily; verify native controls.
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'shots'); fs.mkdirSync(OUT, { recursive: true })
const BASE = process.env.APP_URL || 'http://127.0.0.1:7336'
const viewport = { width: +(process.env.VW || 1440), height: +(process.env.VH || 980) }
async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required'] })
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const errs = []; const requests = []
  page.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); console.log('ERR>', m.text().slice(0, 220)) } })
  page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERR>', e.message.slice(0, 300)) })
  page.on('request', (r) => requests.push(r.url()))
  const shot = async (n) => { await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n) }
  const prefix = process.env.SHOT_PREFIX || 'atlas'
  const t0 = Date.now()
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
  await shot(prefix + '-loading')
  const glbsAtLoad = requests.filter((u) => u.endsWith('.glb'))
  console.log('on first paint, GLB requests:', glbsAtLoad.length, glbsAtLoad.map((u) => u.split('/').pop()).join(','))
  const ok = await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 90000 }).then(() => true).catch(() => false)
  console.log('initial 3d ready?', ok, 'wallMs', Date.now() - t0)
  await page.waitForTimeout(700)
  await shot(prefix + '-hub')
  console.log('cards', await page.locator('.rail-card').count(), 'cats', await page.locator('.cat').count())
  if (ok) {
    // preset side
    await page.locator('.stage-actions button', { hasText: '侧面' }).click(); await page.waitForTimeout(900); await shot(prefix + '-side')
    // drag rotate
    const box = await page.locator('.viewer-host canvas').boundingBox()
    if (box) { await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.48, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500) }
    console.log('after drag', JSON.stringify(await page.evaluate(() => window.__atlas.getState())))
  }
  if (process.env.CYCLE === '1' || !ok) {
    // visit a range of cars: each should finish loading
    const ids = ['aito-m9', 'xiaomi-yu7', 'xiaomi-skynomad', 'lamborghini-aventador', 'mercedes-s580', 'amg-w14', 'porsche-992-gt3r', 'maextro-v800', 'xiaomi-su7-ultra', 'aito-m7', 'maextro-s800', 'huajing']
    for (const id of ids) {
      const before = requests.filter((u) => u.endsWith('.glb')).length
      await page.goto(BASE + '/?car=' + id, { waitUntil: 'domcontentloaded' })
      const t = Date.now()
      const good = await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 60000 }).then(() => true).catch(() => false)
      await page.waitForTimeout(250)
      const info = await page.evaluate(() => ({ title: document.querySelector('.detail h1')?.textContent, state: window.__atlas?.getState().id }))
      console.log('car', id, good ? 'OK' : 'FAIL', (Date.now() - t) + 'ms', info.state === id ? '' : 'state=' + info.state)
      if (!good) await shot(prefix + '-fail-' + id)
    }
    await page.goto(BASE + '/?car=aito-m9', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 60000 }).catch(() => {})
    await page.waitForTimeout(900); await shot(prefix + '-aito-m9')
    await page.goto(BASE + '/?car=xiaomi-skynomad', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__atlas && window.__atlas.getState().id && !document.querySelector('.stage-loading'), null, { timeout: 60000 }).catch(() => {})
    await page.waitForTimeout(900); await shot(prefix + '-xiaomi-skynomad')
  }
  console.log('errors', errs.length, JSON.stringify(errs.slice(0, 4)))
  fs.writeFileSync(path.join(OUT, prefix + '-console-errors.txt'), errs.join('\n') || 'NO ERRORS')
  await browser.close()
}
main().catch((e) => { console.error(e); process.exit(1) })
