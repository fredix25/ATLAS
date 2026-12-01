import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Heart, Users, Ruler, Waves, Mountain, Link2, Layers } from 'lucide-react'
import type { City, Country } from '../../types'
import { getCities } from '../../services/data'
import { fmt, geoPath } from '../../utils/geo'

interface Props { c: Country; byCode: Map<string, Country>; worldPath: string; fav: boolean; onFav: () => void; onSelect: (c: string) => void; onClose: () => void }

const Card = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
    <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-400">{icon}{label}</div><div className="text-lg font-semibold">{value}</div>
  </div>
)
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex justify-between gap-6 border-b border-white/5 py-2 text-sm"><span className="shrink-0 text-slate-400">{k}</span><span className="text-right">{v || '—'}</span></div>
)
const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-[#55B6FF]">{children}</h3>

export default function CountryPanel({ c, byCode, worldPath, fav, onFav, onSelect, onClose }: Props) {
  const [cities, setCities] = useState<City[] | null>(null); const [err, setErr] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let ok = true; setCities(null); setErr(false); scroll.current?.scrollTo({ top: 0 })
    getCities(c.cca3).then(r => ok && setCities(r)).catch(() => ok && setErr(true))
    return () => { ok = false }
  }, [c.cca3])
  const own = useMemo(() => (c.feature ? geoPath(c.feature.geometry) : ''), [c])
  const nb = c.borders.map(b => byCode.get(b)).filter((x): x is Country => !!x)

  return (
    <aside className="panel-in fixed inset-x-0 bottom-0 z-30 flex h-[60vh] flex-col rounded-t-2xl border-t border-white/10 bg-[#151C2B] shadow-2xl md:static md:h-auto md:w-[400px] md:shrink-0 md:rounded-none md:border-l md:border-t-0">
      <div ref={scroll} className="scroll flex-1 overflow-y-auto overscroll-contain p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><h2 className="text-2xl font-bold leading-tight">{c.name}</h2><p className="text-sm text-slate-400">{c.official}</p></div>
          <button title={fav ? 'Remove favourite' : 'Add favourite'} onClick={onFav} className="rounded-lg p-2 transition hover:bg-white/10"><Heart className={`h-5 w-5 ${fav ? 'fill-[#8B7CFF] text-[#8B7CFF]' : ''}`} /></button>
          <button title="Close" onClick={onClose} className="rounded-lg p-2 transition hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <img src={c.flag} alt={`Flag of ${c.name}`} className="mt-4 h-40 w-full rounded-xl border border-white/10 object-cover" />
        <svg viewBox="0 0 360 180" className="mt-3 w-full rounded-xl border border-white/10 bg-[#0d1320]">
          <path d={worldPath} fill="#1f2a40" /><path d={own} fill="#8B7CFF" />
          <circle cx={c.lng + 180} cy={90 - c.lat} r="5" fill="none" stroke="#55B6FF" strokeWidth="1.5" />
        </svg>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Card icon={<Users className="h-3.5 w-3.5" />} label="Population" value={c.population == null ? '—' : fmt(c.population)} />
          <Card icon={<Ruler className="h-3.5 w-3.5" />} label="Area (km²)" value={fmt(c.area)} />
          <Card icon={<Layers className="h-3.5 w-3.5" />} label="Density / km²" value={c.population != null && c.area > 0 ? fmt(Math.round(c.population / c.area)) : '—'} />
          <Card icon={c.landlocked ? <Mountain className="h-3.5 w-3.5" /> : <Waves className="h-3.5 w-3.5" />} label="Access" value={c.landlocked ? 'Landlocked' : 'Coastal'} />
        </div>
        <H>Basic information</H>
        <Row k="Capital" v={c.capital.join(', ')} /><Row k="Continent" v={c.continent} /><Row k="Region" v={c.region} /><Row k="Subregion" v={c.subregion} />
        <Row k="Country codes" v={`${c.cca2} / ${c.cca3}`} /><Row k="Top-level domain" v={c.tld.join(', ')} />
        <H>Geography</H>
        <Row k="Neighbouring countries" v={c.borders.length} /><Row k="Coordinates" v={`${c.lat.toFixed(2)}°, ${c.lng.toFixed(2)}°`} />
        <H>Culture & general</H>
        <Row k="Languages" v={c.languages.join(', ')} />
        <Row k="Currencies" v={c.currencies.map(x => `${x.name}${x.symbol ? ` (${x.symbol})` : ''}`).join(', ')} />
        <Row k="Time zones" v={c.timezones.join(', ')} /><Row k="Driving side" v={c.drivingSide ? c.drivingSide[0].toUpperCase() + c.drivingSide.slice(1) : ''} />
        <H><span className="inline-flex items-center gap-1"><Link2 className="h-3.5 w-3.5" /> Neighbours</span></H>
        {nb.length ? <div className="flex flex-wrap gap-2">{nb.map(n => (
          <button key={n.cca3} onClick={() => onSelect(n.cca3)} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1.5 pr-3 text-sm transition hover:border-[#55B6FF]/60 hover:bg-white/10">
            <img src={n.flag} alt="" className="h-4 w-6 rounded-sm object-cover" />{n.name}</button>))}</div>
          : <p className="text-sm text-slate-400">No land borders in the dataset.</p>}
        <H>Major cities</H>
        {err ? <p className="text-sm text-slate-400">Could not load the cities dataset.</p>
          : !cities ? <p className="text-sm text-slate-400">Loading…</p>
          : !cities.length ? <p className="text-sm text-slate-400">No cities for this country in the Natural Earth dataset.</p>
          : cities.map(x => <Row key={x.name} k={x.name + (x.region && x.region !== x.name ? `, ${x.region}` : '')} v={fmt(x.population)} />)}
        <p className="mt-6 text-[11px] leading-relaxed text-slate-500">Data: REST Countries v3.1 (figures as served by the API; it does not state a reference year) · Natural Earth (boundaries, cities; city population = max estimate).</p>
      </div>
    </aside>
  )
}
