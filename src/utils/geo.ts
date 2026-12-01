/** Equirectangular SVG path (viewBox 0 0 360 180) for a Polygon/MultiPolygon geometry. */
export function geoPath(g: { type: string; coordinates: any }, dp = 1): string {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  let d = ''
  for (const poly of polys) for (const ring of poly) {
    ring.forEach(([x, y]: number[], i: number) => { d += (i ? 'L' : 'M') + (x + 180).toFixed(dp) + ' ' + (90 - y).toFixed(dp) })
    d += 'Z'
  }
  return d
}
export const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const fmt = (n: number) => n.toLocaleString('en-US')
