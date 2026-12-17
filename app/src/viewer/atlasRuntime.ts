import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { asset } from '../lib/asset'
import type { AtlasCar } from '../cars'

export type ViewerStats = { tris: number; materials: number; textures: number; loadMs: number; firstReadyMs: number }

export type ViewPreset = { id: string; name: string; yaw: number; pitch: number; fov: number; dist: number }
export const ATLAS_PRESETS: ViewPreset[] = [
  { id: 'front34', name: '前斜', yaw: 38, pitch: 13, fov: 28, dist: 1.30 },
  { id: 'side', name: '侧面', yaw: 90, pitch: 5, fov: 27, dist: 1.44 },
  { id: 'rear34', name: '后斜', yaw: 142, pitch: 14, fov: 28, dist: 1.32 },
  { id: 'top', name: '俯视', yaw: 38, pitch: 58, fov: 27, dist: 1.40 },
]
export const DEFAULT_PRESET: ViewPreset = ATLAS_PRESETS[0]

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
/** Cache decoded GLB per file so late switching doesn't parse the same bytes again. */
const decoded = new Map<string, Promise<{ group: THREE.Group; bytes: number; parseMs: number }>>()

function loadDecoded(file: string, onProgress: (pct: number) => void): Promise<{ group: THREE.Group; bytes: number; parseMs: number; cached: boolean }> {
  const hit = decoded.get(file)
  if (hit) return hit.then((v) => ({ ...v, cached: true }))
  const p = new Promise<{ group: THREE.Group; bytes: number; parseMs: number }>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', asset(file))
    xhr.responseType = 'arraybuffer'
    xhr.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100))) }
    xhr.onerror = () => reject(new Error('网络错误'))
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) { reject(new Error('HTTP ' + xhr.status)); return }
      const buf = xhr.response as ArrayBuffer
      onProgress(99)
      const t0 = performance.now()
      loader.parse(buf, '', (g) => resolve({ group: g.scene, bytes: buf.byteLength, parseMs: Math.round(performance.now() - t0) }), (e) => reject(e))
    }
    xhr.send()
  })
  decoded.set(file, p)
  p.catch(() => decoded.delete(file))
  return p.then((v) => ({ ...v, cached: false }))
}

function countTris(root: THREE.Object3D) {
  let tris = 0
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3 })
  return Math.round(tris)
}

export type AtlasRuntime = ReturnType<typeof createAtlasRuntime>

