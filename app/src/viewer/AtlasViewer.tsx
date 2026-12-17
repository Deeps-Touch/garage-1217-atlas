import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import type { AtlasCar } from '../cars'
import { createAtlasRuntime, DEFAULT_PRESET, type AtlasRuntime, type ViewerStats } from './atlasRuntime'
export type { ViewerStats }
import type { ViewPreset } from './atlasRuntime'

type Props = {
  car: AtlasCar
  onLoaded: (s: ViewerStats & { bytes?: number; parseMs?: number; cached?: boolean }) => void
  onLoading: (pct: number | null) => void
  onError: (msg: string) => void
}

/** Thin React wrapper around a vanilla three.js runtime (keeps the heavy 3D work out of React renders). */
export function AtlasViewer({ car, onLoaded, onLoading, onError }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const rt = useRef<AtlasRuntime | null>(null)
  const latest = useRef({ car, onLoaded, onLoading, onError })
  latest.current = { car, onLoaded, onLoading, onError }
  const [error, setError] = useState('')
  const [posterUrl, setPosterUrl] = useState('')

  // create once
  useEffect(() => {
    let r: AtlasRuntime | null = null
    try {
      r = createAtlasRuntime(host.current!)
      rt.current = r
      ;(window as unknown as { __atlas?: unknown }).__atlas = r
    } catch (e) {
      setError('这台设备的浏览器无法开启 WebGL 2。左侧仍有每辆车的海报可看。')
      return
    }
    return () => { rt.current = null; r?.dispose() }
  }, [])

  // swap car
  useEffect(() => {
    const r = rt.current; if (!r) return
    let dead = false
    setError(''); setPosterUrl('')
    onLoading(0)
    const startedAt = performance.now()
    r.load(car, (p) => { if (!dead) onLoading(p) })
      .then((s) => { if (dead) return; onLoading(null); onLoaded({ ...s, firstReadyMs: Math.round(performance.now() - startedAt) }) })
      .catch((e) => { if (dead) return; setError('模型加载失败：' + (e?.message || e)); onLoading(null); onError(String(e?.message || e)) })
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car.id])

  return (
    <div className="viewer-wrap">
      <div ref={host} className="viewer-host" data-car={car.id} />
      {error && (
        <div className="viewer-fallback" role="alert">
          <img src={asset(`posters/${latest.current.car.id}.webp`)} alt={latest.current.car.name + ' 静态海报'} />
          <div><b>三维模型未能加载</b><p>{error}</p><span>上方为同一辆车的静态棚拍图，可继续浏览。</span></div>
        </div>
      )}
    </div>
  )
}

/** Imperative bridge so the page controls can call methods on the current runtime without re-rendering the canvas. */
export function useAtlasRuntime() {
  return useRef<AtlasRuntime | null>(null)
}
export { DEFAULT_PRESET }
export type { ViewPreset }
