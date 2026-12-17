import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { flatten, prune } from '@gltf-transform/functions'
const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..', '..')
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
await MeshoptEncoder.ready; await MeshoptDecoder.ready
const ids = process.argv.slice(2)
for (const id of ids) {
  let p = path.join(ROOT, 'app', 'public', 'models', 'extras', id + '.glb')
  if (!fs.existsSync(p)) p = path.join(ROOT, 'app', 'public', 'models', 'cars', id + '.glb')
  const doc = await io.read(p); const root = doc.getRoot()
  const scenes = root.listScenes()
  // Unwrap Sketchfab file's axis-fix root chain by flattening scene transforms to nodes,
  // which makes gltf-transform/simplify see correct world transforms for our renderer.
  await doc.transform(flatten())
  await doc.transform(prune({ keepAttributes: true }))
  const out = path.join(ROOT, 'reports', 'audit', 'tmpflat-' + id + '.glb')
  await io.write(out, doc)
  console.log('flattened', id)
}
