// Small ASCII DXF reader: every entity becomes polylines / texts, for preview and SVG.
type Pt = [number, number]
type Ent = { type: string; g: [number, string][]; sub: Ent[] }
export type Drawing = {
  lines: { pts: Pt[]; layer: string }[]
  texts: { at: Pt; h: number; rot: number; s: string }[]
  box: [number, number, number, number]
  units: number
  skipped: string[]
}

export function parseDxf(src: string): Drawing {
  if (src.startsWith('AutoCAD Binary')) throw new Error('Binary DXF. ASCII DXF hisebe save korun.')
  const raw = src.split(/\r?\n/)
  const blocks: Record<string, { base: Pt; ents: Ent[] }> = {}
  const top: Ent[] = []
  let section = '', units = 0, head = ''
  let cur: Ent | null = null, block = '', poly: Ent | null = null
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const c = Number(raw[i].trim()), v = raw[i + 1].trim()
    if (c === 0) {
      cur = null
      if (v === 'SECTION' || v === 'ENDSEC' || v === 'EOF') { section = ''; continue }
      if (section !== 'ENTITIES' && section !== 'BLOCKS') continue
      cur = { type: v, g: [], sub: [] }
      if (v === 'BLOCK') block = '?'
      else if (v === 'ENDBLK') { block = ''; cur = null }
      else if (v === 'VERTEX') poly?.sub.push(cur)
      else if (v === 'SEQEND') poly = null
      else {
        if (v === 'POLYLINE') poly = cur
        if (section === 'ENTITIES') top.push(cur)
        else if (blocks[block]) blocks[block].ents.push(cur)
      }
    } else if (c === 2 && !section) section = v
    else if (section === 'HEADER') {
      if (c === 9) head = v
      else if (head === '$INSUNITS') units = Number(v)
    } else if (cur) {
      cur.g.push([c, v])
      if (cur.type === 'BLOCK') {
        if (c === 2) { block = v; blocks[v] = { base: [0, 0], ents: [] } }
        if (c === 10 && blocks[block]) blocks[block].base[0] = Number(v)
        if (c === 20 && blocks[block]) blocks[block].base[1] = Number(v)
      }
    }
  }

  const out: Drawing = { lines: [], texts: [], box: [Infinity, Infinity, -Infinity, -Infinity], units, skipped: [] }
  const skipped = new Set<string>()
  const grow = ([x, y]: Pt) => {
    const b = out.box
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y)
  }
  const arc = (cx: number, cy: number, r: number, a: number, sweep: number): Pt[] => {
    const n = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 36)))
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = a + (sweep * i) / n
      return [cx + r * Math.cos(t), cy + r * Math.sin(t)] as Pt
    })
  }
  const turn = (a: number, b: number) => ((b - a) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI

  const walk = (ents: Ent[], tf: (p: Pt) => Pt, scale: number, rotation: number, depth: number, parent: string) => {
    for (const e of ents) {
      const get = (c: number, d = 0) => { const f = e.g.find((x) => x[0] === c); return f ? Number(f[1]) : d }
      const str = (c: number) => e.g.find((x) => x[0] === c)?.[1] ?? ''
      if (get(67) === 1) continue // paper space
      const layer = str(8) === '0' && parent ? parent : str(8)
      const flip = get(230, 1) < 0 ? -1 : 1
      const push = (pts: Pt[], mirror = 1) => {
        const p = pts.map(([x, y]) => tf([x * mirror, y]))
        p.forEach(grow)
        if (p.length > 1) out.lines.push({ pts: p, layer })
      }
      const bulged = (v: { p: Pt; b: number }[], closed: boolean) => {
        if (!v.length) return
        const pts: Pt[] = [v[0].p]
        for (let i = 0; i < v.length - (closed ? 0 : 1); i++) {
          const { p: a, b } = v[i], z = v[(i + 1) % v.length].p
          if (b) {
            const k = (1 - b * b) / (4 * b), dx = z[0] - a[0], dy = z[1] - a[1]
            const cx = (a[0] + z[0]) / 2 - k * dy, cy = (a[1] + z[1]) / 2 + k * dx
            pts.push(...arc(cx, cy, Math.hypot(a[0] - cx, a[1] - cy), Math.atan2(a[1] - cy, a[0] - cx), 4 * Math.atan(b)).slice(1))
          } else pts.push(z)
        }
        push(pts, flip)
      }
      const insert = (name: string, at: Pt, sx: number, sy: number, rot: number, mirror: number) => {
        const b = blocks[name]
        if (!b || depth > 8) return
        const cos = Math.cos(rot), sin = Math.sin(rot)
        walk(b.ents, ([x, y]) => {
          const u = (x - b.base[0]) * sx, w = (y - b.base[1]) * sy
          return tf([(at[0] + u * cos - w * sin) * mirror, at[1] + u * sin + w * cos])
        }, scale * Math.abs(sx), rotation + rot, depth + 1, layer)
      }
      const rad = Math.PI / 180
      switch (e.type) {
        case 'LINE': push([[get(10), get(20)], [get(11), get(21)]]); break
        case 'CIRCLE': push(arc(get(10), get(20), get(40), 0, 2 * Math.PI), flip); break
        case 'ARC': push(arc(get(10), get(20), get(40), get(50) * rad, turn(get(50) * rad, get(51) * rad)), flip); break
        case 'LWPOLYLINE': {
          const v: { p: Pt; b: number }[] = []
          for (const [c, s] of e.g) {
            if (c === 10) v.push({ p: [Number(s), 0], b: 0 })
            else if (c === 20 && v.length) v[v.length - 1].p[1] = Number(s)
            else if (c === 42 && v.length) v[v.length - 1].b = Number(s)
          }
          bulged(v, (get(70) & 1) === 1); break
        }
        case 'POLYLINE':
          bulged(e.sub.map((s) => {
            const n = (c: number) => Number(s.g.find((x) => x[0] === c)?.[1] ?? 0)
            return { p: [n(10), n(20)] as Pt, b: n(42) }
          }), (get(70) & 1) === 1); break
        case 'ELLIPSE': {
          const cx = get(10), cy = get(20), mx = get(11), my = get(21), k = get(40) * flip
          const a = get(41), sweep = turn(a, get(42, 2 * Math.PI))
          push(arc(0, 0, 1, a, sweep).map(([c, s]) => [cx + mx * c - my * k * s, cy + my * c + mx * k * s])); break
        }
        case 'SPLINE': { // approximation: through fit points, else control points
          const code = e.g.some((x) => x[0] === 11) ? 11 : 10
          const pts: Pt[] = []
          for (const [c, s] of e.g) {
            if (c === code) pts.push([Number(s), 0])
            else if (c === code + 10 && pts.length) pts[pts.length - 1][1] = Number(s)
          }
          push(pts); break
        }
        case 'TEXT': case 'MTEXT': {
          const at = tf([get(10) * flip, get(20)])
          const s = e.g.filter((x) => x[0] === 3 || x[0] === 1).map((x) => x[1]).join('')
            .replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;\\]*;|[{}]/g, '')
            .replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±')
          grow(at); out.texts.push({ at, h: get(40, 2.5) * scale, rot: get(50) + rotation / rad, s }); break
        }
        case 'INSERT': insert(str(2), [get(10), get(20)], get(41, 1), get(42, 1), get(50) * rad, flip); break
        case 'DIMENSION': walk(blocks[str(2)]?.ents ?? [], tf, scale, rotation, depth + 1, layer); break
        case 'ATTDEF': case 'POINT': case 'VIEWPORT': break
        default: skipped.add(e.type)
      }
    }
  }
  walk(top, (p) => p, 1, 0, 0, '')
  out.skipped = [...skipped]
  if (!out.lines.length) throw new Error('Model space e kono drawing paoa jayni.')
  return out
}

export function toSvg(d: Drawing, ink = '#111', bg = '#fff') {
  const [x0, y0, x1, y1] = d.box
  const pad = Math.max(x1 - x0, y1 - y0, 1) * 0.05
  const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad
  const X = (x: number) => +(x - x0 + pad).toFixed(3), Y = (y: number) => +(y1 - y + pad).toFixed(3)
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const lines = d.lines.map((l) => {
    const dash = /center|hidden/i.test(l.layer) ? ` stroke-dasharray="${/center/i.test(l.layer) ? '12 3 3 3' : '6 4'}"` : ''
    return `<polyline points="${l.pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" vector-effect="non-scaling-stroke"${dash}/>`
  }).join('')
  const texts = d.texts.map((t) => `<text x="${X(t.at[0])}" y="${Y(t.at[1])}" font-size="${t.h}" transform="rotate(${-t.rot} ${X(t.at[0])} ${Y(t.at[1])})">${esc(t.s)}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm" style="background:${bg}"><g fill="none" stroke="${ink}" stroke-width="1">${lines}</g><g fill="${ink}" font-family="sans-serif">${texts}</g></svg>`
}
