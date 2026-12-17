// Render one or many atlas GLBs in the studio page and save quick QA images + JSON metrics.
// node shot.cjs <file-relative-to-models> <out-name> [yaw] [pitch] [width] [height] [zoom] [modelYaw]
// env ATLAS_QA=1 => quick 900x600; default poster size 1280x800.
const path = require('path')
const fs = require('fs')
const { chromium } = require('playwright-core')
const ROOT = path.resolve(__dirname, '..', '..')
const OUT = path.join(ROOT, 'reports', 'audit', 'shots')
fs.mkdirSync(OUT, { recursive: true })
const PORT = process.env.STUDIO_PORT || 8791
const CHROME = [process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p))

async function main() {
  const args = process.argv.slice(2)
  const file = args[0], name = args[1]
  if (!file || !name) { console.error('usage: node shot.cjs <models-relative-file> <out-name> [yaw] [pitch] [w] [h] [zoom] [modelYaw] [bg]'); process.exit(1) }
  const yaw = args[2] || '38', pitch = args[3] || '13', w = Number(args[4] || 900), h = Number(args[5] || 600), zoom = args[6] || '1', modelYaw = args[7] || '0', bg = args[8] || 'light'
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  const logs = []
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text().slice(0, 260)) })
  page.on('pageerror', (e) => logs.push('pageerror: ' + String(e).slice(0, 300)))
  const url = `http://127.0.0.1:${PORT}/studio.html?file=${encodeURIComponent(file)}&yaw=${yaw}&pitch=${pitch}&zoom=${zoom}&modelYaw=${modelYaw}&bg=${bg}&wm=${process.env.ATLAS_QA ? '1' : '0'}&v=${Date.now()}`
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  const ok = await page.waitForFunction('window.__qaReady === true', null, { timeout: 240000 }).then(() => true).catch(() => false)
  const info = await page.evaluate('window.__qa').catch(() => ({ status: 'eval-failed' }))
  const outPath = path.join(OUT, name + (process.env.ATLAS_QA ? '-qa' : '') + '.png')
  await page.screenshot({ path: outPath })
  await browser.close()
  const rec = { file, name, ok, info, logs: logs.slice(0, 12) }
  fs.writeFileSync(path.join(OUT, name + (process.env.ATLAS_QA ? '-qa' : '') + '.json'), JSON.stringify(rec, null, 1))
  console.log(JSON.stringify({ name, status: info.status, tris: info.tris, mats: info.materials, tex: info.textures, missing: info.missing?.length, box: info.box?.size, logs: logs.slice(0, 3), err: info.errors?.[0]?.slice(0, 200) }))
}
main().catch((e) => { console.error(e); process.exit(1) })
