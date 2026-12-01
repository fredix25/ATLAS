import { useEffect, useMemo, useRef, useState } from 'react'
import type { Country, GeoFeature } from '../../types'
import { geoPath } from '../../utils/geo'
import type { GlobeApi } from './WorldGlobe'

const W = 360, H = 180
interface V { k: number; x: number; y: number }
interface Props {
  features: GeoFeature[]; byCode: Map<string, Country>; selected: string | null; continent: string | null
  borders: boolean; labels: boolean; labelData: { lat: number; lng: number; text: string }[]
  colors: Map<string, string> | null; quiz: boolean; onSelect: (cca3: string) => void; apiRef: React.MutableRefObject<GlobeApi | null>
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const fit = (v: V): V => ({ k: v.k, x: clamp(v.x, W - W * v.k, 0), y: clamp(v.y, H - H * v.k, 0) })
const GRATICULE = (() => { let d = ''; for (let x = 0; x <= W; x += 30) d += `M${x} 0V${H}`; for (let y = 0; y <= H; y += 30) d += `M0 ${y}H${W}`; return d })()

export default function WorldMap(p: Props) {
  const svg = useRef<SVGSVGElement>(null); const tip = useRef<HTMLDivElement>(null)
  const [v, setV] = useState<V>({ k: 1, x: 0, y: 0 }); const [smooth, setSmooth] = useState(false)
  const [hover, setHover] = useState<number | null>(null)
  const vr = useRef(v); vr.current = v
  const ds = useMemo(() => p.features.map(f => geoPath(f.geometry, 2)), [p.features])
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const pts = useRef(new Map<number, { x: number; y: number }>()); const pinch = useRef(0)

  const toSvg = (cx: number, cy: number) => { const pt = new DOMPoint(cx, cy).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return { x: pt.x, y: pt.y } }
  const zoomAt = (cx: number, cy: number, f: number) => {
    const s = toSvg(cx, cy); const { k, x, y } = vr.current; const k2 = clamp(k * f, 1, 40)
    setSmooth(false); setV(fit({ k: k2, x: s.x - (s.x - x) * (k2 / k), y: s.y - (s.y - y) * (k2 / k) }))
  }

  useEffect(() => {
    const el = svg.current!
    const h = (e: WheelEvent) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)) }
    el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h)
  }, []) // eslint-disable-line

  useEffect(() => {
    p.apiRef.current = {
      zoom: f => { setSmooth(true); const { k, x, y } = vr.current; const k2 = clamp(k / f, 1, 40); setV(fit({ k: k2, x: W / 2 - (W / 2 - x) * (k2 / k), y: H / 2 - (H / 2 - y) * (k2 / k) })) },
      reset: () => { setSmooth(true); setV({ k: 1, x: 0, y: 0 }) },
    }
  }, []) // eslint-disable-line

  useEffect(() => {
    const c = p.selected ? p.byCode.get(p.selected) : undefined; if (!c) return
    const k = c.area > 5e6 ? 2.2 : c.area > 1e6 ? 3 : c.area > 2e5 ? 5 : c.area > 3e4 ? 8 : 14
    setSmooth(true); setV(fit({ k, x: W / 2 - (c.lng + 180) * k, y: H * (window.innerWidth < 768 ? 0.3 : 0.5) - (90 - c.lat) * k }))
  }, [p.selected, p.byCode])

  const idx = (e: React.SyntheticEvent) => { const a = (e.target as Element).getAttribute?.('data-i'); return a == null ? null : +a }
  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, moved: false }
    else if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; pinch.current = Math.hypot(a.x - b.x, a.y - b.y); if (drag.current) drag.current.moved = true }
  }
  const onMove = (e: React.PointerEvent) => {
    const prev = pts.current.get(e.pointerId)
    if (tip.current) tip.current.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 14}px)`
    if (prev) {
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.current.size === 2) {
        const [a, b] = [...pts.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch.current) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch.current); pinch.current = d; return
      }
      const d = drag.current
      if (d && (d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4)) {
        d.moved = true; const s1 = toSvg(prev.x, prev.y), s2 = toSvg(e.clientX, e.clientY)
        setSmooth(false); setV(fit({ ...vr.current, x: vr.current.x + s2.x - s1.x, y: vr.current.y + s2.y - s1.y })); return
      }
    }
    const i = idx(e); setHover(i)
  }
  const onUp = (e: React.PointerEvent) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = 0 }

  const fillOf = (f: GeoFeature, i: number) => {
    const code = f.properties.__cca3
    if (!code) return 'rgba(30,40,60,0.8)'
    const gc = p.colors?.get(code); if (gc) return gc
    if (code === p.selected) return '#8B7CFF'
    if (i === hover) return '#55B6FF'
    if (p.continent) return f.properties.CONTINENT === p.continent ? 'rgba(85,182,255,0.6)' : 'rgba(25,32,48,0.7)'
    return '#284e82'
  }
  const stroke = p.borders ? 'rgba(200,225,255,0.45)' : 'none'
  const raised = p.features.map((f, i) => ({ f, i })).filter(({ f, i }) => { const c = f.properties.__cca3; return !!c && (c === p.selected || i === hover || p.colors?.has(c)) })
  const hf = hover != null ? p.features[hover] : null; const hc = hf?.properties.__cca3 ? p.byCode.get(hf.properties.__cca3) : undefined

  return (
    <div className="absolute inset-0 bg-[#0a1220]">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full select-none"
        style={{ touchAction: 'none', cursor: hf?.properties.__cca3 ? 'pointer' : 'grab' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => setHover(null)}
        onClick={e => { if (drag.current?.moved) return; const i = idx(e); const c = i != null ? p.features[i].properties.__cca3 : undefined; if (c) p.onSelect(c) }}>
        <rect width={W} height={H} fill="#0a1220" />
        <g style={{ transform: `translate(${v.x}px,${v.y}px) scale(${v.k})`, transformOrigin: '0 0', transition: smooth ? 'transform .6s ease' : 'none' }}>
          <path d={GRATICULE} stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" fill="none" pointerEvents="none" />
          {p.features.map((f, i) => <path key={i} data-i={i} d={ds[i]} fill={fillOf(f, i)} stroke={stroke} strokeWidth="0.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />)}
          {raised.map(({ f, i }) => <path key={'t' + i} d={ds[i]} fill={fillOf(f, i)} stroke="#fff" strokeWidth="1.2" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
          {p.labels && !p.quiz && p.labelData.map(l => <text key={l.text} x={l.lng + 180} y={90 - l.lat} fontSize={2.8 / v.k} textAnchor="middle" fill="#F1F5F9" stroke="#080B12" strokeWidth={0.6 / v.k} paintOrder="stroke" pointerEvents="none">{l.text}</text>)}
        </g>
      </svg>
      {hf && !p.quiz && !drag.current?.moved && (
        <div ref={tip} className="atlas-tip pointer-events-none fixed left-0 top-0 z-20">
          <b>{hc?.name ?? hf.properties.NAME ?? 'Unknown'}</b><span>Capital: {hc?.capital.join(', ') || '—'}</span><span>Continent: {hc?.continent ?? hf.properties.CONTINENT ?? '—'}</span>
        </div>)}
    </div>
  )
}
