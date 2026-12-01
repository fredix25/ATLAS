import { useCallback, useEffect, useState } from 'react'

function useStoredList(key: string) {
  const [list, setList] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [] } catch { return [] }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(list)) } catch { /* ignore */ } }, [key, list])
  return [list, setList] as const
}
export function useFavorites() {
  const [list, setList] = useStoredList('atlas:favourites')
  const toggle = useCallback((c: string) => setList(l => (l.includes(c) ? l.filter(x => x !== c) : [c, ...l])), [setList])
  return { list, toggle, has: (c: string) => list.includes(c) }
}
export function useRecentlyViewed() {
  const [list, setList] = useStoredList('atlas:recent')
  const add = useCallback((c: string) => setList(l => [c, ...l.filter(x => x !== c)].slice(0, 10)), [setList])
  return { list, add }
}
