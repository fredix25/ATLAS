import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Map as MapIcon, Gamepad2, BarChart3, Boxes, Heart, Globe2, Minus, Plus, RotateCcw, Play, Pause, Shuffle, Tag, X } from 'lucide-react'
import WorldGlobe, { type GlobeApi } from './components/Globe/WorldGlobe'
import WorldMap from './components/Globe/WorldMap'
import CountryPanel from './components/Country/CountryPanel'
import CountrySearch from './components/Search/CountrySearch'
import Games from './components/Games/Games'
import StatisticsDashboard from './components/Dashboard/StatisticsDashboard'
import { loadWorld } from './services/data'
import { useFavorites, useRecentlyViewed } from './hooks/useStored'
import { geoPath } from './utils/geo'
import type { Country, GeoFeature } from './types'

const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica']

const Ctl = ({ title, on, active, children }: { title: string; on: () => void; active?: boolean; children: React.ReactNode }) => (
  <button title={title} onClick={on} className={`grid h-10 w-10 place-items-center rounded-xl border backdrop-blur transition ${active ? 'border-[#55B6FF]/60 bg-[#55B6FF]/20 text-[#55B6FF]' : 'border-white/10 bg-[#111827]/80 hover:bg-white/10'}`}>{children}</button>
)

export default function App() {
  const [world, setWorld] = useState<{ countries: Country[]; features: GeoFeature[]; offline: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [continent, setContinent] = useState<string | null>(null)
  const [games, setGames] = useState(false); const [signal, setSignal] = useState<{ code: string; n: number } | null>(null); const [colors, setColors] = useState<Map<string, string> | null>(null)
  const [view, setView] = useState<'globe' | 'map'>(() => (localStorage.getItem('atlas:view') === 'map' ? 'map' : 'globe'))
  useEffect(() => { try { localStorage.setItem('atlas:view', view) } catch { /* ignore */ } }, [view])
  const [stats, setStats] = useState(false); const [saved, setSaved] = useState(false)
  const [borders, setBorders] = useState(true); const [labels, setLabels] = useState(false); const [auto, setAuto] = useState(true)
  const fav = useFavorites(); const recent = useRecentlyViewed()
  const apiRef = useRef<GlobeApi | null>(null); const searchRef = useRef<HTMLInputElement>(null)

  const load = useCallback(() => { setError(null); setWorld(null); loadWorld().then(setWorld).catch(e => setError(String(e.message ?? e))) }, [])
  useEffect(load, [load])

  const byCode = useMemo(() => new Map((world?.countries ?? []).map(c => [c.cca3, c])), [world])
  const worldPath = useMemo(() => (world ? world.features.map(f => geoPath(f.geometry)).join('') : ''), [world])
  const labelData = useMemo(() => (world?.countries ?? []).filter(c => c.feature && c.area > 250000).map(c => ({ lat: c.lat, lng: c.lng, text: c.name })), [world])
  const counts = useMemo(() => { const m = new Map<string, number>(); (world?.countries ?? []).forEach(c => m.set(c.continent, (m.get(c.continent) ?? 0) + 1)); return m }, [world])

  const select = useCallback((code: string) => { setSelected(code); recent.add(code); setSaved(false) }, [recent])
  const random = () => { const pool = (world?.countries ?? []).filter(c => c.feature); if (pool.length) select(pool[Math.floor(Math.random() * pool.length)].cca3) }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === '/' && t.tagName !== 'INPUT') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape' && t.tagName !== 'INPUT') { setSelected(null); setStats(false); setSaved(false); setGames(false); setColors(null) }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])

  const openGames = () => { setSelected(null); setSaved(false); setSignal(null); setGames(true) }
  const closeGames = () => { setGames(false); setColors(null) }
  const country = !games && selected ? byCode.get(selected) : undefined
  const list = (codes: string[]) => codes.map(c => byCode.get(c)).filter((c): c is Country => !!c)

  return (
    <div className="flex h-full flex-col bg-[#080B12]">
      <header className="relative z-40 flex items-center gap-3 border-b border-white/10 bg-[#080B12]/90 px-3 py-2 md:px-5">
        <div className="flex items-center gap-2 font-bold tracking-wider"><Globe2 className="h-5 w-5 text-[#55B6FF]" /><span className="hidden sm:inline">ATLAS</span></div>
        <div className="flex flex-1 justify-center">{world && <CountrySearch countries={world.countries} onPick={select} inputRef={searchRef} />}</div>
        <div className="flex gap-1.5">
          <div className="mr-1 flex rounded-lg bg-white/[0.06] p-0.5">{([['globe', Globe2, '3D globe'], ['map', MapIcon, '2D map']] as const).map(([k, Ic, t]) => (
            <button key={k} title={t} onClick={() => setView(k)} className={`grid h-8 w-8 place-items-center rounded-md transition ${view === k ? 'bg-[#55B6FF] text-[#080B12]' : 'hover:bg-white/10'}`}><Ic className="h-4 w-4" /></button>))}</div>
          <button title="Random country" onClick={random} disabled={!world} className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-white/10"><Shuffle className="h-4 w-4" /></button>
          <button title="Favourites & recent" onClick={() => setSaved(s => !s)} className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-white/10"><Heart className="h-4 w-4" /></button>
          <button title="Games" onClick={() => (games ? closeGames() : openGames())} disabled={!world} className={`grid h-9 w-9 place-items-center rounded-lg transition hover:bg-white/10 ${games ? 'text-[#55B6FF]' : ''}`}><Gamepad2 className="h-4 w-4" /></button>
          <button title="Statistics" onClick={() => setStats(true)} disabled={!world} className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-white/10"><BarChart3 className="h-4 w-4" /></button>
        </div>
        {saved && (
          <div className="panel-in absolute right-3 top-14 z-50 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-white/10 bg-[#151C2B] p-3 shadow-2xl">
            {([['Favourites', fav.list], ['Recently explored', recent.list]] as const).map(([t, codes]) => (
              <div key={t} className="mb-3 last:mb-0"><h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#55B6FF]">{t}</h4>
                {list(codes).length ? list(codes).map(c => (
                  <button key={c.cca3} onClick={() => select(c.cca3)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-white/10"><img src={c.flag} alt="" className="h-4 w-6 rounded-sm object-cover" />{c.name}</button>))
                  : <p className="px-2 text-sm text-slate-400">Nothing yet.</p>}
              </div>))}
          </div>)}
      </header>

      <nav className="chips flex items-center gap-2 overflow-x-auto border-b border-white/10 px-3 py-2 text-sm md:px-5">
        {CONTINENTS.filter(c => counts.has(c) || !world).map(c => (
          <button key={c} onClick={() => setContinent(continent === c ? null : c)} className={`shrink-0 rounded-full border px-3 py-1 transition ${continent === c ? 'border-[#55B6FF] bg-[#55B6FF]/20 text-[#55B6FF]' : 'border-white/10 text-slate-300 hover:bg-white/10'}`}>
            {c}{counts.has(c) && <span className="ml-1.5 text-xs text-slate-400">{counts.get(c)}</span>}</button>))}
        {continent && <button onClick={() => setContinent(null)} className="flex shrink-0 items-center gap-1 text-xs text-slate-400 hover:text-white"><X className="h-3.5 w-3.5" />Clear · {counts.get(continent) ?? 0} countries in {continent}</button>}
      </nav>

      <main className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_center,#111827_0%,#080B12_70%)]">
          {world && view === 'globe' && <WorldGlobe features={world.features} byCode={byCode} selected={selected} continent={continent} borders={borders} labels={labels} autoRotate={auto && !selected && !games} labelData={labelData} colors={games ? colors : null} quiz={games} onSelect={games ? (code: string) => setSignal({ code, n: Date.now() }) : select} apiRef={apiRef} />}
          {world && view === 'map' && <WorldMap features={world.features} byCode={byCode} selected={selected} continent={continent} borders={borders} labels={labels} labelData={labelData} colors={games ? colors : null} quiz={games} onSelect={games ? (code: string) => setSignal({ code, n: Date.now() }) : select} apiRef={apiRef} />}
          {!world && !error && <div className="absolute inset-0 grid place-items-center text-slate-300"><div className="text-center"><div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-[#55B6FF]" />Loading world data…</div></div>}
          {error && <div className="absolute inset-0 grid place-items-center p-6 text-center"><div><p className="mb-1 font-semibold">Couldn't load country data</p><p className="mb-4 max-w-sm text-sm text-slate-400">{error}</p><button onClick={load} className="rounded-lg bg-[#55B6FF] px-4 py-2 text-sm font-semibold text-[#080B12]">Retry</button></div></div>}
          {world?.offline && <p className="absolute left-3 top-3 max-w-xs rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">REST Countries is unreachable, so ATLAS is using bundled data. Population and time zones are unavailable.</p>}
          {world && <>
            <div className="absolute right-3 top-3 flex flex-col gap-2">
              <Ctl title="Zoom in" on={() => apiRef.current?.zoom(0.7)}><Plus className="h-4 w-4" /></Ctl>
              <Ctl title="Zoom out" on={() => apiRef.current?.zoom(1.4)}><Minus className="h-4 w-4" /></Ctl>
              <Ctl title="Reset camera" on={() => apiRef.current?.reset()}><RotateCcw className="h-4 w-4" /></Ctl>
              {view === 'globe' && <Ctl title="Auto-rotate" on={() => setAuto(a => !a)} active={auto}>{auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Ctl>}
              <Ctl title="Country borders" on={() => setBorders(b => !b)} active={borders}><Boxes className="h-4 w-4" /></Ctl>
              <Ctl title="Country labels (larger countries)" on={() => setLabels(l => !l)} active={labels}><Tag className="h-4 w-4" /></Ctl>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 text-xs text-slate-400 md:block">{view === 'globe' ? 'Drag to rotate' : 'Drag to pan'} · Scroll to zoom · Click a country to explore</p>
          </>}
        </div>
        {games && world && <Games countries={world.countries} byCode={byCode} continent={continent} signal={signal} onColors={setColors} onClose={closeGames} />}
        {country && <CountryPanel c={country} byCode={byCode} worldPath={worldPath} fav={fav.has(country.cca3)} onFav={() => fav.toggle(country.cca3)} onSelect={select} onClose={() => setSelected(null)} />}
      </main>
      {stats && world && <StatisticsDashboard countries={world.countries} onClose={() => setStats(false)} />}
    </div>
  )
}
