// Runs before dev/build: lists the files in blocks/files and compiles the DXF reader.
import { readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { transformWithOxc, transformWithEsbuild } from 'vite'
const dir = 'public/library/blocks'
const files = {}
for (const f of readdirSync(`${dir}/files`).sort()) {
  const id = f.match(/^EVME-\d{3}/i)?.[0].toUpperCase()
  if (id) (files[id] ??= []).push(f)
}
writeFileSync(`${dir}/files.json`, JSON.stringify(files))
const ts = readFileSync('src/blocks/dxf.ts', 'utf8')
const run = transformWithOxc ?? transformWithEsbuild
writeFileSync(`${dir}/dxf.js`, (await run(ts, 'dxf.ts')).code)
