// Tiny studio server used only by the build tools to render QA/posters; never part of the site.
const http = require('http')
const fs = require('fs')
const path = require('path')
const ROOT = path.resolve(__dirname, '..', '..')
const DEPS = path.join(ROOT, 'tools', 'newcars', 'node_modules')
const MODELS = path.join(ROOT, 'app', 'public', 'models')
const POSTERS = path.join(ROOT, 'app', 'public', 'posters')
const PORT = Number(process.env.STUDIO_PORT || 8791)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.css': 'text/css' }
http.createServer((req, res) => {
  try {
    const u = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    let p
    if (u === '/' || u === '/studio.html') p = path.join(__dirname, 'studio.html')
    else if (u.startsWith('/deps/')) p = path.join(DEPS, u.slice(6))
    else if (u.startsWith('/models/')) p = path.join(MODELS, u.slice(8))
    else if (u.startsWith('/posters/')) p = path.join(POSTERS, u.slice(9))
    else { res.writeHead(404); return res.end('not found') }
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('not found') }
    res.writeHead(200, { 'Content-Type': types[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Content-Length': fs.statSync(p).size, 'Cache-Control': 'no-store' })
    fs.createReadStream(p).pipe(res)
  } catch (e) { res.writeHead(500); res.end(String(e)) }
}).listen(PORT, '127.0.0.1', () => console.log('studio server on', PORT))
