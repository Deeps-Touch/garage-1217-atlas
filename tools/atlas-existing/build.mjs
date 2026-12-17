// Atlas optimiser: static original-paint cars only. Input sources are read-only
// (main site GLBs / unpacked original downloads); outputs go into the independent atlas.
//
// Usage: node build.mjs existing-all | extras-all | <id> ...
// Override with env ATLAS_JOBS to restrict ids.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, textureCompress, meshopt, weld, simplify, dedup, flatten, clearNodeTransform, join } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..', '..')
const APP = path.join(ROOT, 'app')
const EXTRAS_SRC = path.join(ROOT, 'assets-src', 'extras')
const OUT_CARS = path.join(APP, 'public', 'models', 'cars')
const OUT_EXTRAS = path.join(APP, 'public', 'models', 'extras')
// Path to the separate main-site project's public/models (read-only source). Override with ATLAS_OLD_MODELS.
const OLD = process.env.ATLAS_OLD_MODELS || path.resolve(ROOT, '..', '..', '1217_车库与赛道实验室', 'app', 'public', 'models')
const WORK = path.join(here, 'work')
for (const d of [OUT_CARS, OUT_EXTRAS, WORK]) fs.mkdirSync(d, { recursive: true })
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
await MeshoptEncoder.ready; await MeshoptDecoder.ready
if (MeshoptSimplifier) await MeshoptSimplifier.ready

// ratio = vertex keep ratio for simplify; maxTex & quality for WebP.
export const CONFIG = {
  // existing 6 from the main atlas (static original paint)
  'huajing': { src: OLD + '/hj/car-mobile.glb', group: 'cars', name: '华境 S', ratio: 0.82, error: 0.0005, maxTex: 1024, quality: 82, note: '1216 14b mobile GLB; only original white paint; no livery UVs loaded' },
  'aito-m9': { src: OLD + '/cars/aito-m9.glb', group: 'cars', name: '问界 M9', ratio: 0.15, error: 0.0012, maxTex: 768, quality: 74 },
  'aito-m7': { src: OLD + '/cars/aito-m7.glb', group: 'cars', name: '问界 M7', ratio: 0.36, error: 0.0012, maxTex: 1024, quality: 80 },
  'maextro-s800': { src: OLD + '/cars/maextro-s800.glb', group: 'cars', name: '尊界 S800', ratio: 0.16, error: 0.0012, maxTex: 768, quality: 74 },
  'maextro-v800': { src: OLD + '/cars/maextro-v800.glb', group: 'cars', name: '尊界 V800', ratio: 0.14, error: 0.0012, maxTex: 768, quality: 72 },
  'xiaomi-yu7': { yawFix: -Math.PI / 2, src: OLD + '/cars/xiaomi-yu7.glb', group: 'cars', name: '小米 YU7', ratio: 0.30, error: 0.0012, maxTex: 1024, quality: 80 },
  // extras from the user's Sketchfab downloads (only original paint, no livery overlays)
  'xiaomi-su7-ultra': { yawFix: Math.PI / 2, src: EXTRAS_SRC + '/xiaomi-su7-ultra/source/xiaomi_su7_ultra_nurburgring.glb', group: 'extras', name: '小米 SU7 Ultra', ratio: 0.16, error: 0.002, maxTex: 768, quality: 72 },
  'xiaomi-skynomad': { src: EXTRAS_SRC + '/xiaomi-skynomad/source/Xiaomi_SkyNomad_N90_Explorer_2026_Owner_Build_Sketchfab.glb', group: 'extras', name: '小米 SkyNomad N90', ratio: 0.24, error: 0.0015, maxTex: 1024, quality: 78 },
  'lamborghini-aventador': { scaleFix: 102.0, src: EXTRAS_SRC + '/lamborghini-aventador/source/lamborghini_aventador_lp750-4_sv.glb', group: 'extras', name: '兰博基尼 Aventador SV', ratio: 0.38, error: 0.0015, maxTex: 1024, quality: 80 },
  'mercedes-s580': { scaleFix: 101.0, src: EXTRAS_SRC + '/mercedes-s580/source/2021_mercedes-benz_s-class_maybach.glb', group: 'extras', name: '梅赛德斯-迈巴赫 S 级', ratio: 0.45, error: 0.0015, maxTex: 1024, quality: 80 },
  'amg-w14': { yawFix: Math.PI, scaleFix: 1.0, src: EXTRAS_SRC + '/amg-w14/source/f1_2023_mercedes_amg_w14_e_performance_s1.glb', group: 'extras', name: '梅赛德斯-AMG W14', ratio: 0.38, error: 0.0015, maxTex: 1024, quality: 80 },
  'bmw-m4-widebody': { src: EXTRAS_SRC + '/bmw-m4-widebody/source/bmw_m4_modified_widebody_knitro_builds.glb', group: 'extras', name: '宝马 M4 宽体', ratio: 0.38, error: 0.0015, maxTex: 1024, quality: 80 },
  'porsche-992-gt3r': { scaleFix: 113.0, src: EXTRAS_SRC + '/porsche-992-gt3r/source/porsche_992_gt3_r.glb', group: 'extras', name: '保时捷 911 GT3 R', ratio: 0.28, error: 0.002, maxTex: 768, quality: 72 },
  'amg-gt3-redbull': { yawFix: Math.PI, src: EXTRAS_SRC + '/amg-gt3-redbull/source/mercedes_benz_amg_gt3_red_bull.glb', group: 'extras', name: 'AMG GT3 Red Bull', ratio: 0.25, error: 0.0015, maxTex: 1024, quality: 78 },
  'bmw-m4-gt3': { yawFix: Math.PI, src: EXTRAS_SRC + '/bmw-m4-gt3/source/bmw_m4_gt3_nic_glb/bmw_m4_gt3_nic.glb', group: 'extras', name: 'BMW M4 GT3', ratio: 0.28, error: 0.0015, maxTex: 1024, quality: 78 },
}

