import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AtlasViewer, type ViewerStats } from './viewer/AtlasViewer'
import { ATLAS_PRESETS, DEFAULT_PRESET, type ViewPreset } from './viewer/atlasRuntime'
import { asset, cx } from './lib/asset'
import { atlas, byId, categories, type AtlasCar, type Category } from './cars'
import './style.css'

type Runtime = {
  setView: (v: { yaw: number; pitch: number; fov: number; dist: number }) => void
  setZoom: (z: number) => void
  setAuto: (v: boolean) => void
  takeShot: (name: string) => void
  getState: () => { id: string | null; yaw: number; pitch: number; zoom: number; auto: boolean }
}
type Loaded = ViewerStats & { bytes?: number; parseMs?: number; cached?: boolean }

function useQuery() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category>('全部')
  return { q, setQ, cat, setCat }
}

export default function App() {
  const params = new URLSearchParams(location.search)
  const initial = params.get('car')
  const [carId, setCarId] = useState<string>(initial && atlas.some((c) => c.id === initial) ? initial : 'huajing')
  const car = byId(carId)
  const { q, setQ, cat, setCat } = useQuery()
  const [loading, setLoading] = useState<number | null>(0)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState('')
  const [posterOpen, setPosterOpen] = useState<false | 'main' | 'side' | 'rear'>(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [preset, setPreset] = useState('front34')
  const [auto, setAuto] = useState(false)
  const [zoomLabel, setZoomLabel] = useState(100)
  const [toast, setToast] = useState('')
  const [mobileList, setMobileList] = useState(false)
  const toastTimer = useRef<number | undefined>(undefined)
  const rtRef = useRef<Runtime | null>(null)
  const prevId = useRef<string | null>(null)

  useEffect(() => {
    rtRef.current = (window as unknown as { __atlas?: Runtime }).__atlas || null
  })

  const notify = (m: string) => { setToast(m); window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 2800) }

  const selectCar = useCallback((id: string) => {
    if (id === carId) return
    setLoaded(null); setError(''); setPreset('front34'); setAuto(false); setZoomLabel(100); setPosterOpen(false)
    setCarId(id)
    try { const u = new URL(location.href); u.searchParams.set('car', id); history.replaceState(null, '', u.toString()) } catch { /* */ }
  }, [carId])

  // deep-link through the URL (?car=aito-m9)
  // Keep the small auto-rotate indicator truthful when dragging/zooming interrupts the rotation.
  useEffect(() => {
    const t = window.setInterval(() => {
      const r = (window as unknown as { __atlas?: { getState?: () => { auto: boolean } } }).__atlas
      const st = r?.getState?.()
      if (st && typeof st.auto === 'boolean') setAuto((prev) => (prev === st.auto ? prev : st.auto))
    }, 300)
    return () => window.clearInterval(t)
  }, [])

  useEffect(() => {
    const onPop = () => { const id = new URLSearchParams(location.search).get('car'); if (id && atlas.some((c) => c.id === id)) selectCar(id) }
    window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop)
  }, [selectCar])

  // keyboard: left/right cycles cars, numbers switch presets, R reset, A auto-rotate, P poster
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const i = atlas.findIndex((c) => c.id === carId)
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectCar(atlas[(i + 1) % atlas.length].id) }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectCar(atlas[(i - 1 + atlas.length) % atlas.length].id) }
      else if (e.key >= '1' && e.key <= '4') { const pr = ATLAS_PRESETS[Number(e.key) - 1]; applyPreset(pr) }
      else if (e.key.toLowerCase() === 'a') { setAuto((v) => { rtRef.current?.setAuto(!v); return !v }) }
      else if (e.key === 'Escape') { setAboutOpen(false); setPosterOpen(false) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [carId, selectCar])

  const applyPreset = (p: { id: string; yaw: number; pitch: number; fov: number; dist: number }) => {
    setPreset(p.id); setAuto(false); rtRef.current?.setView(p)
  }
  const resetView = () => { setZoomLabel(100); rtRef.current?.setView(DEFAULT_PRESET); setPreset('front34'); setAuto(false) }
  const toggleAuto = () => { setAuto((v) => { const n = !v; rtRef.current?.setAuto(n); return n }) }
  const onLoaded = (s: Loaded) => { setLoaded(s); setLoading(null); setError('') }
  const onLoading = (pct: number | null) => { setLoading(pct) }

  const list = useMemo(() => {
    let a = atlas.filter((c) => (cat === '全部' || c.cat === cat) && (q.trim() === '' || (c.name + c.en + c.tagline + c.cat + c.source).toLowerCase().includes(q.trim().toLowerCase())))
    return a
  }, [q, cat])

  const totalMB = atlas.reduce((s, c) => s + c.bytesMB, 0)
  const loadedMB = atlas.filter((c) => loaded && c.id === carId).reduce((s, c) => s + c.bytesMB, 0)
  const sizeMB = (car.bytesMB * 1.05).toFixed(1)

  const openPoster = (_id?: string, angle: 'main' | 'side' | 'rear' = 'main') => { setPosterOpen(angle) }
  const savePoster = async () => {
    const file = posterOpen === 'main' || !posterOpen ? `posters/${car.id}.webp` : `posters/angles/${car.id}-${posterOpen}.webp`
    const a = document.createElement('a'); a.href = asset(file); a.download = `GARAGE1217-${car.id}-${posterOpen || 'main'}.webp`; a.click()
  }
  const share = async () => {
    const u = new URL(location.href); u.searchParams.set('car', car.id)
    try { await navigator.clipboard.writeText(u.toString()); notify('已复制这辆车的直达链接') } catch { notify('当前浏览器不允许写剪贴板，请直接复制地址栏') }
  }

  return (
    <div className="page">
      <header className="topbar">
        <button className="logo" onClick={() => selectCar('huajing')} aria-label="GARAGE 1217 模型图鉴，回到华境 S">
          <span className="logo-num">1217</span><span className="logo-word">GARAGE<small>MODEL ATLAS</small></span>
        </button>
        <span className="topbar-tag">车模图鉴 <i />轻量只读版</span>
        <div className="topbar-spacer" />
        <span className="topbar-chip"><i className="dot" />{atlas.length} 辆车 · 原色直出</span>
        <button className="text-link" onClick={() => setAboutOpen(true)}>关于这份图鉴</button>
        <a className="text-link" href="https://deeps-touch.github.io/garage-1217/" target="_blank" rel="noreferrer">去主站车库 ↗</a>
      </header>

      <div className="layout">
        <aside className={cx('vehicle-rail', mobileList && 'open')} aria-label="车辆目录">
          <div className="rail-title"><span>车辆目录</span><small>{atlas.length} MODELS</small></div>
          <div className="rail-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索车型 / 车身 / 来源" aria-label="搜索车辆" /></div>
          <div className="cat-row">{categories.map((c) => <button key={c} className={cx('cat', cat === c && 'on')} onClick={() => setCat(c)}>{c}<i>{c === '全部' ? atlas.length : atlas.filter((x) => x.cat === c).length}</i></button>)}</div>
          <div className="rail-scroll">
            {list.length === 0 && <p className="empty">没有匹配的车型。清空搜索或切换分类试试。</p>}
            {list.map((c, i) => {
              const active = c.id === car.id
              return (
                <button key={c.id} className={cx('rail-card', active && 'active')} onClick={() => selectCar(c.id)} aria-pressed={active}>
                  <span className="rail-index">{String(atlas.indexOf(c) + 1).padStart(2, '0')}</span>
                  <span className="rail-thumb"><img src={asset(`posters/thumbs/${c.id}.webp`)} alt="" loading={i < 6 ? 'eager' : 'lazy'} width={96} height={60} /></span>
                  <span className="rail-info"><b>{c.name}</b><small>{c.cat} · {c.bytesMB.toFixed(1)} MB</small></span>
                  {active && <span className="rail-arrow">→</span>}
                </button>
              )
            })}
          </div>
          <div className="rail-foot"><span><i className="lg" />点海报即可 3D 查看</span><span>首屏只加载当前 1 辆</span></div>
        </aside>

        <main className="main">
          <section className="stage-panel">
            <div className="stage-head">
              <div className="stage-head-left">
                <span className="crumb">模型 {String(atlas.findIndex((c) => c.id === car.id) + 1).padStart(2, '0')} / {String(atlas.length).padStart(2, '0')}</span>
                <span className="dotsep" /><span className="crumb">{car.cat} · {car.year}</span>
              </div>
              <div className="stage-head-right">
                <button className="tiny-btn" onClick={toggleAuto} title="A 键">{auto ? '◉ 自动环绕' : '自动环绕'}</button>
                <button className="tiny-btn" onClick={() => { rtRef.current?.setZoom(1); setZoomLabel(100) }}>复位缩放</button>
              </div>
            </div>

            <div className="stage" onDoubleClick={resetView}>
              <AtlasViewer car={car} onLoaded={onLoaded} onLoading={onLoading} onError={(m) => setError(m)} />

              {loading !== null && (
                <div className="stage-loading" role="status">
                  <div className="loading-poster"><img src={asset(`posters/${car.id}.webp`)} alt={car.name + ' 棚拍预览'} /></div>
                  <div className="loading-chip"><span className="spinner" /><div><b>正在载入 {car.name} 的 3D</b><small>{typeof loading === 'number' && loading > 0 ? `已下载 ${loading}%` : '读取中…'} · 约 {sizeMB} MB · 先看海报不等待</small><div className="bar"><i style={{ width: `${loading || 0}%` }} /></div></div></div>
                </div>
              )}
              {error && loading === null && (
                <div className="stage-error"><b>3D 没加载出来</b><p>{error}</p><button onClick={() => { setError(''); setCarId(''); setTimeout(() => setCarId(car.id), 0) }}>重试一次</button><span>也可以先看海报。</span></div>
              )}
              {loaded && loading === null && !error && (
                <div className="stage-chip"><i className="okdot" />3D 就绪 {loaded.cached ? '· 缓存' : `· ${loaded.firstReadyMs ? (loaded.firstReadyMs / 1000).toFixed(2) + ' s' : ''}`}</div>
              )}
              {(loading !== null || error) && (
                <button className="poster-cta" onClick={() => openPoster()}>放大棚拍海报</button>
              )}
              <button className="save-shot" onClick={() => rtRef.current?.takeShot(car.id)} disabled={!loaded || !!error} title="保存当前 3D 视角 PNG">导出当前画面 ↓</button>
              <div className="stage-actions">
                {ATLAS_PRESETS.map((p, i) => <button key={p.id} className={cx(preset === p.id && 'on')} onClick={(e) => { e.stopPropagation(); applyPreset(p) }}>{p.name}</button>)}
                <span className="vsep" />
                <button onClick={(e) => { e.stopPropagation(); resetView() }} title="回到默认前斜视角">重置</button>
              </div>
              <div className="stage-hint">拖动旋转 · 滚轮缩放 · 双击复位 · ← → 换车</div>
            </div>
          </section>

          <section className="detail">
            <div className="detail-main">
              <div className="title-row">
                <div><span className="kicker">{car.cat} <i /> {car.year}</span><h1>{car.name}</h1><div className="en">{car.en}</div></div>
                <div className="paint-chip"><i style={{ background: car.paint }} /><span><small>原厂车漆 · 无痛车叠加</small><b>{car.colorName}</b></span></div>
              </div>
              <p className="tagline">{car.tagline}</p>
              {car.note && <p className="note">注：{car.note}</p>}
              <p className="desc">这里只看模型本身。右图为同一辆车的棚拍预览，点击主画面随时切换为可旋转的实时 3D。</p>
            </div>
            <div className="detail-side">
              <div className="mini-poster" role="button" tabIndex={0} onClick={() => openPoster()} onKeyDown={(e) => e.key === 'Enter' && openPoster()} title="点击放大棚拍海报">
                <img src={asset(`posters/${car.id}.webp`)} alt={car.name + ' 棚拍海报'} />
                <span>棚拍图 · 点击放大 ↗</span>
              </div>
            </div>
          </section>

          <section className="specs">
            <div className="spec"><small>网页模型</small><b>{car.bytesMB.toFixed(2)} <em>MB</em></b><span>{loaded && loaded.cached ? '已缓存' : loaded ? '当前已下载' : '未加载'}</span></div>
            <div className="spec"><small>三角面</small><b>{car.tris.toLocaleString('en-US')}</b><span>本图鉴使用的轻量版</span></div>
            <div className="spec"><small>贴图 / 材质</small><b>{car.textures} <em>/</em> {car.materials}</b><span>内嵌，无外链资源</span></div>
            <div className="spec"><small>尺寸（长 × 宽 × 高）</small><b className="small-b">{car.dimsMm} <em>mm</em></b><span>按模型包围盒</span></div>
            <div className="spec spec-source"><small>来源</small><b className="small-b">{car.source}</b><span>原始下载未修改，本页展示为静态模型</span></div>
          </section>

          <section className="bottom-row">
            <div className="info-card">
              <h3>这一页和主站有什么区别？</h3>
              <p>「车模图鉴」是独立的轻量只读版本：<b>只有选车与看模型</b>，所有车都保持原厂车漆，不做涂装切换、车库、赛道。主站 <a href="https://deeps-touch.github.io/garage-1217/" target="_blank" rel="noreferrer">GARAGE 1217</a> 保留完整功能，两边互不影响。</p>
              <div className="load-meter"><div><span>本页首屏默认只请求当前这辆模型</span><b>{car.bytesMB.toFixed(1)} MB / 共 {totalMB.toFixed(1)} MB</b></div><div className="meter"><i style={{ width: `${Math.max(2, (car.bytesMB / totalMB) * 100)}%` }} /></div></div>
            </div>
            <div className="metrics-card" aria-live="polite">
              <h3>本次加载实测 <small>当前会话</small></h3>
              {loaded ? (
                <div className="metric-grid">
                  <div><b>{loaded.firstReadyMs ? (loaded.firstReadyMs / 1000).toFixed(2) + ' s' : '—'}</b><small>就绪时间（含网络）</small></div>
                  <div><b>{loaded.cached ? '已缓存' : (loaded.bytes ? (loaded.bytes / 1048576).toFixed(2) + ' MB' : car.bytesMB + ' MB')}</b><small>本次传输</small></div>
                  <div><b>{loaded.tris ? loaded.tris.toLocaleString('en-US') : '—'}</b><small>实测三角面</small></div>
                  <div><b>{loaded.cached ? '0' : (loaded.parseMs != null ? loaded.parseMs + ' ms' : '—')}</b><small>GLB 解析</small></div>
                </div>
              ) : <p className="waiting">等待 3D 就绪后显示真实计时；先显示的海报约 30 KB。</p>}
            </div>
          </section>

          <section className="preview-strip">
            <div className="strip-head"><span>更多角度棚拍预览</span><small>同一影棚灯光 / 原厂漆保留</small></div>
            <div className="strip">
              {[
                { label: '前斜 · 棚拍主图', src: `posters/${car.id}.webp`, click: () => openPoster() },
                { label: '正侧 · 车身比例', src: `posters/angles/${car.id}-side.webp`, click: () => openPoster(car.id, 'side') },
                { label: '后斜 · 尾部细节', src: `posters/angles/${car.id}-rear.webp`, click: () => openPoster(car.id, 'rear') },
              ].map((it, i) => (
                <button key={i} className="strip-item" onClick={it.click}><img src={asset(it.src)} alt={`${car.name} ${it.label}`} loading="lazy" /><span>{it.label}</span></button>
              ))}
              <button className="strip-item strip-cta" onClick={() => setAboutOpen(true)}><div><b>＋ 还有 {atlas.length - 1} 辆车</b><span>左侧点选即可切换，不一次加载全部模型</span></div></button>
            </div>
          </section>
        </main>
      </div>

      <button className="mobile-fab" onClick={() => setMobileList((v) => !v)}>{mobileList ? '收起车辆目录' : `车型目录 · ${atlas.length}`}</button>

      {aboutOpen && (
        <div className="modal" onClick={() => setAboutOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-x" onClick={() => setAboutOpen(false)}>×</button>
            <span className="kicker">GARAGE 1217 <i /> MODEL ATLAS v0.1</span>
            <h2>轻量、只读的车模图鉴</h2>
            <p>这是从主站 GARAGE 1217 分出来的独立查看版，只保留「选车 → 看模型」。没有涂装切换、没有车库与赛道；所有车显示各自原厂车漆，不加载任何痛车贴图。</p>
            <ul>
              <li><b>轻量：</b>12 辆模型合计约 {totalMB.toFixed(1)} MB，几何经过减面；主站保留高精完整版，两者互不影响。</li>
              <li><b>按需：</b>打开页面只加载当前车辆；海报仅约 30 KB 一张，先出图再等 3D；已看过的车在本页会话内缓存。</li>
              <li><b>原厂：</b>不存在「换皮」「投影」「改色」。原模型自带涂装（如 SU7 Ultra 的闪电拉花、AMG W14 的 PETRONAS 字样）原样保留。</li>
              <li><b>只读展示：</b>车轮、方向盘不转动；这不是赛车游戏的一部分。</li>
              <li><b>素材：</b>华境 S 来自 1216 原始项目；其余来自用户下载的 Sketchfab 模型。仅用于课程/个人展示，版权归各原作者。</li>
            </ul>
            <p className="fine">为什么快？更小的 GLB（减面 + WebP 贴图 + Meshopt）、不加载 HDR（用程序生成环境光）、只加载当前一辆车、每次切换只请求需要的文本和图片、并复用浏览器缓存。</p>
            <div className="modal-links"><a href="https://github.com/Deeps-Touch/garage-1217-atlas" target="_blank" rel="noreferrer">图鉴源码 ↗</a><a href="https://github.com/Deeps-Touch/garage-1217" target="_blank" rel="noreferrer">主站源码 ↗</a></div>
          </div>
        </div>
      )}
      {posterOpen && (
        <div className="modal poster-modal" onClick={() => setPosterOpen(false)}>
          <div className="poster-view" onClick={(e) => e.stopPropagation()}>
            <img src={asset(posterOpen === 'main' ? `posters/${car.id}.webp` : `posters/angles/${car.id}-${posterOpen}.webp`)} alt={`${car.name} ${posterOpen === 'side' ? '正侧' : posterOpen === 'rear' ? '后斜' : '前斜'}棚拍海报`} />
            <div className="poster-bar"><span><b>{car.name}</b> · 原厂车漆棚拍 · {posterOpen === 'side' ? '正侧' : posterOpen === 'rear' ? '后斜' : '前斜'}</span><button onClick={savePoster}>下载这张海报 ↓</button><button onClick={() => setPosterOpen(false)}>关闭 ×</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      <button className="float-top" onClick={() => { if (rtRef.current) rtRef.current.setZoom(1); setZoomLabel(100) }} aria-label="重置视角" style={{ display: 'none' }}>{zoomLabel}</button>
    </div>
  )
}
