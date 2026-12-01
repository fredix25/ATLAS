import { useMemo } from 'react'
import { X } from 'lucide-react'
import type { Country } from '../../types'
import { fmt } from '../../utils/geo'

type Row = { label: string; value: number }
function Bars({ title, rows, suffix = '' }: { title: string; rows: Row[]; suffix?: string }) {
  const max = Math.max(...rows.map(r => r.value), 1)
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {rows.map(r => (
        <div key={r.label} className="mb-2 text-xs">
          <div className="mb-1 flex justify-between"><span>{r.label}</span><span className="text-slate-400">{fmt(r.value)}{suffix}</span></div>
          <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#55B6FF] to-[#8B7CFF] transition-all duration-700" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  )
}
const top = (cs: Country[], f: (c: Country) => number, n = 8): Row[] => [...cs].sort((a, b) => f(b) - f(a)).slice(0, n).map(c => ({ label: c.name, value: f(c) }))

export default function StatisticsDashboard({ countries, onClose }: { countries: Country[]; onClose: () => void }) {
  const s = useMemo(() => {
    const per = new Map<string, number>(); countries.forEach(c => per.set(c.continent, (per.get(c.continent) ?? 0) + 1))
    return { per: [...per].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value), area: top(countries, c => c.area), pop: top(countries.filter(c => c.population != null), c => c.population ?? 0), nb: top(countries, c => c.borders.length) }
  }, [countries])
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="panel-in my-6 w-full max-w-5xl rounded-2xl border border-white/10 bg-[#111827] p-5" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div><h2 className="text-xl font-bold">World statistics</h2>
            <p className="text-xs text-slate-400">{countries.length} countries in the REST Countries dataset · {countries.filter(c => c.feature).length} drawn on the globe · population as served by REST Countries v3.1 (no reference year given; unavailable in offline mode)</p></div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Bars title="Countries per continent" rows={s.per} /><Bars title="Largest by area" rows={s.area} suffix=" km²" />
          <Bars title="Most populated" rows={s.pop} /><Bars title="Most neighbouring countries" rows={s.nb} />
        </div>
      </div>
    </div>
  )
}
