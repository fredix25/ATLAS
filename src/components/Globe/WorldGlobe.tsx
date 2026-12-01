import { useEffect, useRef } from 'react'
import Globe, { type GlobeInstance } from 'globe.gl'
import type { Country, GeoFeature } from '../../types'
import { esc } from '../../utils/geo'

export interface GlobeApi { zoom: (f: number) => void; reset: () => void }
interface Label { lat: number; lng: number; text: string }
interface Props {
  features: GeoFeature[]; byCode: Map<string, Country>; selected: string | null; continent: string | null
  borders: boolean; labels: boolean; autoRotate: boolean; labelData: Label[]
  colors: Map<string, string> | null; quiz: boolean
  onSelect: (cca3: string) => void; apiRef: React.MutableRefObject<GlobeApi | null>
}
type Ctl = { autoRotate: boolean; autoRotateSpeed: number; minDistance: number; maxDistance: number }

export default function WorldGlobe(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const gRef = useRef<GlobeInstance | null>(null)
  const paintRef = useRef<() => void>(() => {})
  const st = useRef(p); st.current = p

  useEffect(() => {
    const el = box.current!
    let hover: GeoFeature | null = null
    const gl = new Globe(el)
      .globeImageUrl(import.meta.env.BASE_URL + 'img/earth-night.jpg')
      .backgroundColor('rgba(0,0,0,0)').atmosphereColor('#55B6FF').atmosphereAltitude(0.18)
      .polygonsTransitionDuration(250)
      .polygonLabel(o => {
        if (st.current.quiz) return ''
        const f = o as GeoFeature; const c = f.properties.__cca3 ? st.current.byCode.get(f.properties.__cca3) : undefined
        return `<div class="atlas-tip"><b>${esc(c?.name ?? f.properties.NAME ?? 'Unknown')}</b><span>Capital: ${esc(c?.capital.join(', ') || '—')}</span><span>Continent: ${esc(c?.continent ?? f.properties.CONTINENT ?? '—')}</span></div>`
      })
      .onPolygonHover(o => { hover = (o as GeoFeature | null); el.style.cursor = hover?.properties.__cca3 ? 'pointer' : 'grab'; paint() })
      .onPolygonClick(o => { const c = (o as GeoFeature).properties.__cca3; if (c) st.current.onSelect(c) })
      .labelLat(d => (d as Label).lat).labelLng(d => (d as Label).lng).labelText(d => (d as Label).text)
      .labelSize(0.55).labelDotRadius(0.1).labelResolution(2).labelAltitude(0.012).labelColor(() => 'rgba(241,245,249,0.85)')
    gRef.current = gl
    const ctl = gl.controls() as unknown as Ctl
    ctl.autoRotateSpeed = 0.45; ctl.minDistance = 130; ctl.maxDistance = 700

    function paint() {
      const s = st.current
      gl.polygonCapColor(o => {
        const f = o as GeoFeature; const code = f.properties.__cca3
        if (!code) return 'rgba(30,40,60,0.45)'
        const gc = s.colors?.get(code); if (gc) return gc
        if (code === s.selected) return 'rgba(139,124,255,0.92)'
        if (f === hover) return 'rgba(85,182,255,0.88)'
        if (s.continent) return f.properties.CONTINENT === s.continent ? 'rgba(85,182,255,0.55)' : 'rgba(25,32,48,0.35)'
        return 'rgba(40,78,130,0.55)'
      })
        .polygonSideColor(() => 'rgba(20,30,50,0.35)')
        .polygonStrokeColor(() => (s.borders ? 'rgba(200,225,255,0.5)' : 'rgba(0,0,0,0)'))
        .polygonAltitude(o => { const f = o as GeoFeature; return (f.properties.__cca3 && s.colors?.has(f.properties.__cca3)) || (f.properties.__cca3 && f.properties.__cca3 === s.selected) ? 0.05 : f === hover ? 0.03 : 0.006 })
    }
    paintRef.current = paint
    paint()
    gl.polygonsData(st.current.features)

    const resize = () => gl.width(el.clientWidth).height(el.clientHeight)
    const ro = new ResizeObserver(resize); ro.observe(el); resize()
    gl.pointOfView({ lat: 20, lng: 20, altitude: 2.5 })
    st.current.apiRef.current = {
      zoom: f => { const v = gl.pointOfView(); gl.pointOfView({ altitude: Math.min(4, Math.max(0.25, v.altitude * f)) }, 400) },
      reset: () => gl.pointOfView({ lat: 20, lng: 20, altitude: 2.5 }, 1000),
    }
    return () => { ro.disconnect(); gl._destructor(); el.innerHTML = ''; gRef.current = null }
  }, [])

  useEffect(() => { gRef.current?.polygonsData(p.features) }, [p.features])
  useEffect(() => { paintRef.current() }, [p.selected, p.continent, p.borders, p.colors])
  useEffect(() => { gRef.current?.labelsData(p.labels && !p.quiz ? p.labelData : []) }, [p.labels, p.quiz, p.labelData])
  useEffect(() => { if (gRef.current) (gRef.current.controls() as unknown as Ctl).autoRotate = p.autoRotate }, [p.autoRotate])
  useEffect(() => {
    const c = p.selected ? p.byCode.get(p.selected) : undefined
    if (c && gRef.current) gRef.current.pointOfView({ lat: c.lat - (window.innerWidth < 768 ? 14 : 0), lng: c.lng, altitude: 1.7 }, 1000)
  }, [p.selected, p.byCode])

  return <div ref={box} className="absolute inset-0" />
}