export function createAtlasRuntime(el: HTMLDivElement, onStatus?: (s: { loaded?: boolean; error?: string }) => void) {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true })
  } catch (e) {
    onStatus?.({ error: 'WebGL 2 不可用' })
    throw e
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
  renderer.domElement.className = 'viewer-canvas'
  renderer.domElement.setAttribute('aria-label', '三维车模：拖动旋转，滚轮缩放')
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xe8e4dd)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.036)
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.78
  const hemi = new THREE.HemisphereLight(0xfffbf5, 0xaaa397, 0.62); scene.add(hemi)
  const key = new THREE.DirectionalLight(0xfff3e2, 2.15); key.castShadow = true
  key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 0.5; key.shadow.camera.far = 32
  key.shadow.camera.left = -6.5; key.shadow.camera.right = 6.5; key.shadow.camera.top = 7; key.shadow.camera.bottom = -6.5
  key.shadow.bias = -0.00035; key.shadow.normalBias = 0.03; key.shadow.radius = 4
  scene.add(key); scene.add(key.target)
  const rim = new THREE.DirectionalLight(0xe0ebff, 1.25); scene.add(rim)
  const fill = new THREE.DirectionalLight(0xffffff, 0.78); scene.add(fill)

  const camera = new THREE.PerspectiveCamera(28, 16 / 10, 0.05, 200)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(55, 64), new THREE.ShadowMaterial({ color: 0x342f2a, opacity: 0.2 }))
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = -0.004; scene.add(ground)
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d')!
    const g = x.createRadialGradient(100, 100, 6, 100, 100, 96); g.addColorStop(0, 'rgba(36,30,24,.5)'); g.addColorStop(0.5, 'rgba(36,30,24,.22)'); g.addColorStop(1, 'rgba(36,30,24,0)')
    x.fillStyle = g; x.fillRect(0, 0, 200, 200); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  })()
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9, toneMapped: false }))
  blob.rotation.x = -Math.PI / 2; blob.position.y = -0.002; scene.add(blob)

  let pivot: THREE.Group | null = null
  let currentId: string | null = null
  let bounds = { L: 4.5, H: 1.6, W: 2.0, minY: 0, cx: 0, cy: 0.7, cz: 0 }
  let yaw = DEFAULT_PRESET.yaw, pitch = DEFAULT_PRESET.pitch, fov = DEFAULT_PRESET.fov, zoom = 1
  let targetYaw = yaw, targetPitch = pitch, targetZoom = 1, targetFov: number = fov
  let presetDist = DEFAULT_PRESET.dist
  let auto = true, dragging = false, lastX = 0, lastY = 0, dead = false, raf = 0, dirty = true

  const target = new THREE.Vector3(), fwd = new THREE.Vector3()
  function applyCamera() {
    const { L, H, cx, cy, cz, minY } = bounds
    const theta = (yaw * Math.PI) / 180, phi = (pitch * Math.PI) / 180
    target.set(cx, minY + H * 0.46, cz)
    const dist = (L * 1.46 + 1.15) * presetDist * zoom
    camera.position.set(target.x - Math.cos(theta) * Math.cos(phi) * dist, target.y + Math.sin(phi) * dist, target.z + Math.sin(theta) * Math.cos(phi) * dist)
    camera.fov = fov; camera.aspect = el.clientWidth / Math.max(1, el.clientHeight); camera.near = Math.max(0.02, dist / 170); camera.far = dist * 28
    camera.updateProjectionMatrix(); camera.lookAt(target)
    key.position.set(target.x - L * 0.95, minY + Math.max(7, H * 4), target.z + L * 1.05); key.target.position.copy(target); key.target.updateMatrixWorld()
    rim.position.set(target.x + L * 1.1, minY + H * 3.2, target.z - L * 1.0)
    fill.position.set(target.x + 1.5, minY + H * 2, target.z + L * 1.6)
    key.updateMatrixWorld()
  }
  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true
  }
  const ro = new ResizeObserver(resize); ro.observe(el)
  resize()

  function loop() {
    if (dead) return
    raf = requestAnimationFrame(loop)
    if (auto && !dragging) targetYaw += 0.10
    const dy = targetYaw - yaw, dp = targetPitch - pitch, dz = targetZoom - zoom, df = targetFov - fov
    if (Math.abs(dy) + Math.abs(dp) + Math.abs(dz) + Math.abs(df) > 0.001) {
      yaw += dy * 0.16; pitch += dp * 0.16; zoom += dz * 0.16; fov += df * 0.16
      applyCamera(); dirty = true
    }
    if (dirty) { renderer.render(scene, camera); dirty = false }
  }
  resize(); applyCamera(); dirty = true; raf = requestAnimationFrame(loop)

  const pd = (e: PointerEvent) => { if (!currentId) return; dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing' }
  const pm = (e: PointerEvent) => { if (!dragging) return; targetYaw -= (e.clientX - lastX) * 0.33; targetPitch = Math.max(-2, Math.min(72, targetPitch + (e.clientY - lastY) * 0.27)); lastX = e.clientX; lastY = e.clientY; auto = false }
  const pu = (e: PointerEvent) => { if (!dragging) return; dragging = false; try { renderer.domElement.releasePointerCapture(e.pointerId) } catch { /* */ } renderer.domElement.style.cursor = 'grab' }
  const wheel = (e: WheelEvent) => { if (!currentId) return; e.preventDefault(); targetZoom = Math.max(0.5, Math.min(2.4, targetZoom * (1 + Math.sign(e.deltaY) * 0.085))); auto = false }
  const dbl = () => { setView(DEFAULT_PRESET) }
  renderer.domElement.addEventListener('pointerdown', pd); renderer.domElement.addEventListener('pointermove', pm); renderer.domElement.addEventListener('pointerup', pu); renderer.domElement.addEventListener('pointercancel', pu); renderer.domElement.addEventListener('wheel', wheel, { passive: false }); renderer.domElement.addEventListener('dblclick', dbl)

  function setView(v: { yaw: number; pitch: number; fov: number; dist: number }) {
    targetYaw = v.yaw; targetPitch = v.pitch; targetFov = v.fov; presetDist = v.dist; targetZoom = 1; auto = false
  }
  function setZoom(z: number) { targetZoom = z }
  function setAuto(v: boolean) { auto = v; dirty = true }
  function takeShot(name: string) {
    if (!currentId) return
    renderer.render(scene, camera)
    renderer.domElement.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `GARAGE1217-atlas-${name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }, 'image/png')
  }
  function disposePivot() {
    if (!pivot) return
    scene.remove(pivot)
    pivot.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      mats.forEach((mat) => {
        if (!mat) return
        for (const k of Object.keys(mat)) { const v = (mat as unknown as Record<string, unknown>)[k]; if (v && typeof v === 'object' && (v as { isTexture?: boolean }).isTexture) { /* textures are shared with decoded cache; keep alive */ } }
      })
    })
    pivot = null; currentId = null
  }

  async function load(car: AtlasCar, onProgress: (pct: number) => void): Promise<ViewerStats & { cached: boolean; parseMs: number; bytes: number }> {
    const { group, bytes, parseMs, cached } = await loadDecoded(car.file, onProgress)
    if (dead) throw new Error('viewer disposed')
    disposePivot()
    const p = new THREE.Group(); p.add(group)
    // rotate model for consistent studio yaw (already baked for most, kept for future)
    group.rotation.y = 0
    p.userData.id = car.id
    scene.add(p)
    p.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(p)
    const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3())
    bounds = { L: Math.max(size.x, size.z), H: Math.max(size.y, 0.6), W: Math.min(size.x, size.z), minY: box.min.y, cx: center.x, cy: center.y, cz: center.z }
    blob.position.set(center.x, box.min.y - 0.002, center.z)
    // Ground contact blob oriented with the default camera yaw (not the car): cheap grounded look.
    blob.rotation.z = -38 * Math.PI / 180; blob.scale.set(Math.max(size.x, size.z) * 1.04, Math.min(size.x, size.z) * 1.18, 1)
    let tris = 0, mats = new Set<string>(), tex = new Set<string>()
    group.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = true; m.receiveShadow = true
      m.frustumCulled = true
      const g = m.geometry; tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3
      const ms = Array.isArray(m.material) ? m.material : [m.material]
      for (const mat of ms) {
        if (!mat) continue
        mats.add(mat.name || mat.uuid)
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) { const t = (mat as unknown as Record<string, { uuid?: string }>)[k]; if (t && t.uuid) tex.add(t.uuid) }
      }
    })
    pivot = p; currentId = car.id
    // make sure the car faces the intended way if a car requests a yaw
    if (car.yaw) { group.rotation.y = car.yaw; p.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(p); const s2 = b2.getSize(new THREE.Vector3()); const c2 = b2.getCenter(new THREE.Vector3()); bounds.L = Math.max(s2.x, s2.z); bounds.W = Math.min(s2.x, s2.z); bounds.H = Math.max(s2.y, 0.6); bounds.minY = b2.min.y; bounds.cx = c2.x; bounds.cy = c2.y; bounds.cz = c2.z; blob.position.set(c2.x, b2.min.y - 0.002, c2.z); blob.scale.set(bounds.L * 1.04, bounds.W * 1.18, 1) }
    dirty = true
    const state = carState()
    return { tris: Math.round(tris), materials: mats.size, textures: tex.size, loadMs: 0, firstReadyMs: 0, cached, parseMs, bytes }
  }
  function carState() { return { id: currentId, bounds, tris: 0 } }
  applyCamera()
  return {
    load, setView, setZoom, setAuto, takeShot, resize,
    getState: () => ({ id: currentId, yaw: targetYaw, pitch: targetPitch, zoom: targetZoom, auto, bounds }),
    dispose: () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', pd); renderer.domElement.removeEventListener('pointermove', pm); renderer.domElement.removeEventListener('pointerup', pu); renderer.domElement.removeEventListener('pointercancel', pu); renderer.domElement.removeEventListener('wheel', wheel); renderer.domElement.removeEventListener('dblclick', dbl)
      disposePivot()
      shadowTex.dispose(); envRT.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
