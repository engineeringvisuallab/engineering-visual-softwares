import { useEffect, useMemo, useState } from 'react'
import { Download, FileText, Search, X } from 'lucide-react'
import equipment from './equipment.json'
import documents from './documents.json'
import { parseDxf, toSvg, type Drawing } from './dxf'

// Any .dxf in ./dxf whose name starts with an equipment ID shows up automatically.
const files = import.meta.glob('./dxf/*.{dxf,DXF}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const byId: Record<string, { name: string; url: string }[]> = {}
for (const [path, url] of Object.entries(files)) {
  const name = path.split('/').pop()!
  const id = name.match(/^EVME-\d{3}/i)?.[0].toUpperCase()
  if (id) (byId[id] ??= []).push({ name, url })
}
type Item = (typeof equipment)[number]

const card = 'rounded-2xl border border-slate-500/20 bg-slate-500/5'
const btn = 'inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40'

function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function savePng(d: Drawing, name: string) {
  const [x0, y0, x1, y1] = d.box
  const ratio = (y1 - y0 || 1) / (x1 - x0 || 1)
  const w = ratio > 1 ? 3000 / ratio : 3000, h = w * ratio
  const img = new Image()
  const svg = toSvg(d).replace(/width="[^"]*" height="[^"]*"/, `width="${w}" height="${h}"`)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  img.onload = () => {
    const c = document.createElement('canvas')
    c.width = img.width; c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
    URL.revokeObjectURL(url)
    c.toBlob((b) => b && save(b, name), 'image/png')
  }
  img.src = url
}

function Viewer({ item, onClose }: { item: Item; onClose: () => void }) {
  const list = byId[item.id]
  const [file, setFile] = useState(list[0])
  const [state, setState] = useState<{ d?: Drawing; raw?: Blob; error?: string }>({})
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    let live = true
    setState({}); setZoom(1)
    fetch(file.url)
      .then(async (r) => {
        if (!r.ok) throw new Error('File load hoyni.')
        const raw = await r.blob()
        // Old DXF versions are not UTF-8; names with symbols may differ in preview only.
        const d = parseDxf(await raw.text())
        if (live) setState({ d, raw })
      })
      .catch((e: Error) => live && setState({ error: e.message }))
    return () => { live = false }
  }, [file])
  const { d, raw, error } = state
  const base = file.name.replace(/\.dxf$/i, '')
  const src = useMemo(() => (d ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toSvg(d, '#e2e8f0', '#0b1220'))}` : ''), [d])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-5xl flex-col gap-3 rounded-2xl border border-white/10 bg-[#0b1220] p-4 text-slate-100" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">{item.id} · {item.name}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {list.length > 1 && (
          <select value={file.name} onChange={(e) => setFile(list.find((f) => f.name === e.target.value)!)} className="rounded-lg border border-white/15 bg-slate-900 p-2 text-sm">
            {list.map((f) => <option key={f.name}>{f.name}</option>)}
          </select>
        )}
        <div className="h-[55vh] overflow-auto rounded-xl border border-white/10">
          {d ? <img src={src} alt={item.name} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%`, maxWidth: 'none' }} className="object-contain" />
            : <p className="p-6 text-sm text-slate-400">{error ?? 'Loading…'}</p>}
        </div>
        {d && (
          <>
            <label className="flex items-center gap-2 text-xs text-slate-400">Zoom <input type="range" min={1} max={6} step={0.25} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="flex-1" /></label>
            <p className="text-xs text-slate-400">Extent: {(d.box[2] - d.box[0]).toFixed(1)} × {(d.box[3] - d.box[1]).toFixed(1)} {d.units === 4 ? 'mm' : 'units'}</p>
            {d.units !== 4 && <p className="text-xs text-amber-300">Ei file er unit mm set kora nei (INSUNITS = {d.units}). CAD e UNITS → Millimeters kore abar save korun.</p>}
            {d.skipped.length > 0 && <p className="text-xs text-amber-300">Preview/SVG/PNG te nei: {d.skipped.join(', ')}. DXF file e sob thik ache.</p>}
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={!raw} onClick={() => save(raw!, file.name)}><Download size={15} />DXF</button>
          <button type="button" className={btn} disabled={!d} onClick={() => save(new Blob([toSvg(d!)], { type: 'image/svg+xml' }), `${base}.svg`)}>SVG</button>
          <button type="button" className={btn} disabled={!d} onClick={() => savePng(d!, `${base}.png`)}>PNG</button>
        </div>
      </div>
    </div>
  )
}

export default function ResourcesPage() {
  const [tab, setTab] = useState<'blocks' | 'docs'>('blocks')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState<Item | null>(null)
  const has = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase())
  const cats = ['All', ...new Set(equipment.map((e) => e.category))]
  const blocks = equipment
    .filter((e) => (cat === 'All' || e.category === cat) && has(`${e.id} ${e.name}`))
    .sort((a, b) => Number(!!byId[b.id]) - Number(!!byId[a.id]))
  const docs = documents.filter((r) => has(`${r.name} ${r.type}`))
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-[#0b1220] via-[#14204a] to-[#2e1a5e] p-8 text-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">EVLab Resources</p>
        <h1 className="mt-2 font-display text-3xl font-bold">CAD Blocks & Standard Drawings</h1>
        <p className="mt-2 text-sm text-slate-300">All dimensions in mm · {Object.keys(byId).length} of {equipment.length} blocks ready · DXF, SVG, PNG</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(['blocks', 'docs'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={tab === t ? btn : `${card} px-4 py-2 text-sm`}>{t === 'blocks' ? 'Block Library' : 'Documents'}</button>
        ))}
        <div className={`${card} ml-auto flex items-center gap-2 px-3 py-2`}><Search size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" className="bg-transparent text-sm outline-none" /></div>
        {tab === 'blocks' && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className="rounded-xl border border-slate-500/20 bg-[var(--bg-primary)] p-2 text-sm">
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tab === 'blocks' ? blocks.map((e) => (
          <button key={e.id} type="button" disabled={!byId[e.id]} onClick={() => setOpen(e)} className={`${card} p-4 text-left transition enabled:hover:-translate-y-0.5 enabled:hover:border-blue-500/60 disabled:opacity-60`}>
            <span className="font-mono text-xs text-blue-500">{e.id}</span>
            <span className="mt-1 block font-semibold">{e.name}</span>
            <span className="mt-1 block text-xs opacity-60">{e.category}</span>
            <span className={`mt-3 inline-block rounded-full px-2 py-0.5 text-[11px] ${byId[e.id] ? 'bg-emerald-500/20 text-emerald-500' : 'bg-slate-500/15'}`}>{byId[e.id] ? `DXF ready (${byId[e.id].length})` : 'Planned'}</span>
          </button>
        )) : docs.map((r) => (
          <div key={r.id} className={`${card} p-4`}>
            <FileText size={18} className="text-violet-500" />
            <p className="mt-2 font-semibold">{r.name}</p>
            <p className="mt-1 text-xs opacity-60">{r.description}</p>
            <p className="mt-3 text-[11px] opacity-70">{r.type} · {r.fileFormat} · Coming soon</p>
          </div>
        ))}
      </div>
      {open && <Viewer item={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
