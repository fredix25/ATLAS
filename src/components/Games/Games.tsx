import { useEffect, useMemo, useRef, useState } from 'react'
import { X, MapPin, Landmark, Building2, Flag, Image as ImageIcon, Route, ArrowLeft, RotateCcw } from 'lucide-react'
import type { Country } from '../../types'

type Mode = 'find' | 'cap' | 'rcap' | 'flag' | 'rflag' | 'travle'
type Signal = { code: string; n: number } | null
type Colors = Map<string, string> | null
interface Props { countries: Country[]; byCode: Map<string, Country>; continent: string | null; signal: Signal; onColors: (m: Colors) => void; onClose: () => void }

const GREEN = '#34d399', RED = '#f87171', BLUE = '#55B6FF', PURPLE = '#8B7CFF', ORANGE = '#fb923c', YELLOW = '#fde047'
const PN = ['Player 1', 'Player 2'], PC = [BLUE, '#f472b6']
const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
const btn = 'rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-sm transition hover:border-[#55B6FF]/60 hover:bg-white/10'
const primary = 'rounded-lg bg-[#55B6FF] px-4 py-2 text-sm font-semibold text-[#080B12] transition hover:brightness-110'

/* ───────────── Quiz: find-on-map, country→capital, capital→country ───────────── */
interface Q { t: Country; opts: Country[] }
function Quiz({ mode, pool, all, signal, onColors, onExit, two }: { two: boolean; mode: Exclude<Mode, 'travle'>; pool: Country[]; all: Country[]; signal: Signal; onColors: (m: Colors) => void; onExit: () => void }) {
  const build = (): Q[] => shuffle(pool).slice(0, 10).map(t => ({
    t, opts: mode === 'find' ? [] : shuffle([t, ...shuffle(all.filter(c => c.cca3 !== t.cca3 && c.capital[0] !== t.capital[0])).slice(0, 3)]),
  }))
  const [qs, setQs] = useState(build); const [i, setI] = useState(0); const [sc, setSc] = useState<[number, number]>([0, 0])
  const score = sc[0]; const turn = two ? i % 2 : 0
  const [fb, setFb] = useState<{ ok: boolean; picked: string } | null>(null)
  const q = qs[i]; const seen = useRef(signal?.n)

  const answer = (code: string) => { if (fb || !q) return; const ok = code === q.t.cca3; setFb({ ok, picked: code }); if (ok) setSc(s => { const n: [number, number] = [...s]; n[turn]++; return n }) }
  useEffect(() => {
    if (!signal || signal.n === seen.current) return
    seen.current = signal.n; if (mode === 'find') answer(signal.code)
  }, [signal]) // eslint-disable-line
  useEffect(() => {
    if (!fb || !q) { onColors(null); return }
    const m = new Map([[q.t.cca3, GREEN]]); if (mode === 'find' && !fb.ok) m.set(fb.picked, RED); onColors(m)
  }, [fb, q]) // eslint-disable-line
  const next = () => { setFb(null); setI(x => x + 1) }
  const again = () => { setQs(build()); setI(0); setSc([0, 0]); setFb(null) }

  if (!q) return (
    <div className="py-6 text-center">{two ? <><p className="text-3xl font-bold"><span style={{ color: PC[0] }}>{sc[0]}</span> – <span style={{ color: PC[1] }}>{sc[1]}</span></p><p className="mb-5 mt-1 text-slate-400">{sc[0] === sc[1] ? "It's a draw!" : `${PN[sc[0] > sc[1] ? 0 : 1]} wins!`}</p></>
        : <><p className="text-4xl font-bold">{score}/{qs.length}</p><p className="mb-5 mt-1 text-slate-400">{score === qs.length ? 'Perfect!' : score >= qs.length * 0.7 ? 'Great job!' : 'Keep exploring!'}</p></>}
      <div className="flex justify-center gap-2"><button className={primary} onClick={again}>Play again</button><button className={btn} onClick={onExit}>Menu</button></div></div>
  )
  const label = (c: Country) => (mode === 'cap' ? c.capital[0] : c.name)
  return (
    <div>
      <div className="mb-3 flex justify-between text-xs text-slate-400"><span>Question {i + 1} / {qs.length}</span><span>{two ? <b style={{ color: PC[turn] }}>{PN[turn]}'s turn · {sc[0]}–{sc[1]}</b> : `Score ${score}`}</span></div>
      <div className="mb-1 h-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-[#55B6FF] transition-all" style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <h3 className="my-5 text-xl font-semibold leading-snug">
        {mode === 'find' && <>Click <span className="text-[#55B6FF]">{q.t.name}</span> on the globe</>}
        {mode === 'cap' && <>What is the capital of <span className="text-[#55B6FF]">{q.t.name}</span>?</>}
        {mode === 'rcap' && <><span className="text-[#55B6FF]">{q.t.capital[0]}</span> is the capital of…</>}
        {mode === 'flag' && <>Which country has this flag?<img src={q.t.flag} alt="Flag to identify" className="mx-auto mt-4 h-32 rounded-lg border border-white/10 object-contain" /></>}
        {mode === 'rflag' && <>Which is the flag of <span className="text-[#55B6FF]">{q.t.name}</span>?</>}
      </h3>
      {mode !== 'find' && <div className={`grid gap-2 ${mode === 'rflag' ? 'grid-cols-2' : ''}`}>{q.opts.map(o => {
        const st = !fb ? '' : o.cca3 === q.t.cca3 ? 'border-emerald-400 bg-emerald-400/15' : o.cca3 === fb.picked ? 'border-red-400 bg-red-400/15' : 'opacity-50'
        return <button key={o.cca3} disabled={!!fb} onClick={() => answer(o.cca3)} className={`${btn} ${st}`}>{mode === 'rflag' ? <img src={o.flag} alt={fb ? o.name : 'Flag option'} className="mx-auto h-14 w-full object-contain" /> : label(o)}</button>
      })}</div>}
      {fb && <div className={`mt-4 rounded-xl p-3 text-sm ${fb.ok ? 'bg-emerald-400/15 text-emerald-200' : 'bg-red-400/15 text-red-200'}`}>
        {fb.ok ? `Correct!${two ? ` +1 ${PN[turn]}` : ''}` : mode === 'find' ? <>Not quite — that was {pool.concat(all).find(c => c.cca3 === fb.picked)?.name ?? 'another country'}. {q.t.name} is highlighted in green.</> : <>Not quite — the answer is {mode === 'cap' ? q.t.capital[0] : q.t.name}.{mode === 'rflag' && ' (green frame)'}</>}
        <div className="mt-3"><button className={primary} onClick={next}>{i + 1 === qs.length ? 'See results' : 'Next'}</button></div></div>}
    </div>
  )
}

/* ───────────── Travle-style: connect two countries through bordering countries ───────────── */
interface G { s: Country; t: Country; d: number; dS: Map<string, number>; dT: Map<string, number>; path: string[]; guesses: { c: Country; off: number }[]; status: 'play' | 'won' | 'lost' }
function Travle({ byCode, signal, onColors, two }: { two: boolean; byCode: Map<string, Country>; signal: Signal; onColors: (m: Colors) => void }) {
  const nb = (code: string) => (byCode.get(code)?.borders ?? []).filter(b => byCode.get(b)?.feature)
  const bfs = (src: string, allow?: Set<string>) => {
    const d = new Map([[src, 0]]); const par = new Map<string, string>(); const q = [src]
    while (q.length) { const x = q.shift()!; for (const y of nb(x)) if (!d.has(y) && (!allow || allow.has(y))) { d.set(y, d.get(x)! + 1); par.set(y, x); q.push(y) } }
    return { d, par }
  }
  const play = useMemo(() => [...byCode.values()].filter(c => c.feature && nb(c.cca3).length), [byCode]) // eslint-disable-line
  const newGame = (): G | null => {
    for (let k = 0; k < 300; k++) {
      const s = play[Math.floor(Math.random() * play.length)]; const { d, par } = bfs(s.cca3)
      const cands = play.filter(c => { const x = d.get(c.cca3); return x !== undefined && x >= 3 && x <= 5 })
      if (!cands.length) continue
      const t = cands[Math.floor(Math.random() * cands.length)]
      const path: string[] = []; for (let c: string | undefined = t.cca3; c; c = par.get(c)) path.push(c)
      return { s, t, d: d.get(t.cca3)!, dS: d, dT: bfs(t.cca3).d, path, guesses: [], status: 'play' }
    }
    return null
  }
  const [g, setG] = useState<G | null>(newGame); const [txt, setTxt] = useState(''); const [msg, setMsg] = useState('')
  const seen = useRef(signal?.n)
  const maxG = g ? g.d + 4 : 0
  const turn = two && g ? g.guesses.length % 2 : 0

  const submit = (code: string) => {
    if (!g || g.status !== 'play') return
    const c = byCode.get(code)
    if (!c?.feature) return setMsg('That country is not on the globe.')
    if ([g.s.cca3, g.t.cca3, ...g.guesses.map(x => x.c.cca3)].includes(code)) return setMsg('Already used.')
    setMsg('')
    const a = g.dS.get(code), b = g.dT.get(code)
    const guesses = [...g.guesses, { c, off: a === undefined || b === undefined ? -1 : a + b - g.d }]
    const ok = new Set([g.s.cca3, g.t.cca3, ...guesses.filter(x => x.off === 0).map(x => x.c.cca3)])
    const won = bfs(g.s.cca3, ok).d.get(g.t.cca3) === g.d
    setG({ ...g, guesses, status: won ? 'won' : guesses.length >= g.d + 4 ? 'lost' : 'play' })
  }
  useEffect(() => { if (signal && signal.n !== seen.current) { seen.current = signal.n; submit(signal.code) } }, [signal]) // eslint-disable-line
  useEffect(() => {
    if (!g) return onColors(null)
    const m = new Map<string, string>()
    if (g.status === 'lost') g.path.forEach(p => m.set(p, YELLOW))
    g.guesses.forEach(x => m.set(x.c.cca3, x.off === 0 ? GREEN : x.off > 0 ? ORANGE : RED))
    m.set(g.s.cca3, BLUE); m.set(g.t.cca3, PURPLE); onColors(m)
  }, [g]) // eslint-disable-line

  if (!g) return <p className="text-sm text-slate-400">Couldn't build a puzzle from the current data.</p>
  const go = () => { const c = [...byCode.values()].find(x => x.name.toLowerCase() === txt.trim().toLowerCase()); if (c) { submit(c.cca3); setTxt('') } else setMsg('No country with that name.') }
  const chip = (c: Country, col: string) => <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-sm" style={{ borderColor: col }}><img src={c.flag} alt="" className="h-3.5 w-5 rounded-sm object-cover" />{c.name}</span>
  return (
    <div>
      <p className="text-sm text-slate-400">Name the countries that connect these two by land. Click them on the globe or type below.</p>
      <div className="my-3 flex flex-wrap items-center gap-2">{chip(g.s, BLUE)}<span className="text-slate-500">→</span>{chip(g.t, PURPLE)}</div>
      <p className="mb-3 text-xs text-slate-400">Shortest route: {g.d} border crossings ({g.d - 1} countries between) · Guesses {g.guesses.length}/{maxG}</p>
      {two && g.status === 'play' && <p className="mb-2 text-sm font-semibold" style={{ color: PC[turn] }}>{PN[turn]}'s turn — take turns naming countries</p>}
      {g.status === 'play' && <div className="flex gap-2">
        <input list="atlas-names" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} placeholder="Type a country…" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm outline-none focus:border-[#55B6FF]/60" />
        <datalist id="atlas-names">{play.map(c => <option key={c.cca3} value={c.name} />)}</datalist><button className={primary} onClick={go}>Guess</button></div>}
      {msg && <p className="mt-2 text-xs text-amber-300">{msg}</p>}
      <ul className="mt-3 space-y-1.5">{g.guesses.map(x => (
        <li key={x.c.cca3} className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-1.5 text-sm">{two && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PC[g.guesses.indexOf(x) % 2] }} />}<img src={x.c.flag} alt="" className="h-3.5 w-5 rounded-sm object-cover" />{x.c.name}
          <span className="ml-auto text-xs" style={{ color: x.off === 0 ? GREEN : x.off > 0 ? ORANGE : RED }}>{x.off === 0 ? 'On a shortest route' : x.off > 0 ? `+${x.off} off route` : 'Not connected'}</span></li>))}</ul>
      {g.status !== 'play' && <div className={`mt-4 rounded-xl p-3 text-sm ${g.status === 'won' ? 'bg-emerald-400/15 text-emerald-200' : 'bg-red-400/15 text-red-200'}`}>
        {g.status === 'won' ? (two ? `${PN[(g.guesses.length - 1) % 2]} completed the path and wins!` : `Connected in ${g.guesses.length} guesses!`) : <>{two ? 'Nobody connected it — draw. ' : 'Out of guesses. '}One shortest route: {g.path.slice().reverse().map(c => byCode.get(c)?.name).join(' → ')}</>}
        <div className="mt-3"><button className={primary} onClick={() => { setG(newGame()); setTxt(''); setMsg('') }}>New puzzle</button></div></div>}
      <p className="mt-4 text-[11px] text-slate-500">Green = on a shortest route · Orange = reachable but +N steps longer · Red = no land connection.</p>
    </div>
  )
}

/* ───────────── Games panel ───────────── */
export default function Games({ countries, byCode, continent, signal, onColors, onClose }: Props) {
  const [mode, setMode] = useState<Mode | null>(null); const [two, setTwo] = useState(false)
  useEffect(() => { if (!mode) onColors(null) }, [mode]) // eslint-disable-line
  const all = useMemo(() => countries.filter(c => c.feature && c.capital.length), [countries])
  const isFlag = mode === 'flag' || mode === 'rflag'
  const flagAll = useMemo(() => countries.filter(c => c.feature && c.flag), [countries])
  const pool = useMemo(() => (mode === 'find' || isFlag ? flagAll : all).filter(c => !continent || c.continent === continent), [mode, isFlag, flagAll, all, continent])
  const items: [Mode, React.ReactNode, string, string][] = [
    ['find', <MapPin key="a" className="h-5 w-5" />, 'Find on the globe', 'Seterra-style: click the named country.'],
    ['cap', <Landmark key="b" className="h-5 w-5" />, 'Country → Capital', 'Pick the right capital city.'],
    ['rcap', <Building2 key="c" className="h-5 w-5" />, 'Capital → Country', 'Which country owns this capital?'],
    ['flag', <Flag key="e" className="h-5 w-5" />, 'Flag → Country', 'Name the country from its flag.'],
    ['rflag', <ImageIcon key="f" className="h-5 w-5" />, 'Country → Flag', 'Pick the correct flag for a country.'],
    ['travle', <Route key="d" className="h-5 w-5" />, 'Border path', 'Travle-style: connect two countries by land.'],
  ]
  return (
    <aside className="panel-in fixed inset-x-0 bottom-0 z-30 flex h-[44vh] flex-col rounded-t-2xl border-t border-white/10 bg-[#151C2B] shadow-2xl md:static md:h-auto md:w-[400px] md:shrink-0 md:rounded-none md:border-l md:border-t-0">
      <div className="scroll flex-1 overflow-y-auto overscroll-contain p-5">
        <div className="mb-4 flex items-center gap-2">
          {mode && <button title="Back to games" onClick={() => setMode(null)} className="rounded-lg p-2 hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>}
          <h2 className="flex-1 text-xl font-bold">{mode ? items.find(i => i[0] === mode)![2] : 'Games'}</h2>
          {mode && mode !== 'travle' && <button title="Restart" onClick={() => { setMode(null); setTimeout(() => setMode(mode), 0) }} className="rounded-lg p-2 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>}
          <button title="Close" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        {!mode && <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/[0.04] p-1 text-sm">{[false, true].map(v => <button key={String(v)} onClick={() => setTwo(v)} className={`rounded-lg py-2 transition ${two === v ? 'bg-[#55B6FF] font-semibold text-[#080B12]' : 'hover:bg-white/10'}`}>{v ? '2 players' : '1 player'}</button>)}</div>
          {two && <p className="text-xs text-slate-400">Pass-and-play on one screen: players alternate turns.</p>}{items.map(([m, ic, t, d]) => (
          <button key={m} onClick={() => setMode(m)} className={`${btn} flex items-center gap-3`}><span className="text-[#55B6FF]">{ic}</span><span><b className="block">{t}</b><span className="text-xs text-slate-400">{d}</span></span></button>))}
          <p className="text-xs text-slate-500">Quizzes use the continent filter ({continent ?? 'all continents'}) and ask 10 questions.</p></div>}
        {mode && mode !== 'travle' && (pool.length ? <Quiz key={mode + (continent ?? '') + two} two={two} mode={mode} pool={pool} all={isFlag ? flagAll : all} signal={signal} onColors={onColors} onExit={() => setMode(null)} />
          : <p className="text-sm text-slate-400">No countries available for this continent filter. Clear it and try again.</p>)}
        {mode === 'travle' && <Travle key={String(two)} two={two} byCode={byCode} signal={signal} onColors={onColors} />}
      </div>
    </aside>
  )
}
