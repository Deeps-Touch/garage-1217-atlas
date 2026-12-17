import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..', '..')
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
await MeshoptDecoder.ready
const ids = process.argv.slice(2)
for (const id of ids) {
  let p = path.join(ROOT, 'app', 'public', 'models', 'extras', id + '.glb')
  if (!fs.existsSync(p)) p = path.join(ROOT, 'app', 'public', 'models', 'cars', id + '.glb')
  const doc = await io.read(p); const root = doc.getRoot()
  const scenes = root.listScenes()
  console.log('\n===', id, 'scenes', scenes.length)
  for (const sc of scenes) {
    for (const n of sc.listChildren()) console.log(' root', JSON.stringify(n.getName()), 'T', n.getTranslation().map(v => +v.toFixed(3)), 'R', n.getRotation().map(v => +v.toFixed(3)), 'S', n.getScale().map(v => +v.toFixed(4)), 'children', n.listChildren().length)
  }
  let big = []
  for (const n of root.listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; let tri = 0; for (const p of mesh.listPrimitives()) { const idx = p.getIndices(); tri += idx ? idx.getCount() / 3 : p.getAttribute('POSITION').getCount() / 3 }; if (tri > 50000) big.push([n.getName(), Math.round(tri)]) }
  console.log(' big nodes', JSON.stringify(big.slice(0, 12)))
}