function argFiles() {
  return process.argv.slice(2).filter((s) => !s.startsWith('--'))
}
async function runOne(id, cfg) {
  const t0 = Date.now()
  const src = cfg.src
  const outDir = cfg.group === 'cars' ? OUT_CARS : OUT_EXTRAS
  const out = path.join(outDir, id + '.glb')
  if (!fs.existsSync(src)) { console.error('MISSING SRC', id, src); return false }
  console.log(`\n### ${id} <- ${path.basename(src)} (${(fs.statSync(src).size / 1048576).toFixed(1)} MB)`)
  let doc = await io.read(src)
  const root = doc.getRoot()
  for (const a of root.listAnimations()) a.dispose()
  for (const s of root.listSkins()) s.dispose()
  for (const n of (cfg.removeNodes || [])) {
    for (const x of root.listNodes().filter((n) => n.getName() === n || x === null)) void 0
  }
  if (cfg.removeNodes) for (const nn of cfg.removeNodes) { for (const n of root.listNodes()) if (n.getName() === nn) n.dispose() }
  await doc.transform(prune({ keepAttributes: true }))
  if (cfg.yawFix) { for (const n of root.listNodes()) { if (n.listParents().some((p) => p.propertyType === 'Scene')) { const r = n.getRotation(); const q = [r[0], r[1], r[2], r[3]]; const a = cfg.yawFix / 2, sy = Math.sin(a), cy = Math.cos(a); // q' = qy * q (rotate around parent Y)
        n.setRotation([cy * q[0] + sy * q[2], cy * q[1] + sy * q[3], -sy * q[0] + cy * q[2], -sy * q[1] + cy * q[3]]) } } console.log('  yawFix', +cfg.yawFix.toFixed(3)) }
  // Some Sketchfab GLBs are authored at 1/100 scale (bbox 0.02×0.05 units).
  // Normalise so the car is real-size in metres BEFORE simplification; the
  // factors were measured from each source's world bbox.
  if (cfg.scaleFix && cfg.scaleFix !== 1) {
    for (const n of root.listNodes()) { if (n.listParents().some((p) => p.propertyType === 'Scene')) { const s = n.getScale(); n.setScale([s[0] * cfg.scaleFix, s[1] * cfg.scaleFix, s[2] * cfg.scaleFix]) } }
    console.log('  normalised scale x' + cfg.scaleFix)
  }
  if (cfg.weld !== false) { try { await doc.transform(dedup(), weld({ tolerance: 0.00015 })) } catch (e) { console.log('  weld skipped', String(e).slice(0, 100)) } }
  // simplify vertices ratio + error guard
  if (cfg.ratio !== undefined) {
    try {
      await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: cfg.ratio, error: cfg.error || 0.001 }))
      console.log('  simplified target ratio', cfg.ratio)
    } catch (e) { console.error('  simplify failed', String(e).slice(0, 200)) }
  }
  // Optimise textures: normal maps lossless, other maps lossy WebP capped at maxTex.
  const maxTex = cfg.maxTex || 1024
  let normals = 0
  for (const m of root.listMaterials()) if (m.getNormalTexture()) normals++
  try {
    if (normals) await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [maxTex, maxTex], lossless: true, effort: 4, slots: /^normalTexture$/ }))
    await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [maxTex, maxTex], quality: cfg.quality || 80, effort: 5, slots: /^(?!normalTexture$).*/ }))
  } catch (e) { console.error('  textureCompress failed', String(e).slice(0, 300)) }
  // final structural clean + compress
  await doc.transform(prune({ keepAttributes: true }))
  try { await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })) } catch (e) { console.error('  meshopt failed', String(e).slice(0, 300)) }
  await io.write(out, doc)
  // Count final triangles from document.
  let tris = 0, verts = 0
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    const idx = p.getIndices(); const pos = p.getAttribute('POSITION')
    if (idx) tris += idx.getCount() / 3; if (pos) verts += pos.getCount()
  }
  const st = fs.statSync(out)
  console.log(`  wrote ${out} ${(st.size / 1048576).toFixed(2)} MB tris=${Math.round(tris)} verts=${verts} in ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  fs.writeFileSync(path.join(WORK, id + '.stats.json'), JSON.stringify({ id, bytes: st.size, tris: Math.round(tris), verts, sourceBytes: fs.statSync(src).size, ms: Date.now() - t0 }))
  return true
}

async function main() {
  const args = argFiles()
  let ids = []
  const SKIP = ['bmw-m4-widebody','amg-gt3-redbull','bmw-m4-gt3']
  if (args.includes('existing-all')) ids = Object.keys(CONFIG).filter((k) => CONFIG[k].group === 'cars')
  else if (args.includes('extras-all')) ids = Object.keys(CONFIG).filter((k) => CONFIG[k].group === 'extras' && !SKIP.includes(k))
  else ids = args
  if (process.env.ATLAS_JOBS) ids = ids.filter((id) => process.env.ATLAS_JOBS.split(',').includes(id))
  if (process.env.ATLAS_ONLY) ids = process.env.ATLAS_ONLY.split(',')
  for (const id of ids) {
    const cfg = CONFIG[id]
    if (!cfg) { console.error('unknown id', id); continue }
    try { await runOne(id, cfg) } catch (e) { console.error('FAILED', id, e) }
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
