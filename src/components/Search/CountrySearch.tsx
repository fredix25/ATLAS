import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Country } from '../../types'

export default function CountrySearch({ countries, onPick, inputRef }: { countries: Country[]; onPick: (c: string) => void; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [i, setI] = useState(0)
  const res = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return []
    const sw = (c: Country) => Number(c.name.toLowerCase().startsWith(s))
    return countries.filter(c => c.name.toLowerCase().includes(s) || c.official.toLowerCase().includes(s)).sort((a, b) => sw(b) - sw(a)).slice(0, 8)
  }, [q, countries])
  const pick = (c: Country) => { onPick(c.cca3); setQ(''); setOpen(false); inputRef.current?.blur() }
  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input ref={inputRef} value={q} placeholder="Search countries…  ( / )" onChange={e => { setQ(e.target.value); setI(0); setOpen(true) }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(x + 1, res.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(x - 1, 0)) }
          else if (e.key === 'Enter' && res[i]) pick(res[i])
          else if (e.key === 'Escape') inputRef.current?.blur()
        }}
        className="w-full rounded-xl border border-white/10 bg-[#111827] py-2 pl-9 pr-3 text-sm outline-none transition focus:border-[#55B6FF]/60" />
      {open && res.length > 0 && (
        <ul className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-white/10 bg-[#151C2B] shadow-2xl">
          {res.map((c, k) => (
            <li key={c.cca3} onMouseDown={e => { e.preventDefault(); pick(c) }} onMouseEnter={() => setI(k)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm transition ${k === i ? 'bg-white/10' : ''}`}>
              <img src={c.flag} alt="" className="h-4 w-6 rounded-sm object-cover" /> <span>{c.name}</span>
              <span className="ml-auto text-xs text-slate-400">{c.continent}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
