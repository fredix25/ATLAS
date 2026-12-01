import type { City, Country, GeoFeature } from '../types'

const BASE = import.meta.env.BASE_URL
// REST Countries limits /all to 10 fields per request, so the requested fields are split in two calls and merged by cca3.
const R = 'https://restcountries.com/v3.1/all?fields='
const A = 'name,cca2,cca3,capital,region,subregion,population,area,flags,latlng'
const B = 'cca3,languages,currencies,timezones,borders,landlocked,tld,car'
const ALIAS: Record<string, string> = { KOS: 'UNK' } // Natural Earth → ISO-ish code used by REST Countries (Kosovo)

interface RestA { cca2: string; cca3: string; name: { common: string; official: string }; capital?: string[]; region: string; subregion?: string; population?: number; area: number; flags?: { svg?: string; png?: string }; latlng?: number[] }
interface RestB { cca3: string; languages?: Record<string, string>; currencies?: Record<string, { name: string; symbol?: string }>; timezones?: string[]; borders?: string[]; landlocked?: boolean; tld?: string[]; car?: { side?: string } }

async function getJson<T>(url: string, cache?: string, timeout = 0): Promise<T> {
  if (cache) { try { const c = sessionStorage.getItem(cache); if (c) return JSON.parse(c) } catch { /* ignore */ } }
  const r = await fetch(url, timeout ? { signal: AbortSignal.timeout(timeout) } : undefined)
  if (!r.ok) throw new Error(`Request failed (${r.status}): ${url}`)
  const j = await r.json()
  if (cache) { try { sessionStorage.setItem(cache, JSON.stringify(j)) } catch { /* quota */ } }
  return j
}

function fallbackContinent(r: RestA): string {
  if (r.region === 'Americas') return r.subregion === 'South America' ? 'South America' : 'North America'
  if (r.region === 'Antarctic') return 'Antarctica'
  return r.region || 'Unknown'
}

export async function loadWorld(): Promise<{ countries: Country[]; features: GeoFeature[]; offline: boolean }> {
  const geoP = getJson<{ features: GeoFeature[] }>(BASE + 'data/countries.geojson')
  let a: RestA[], b: RestB[]; let offline = false
  try {
    ;[a, b] = await Promise.all([getJson<RestA[]>(R + A, 'atlas:a', 8000), getJson<RestB[]>(R + B, 'atlas:b', 8000)])
  } catch (e) {
    // REST Countries unreachable (network/firewall/extension/server down): use the bundled snapshot (no population or time zones).
    console.warn('REST Countries unavailable, using bundled dataset:', e)
    a = b = await getJson<(RestA & RestB)[]>(BASE + 'data/countries-base.json'); offline = true
  }
  const geo = await geoP
  const bm = new Map(b.map(x => [x.cca3, x]))
  const codes = new Set(a.map(x => x.cca3))
  const features = geo.features.filter(f => f.properties.CONTINENT !== 'Seven seas (open ocean)')
  const fm = new Map<string, GeoFeature>()
  for (const f of features) {
    const p = f.properties
    // Match by ISO alpha-3 codes (never by name); ISO_A3 is "-99" for some countries (e.g. France, Norway) so fall back.
    const code = [p.ISO_A3, p.ADM0_A3, p.ISO_A3_EH].map(c => (c ? ALIAS[c] ?? c : c)).find(c => c && c !== '-99' && codes.has(c))
    if (code) { p.__cca3 = code; if (!fm.has(code)) fm.set(code, f) }
  }
  const countries = a.map<Country>(r => {
    const x = bm.get(r.cca3) ?? { cca3: r.cca3 }
    const f = fm.get(r.cca3)
    return {
      cca2: r.cca2, cca3: r.cca3, name: r.name.common, official: r.name.official, capital: r.capital ?? [],
      continent: f?.properties.CONTINENT ?? fallbackContinent(r), region: r.region, subregion: r.subregion ?? '',
      population: offline ? null : r.population ?? null, area: r.area, flag: BASE + 'flags/' + r.cca3.toLowerCase() + '.svg',
      languages: Object.values((x as RestB).languages ?? {}),
      currencies: Object.entries((x as RestB).currencies ?? {}).map(([code, v]) => ({ code, name: v.name, symbol: v.symbol ?? '' })),
      timezones: (x as RestB).timezones ?? [], borders: (x as RestB).borders ?? [],
      lat: r.latlng?.[0] ?? 0, lng: r.latlng?.[1] ?? 0, landlocked: !!(x as RestB).landlocked,
      tld: (x as RestB).tld ?? [], drivingSide: (x as RestB).car?.side, feature: f,
    }
  }).sort((p, q) => p.name.localeCompare(q.name))
  return { countries, features, offline }
}

interface RawCity { properties: { name: string; adm0_a3: string; adm1name?: string; pop_max?: number } }
let cityP: Promise<RawCity[]> | null = null
/** Major cities from Natural Earth populated places (50m). Population = Natural Earth "pop_max" estimate. */
export async function getCities(cca3: string): Promise<City[]> {
  cityP ??= fetch(BASE + 'data/places.geojson').then(r => { if (!r.ok) throw new Error('cities'); return r.json() }).then(j => j.features as RawCity[])
  const all = await cityP.catch(e => { cityP = null; throw e })
  const seen = new Set<string>()
  return all
    .filter(f => (ALIAS[f.properties.adm0_a3] ?? f.properties.adm0_a3) === cca3 && (f.properties.pop_max ?? 0) > 0)
    .sort((p, q) => (q.properties.pop_max ?? 0) - (p.properties.pop_max ?? 0))
    .filter(f => !seen.has(f.properties.name) && !!seen.add(f.properties.name))
    .slice(0, 8)
    .map(f => ({ name: f.properties.name, region: f.properties.adm1name ?? '', population: f.properties.pop_max ?? 0 }))
}
