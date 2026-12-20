// Pipe-level connectivity: two pipes are connected when an end of one lies within tolM of the other (end-to-end or a T-junction). Pipes that merely cross are not connected.
import { buildSegmentGrid } from '../analysis/topology.js';
const parts = g => g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : [];
export function pipeGraph(F, tolM) { const grid = buildSegmentGrid(F, tolM), adj = F.map(() => new Set());
  F.forEach((f, i) => parts(f.geometry).forEach(a => [a[0], a.at(-1)].forEach(p => { for (const j of grid.near(p, i).keys()) { adj[i].add(j); adj[j].add(i); } }))); return { adj, grid }; }
/** Connected groups of line features, largest first. */
export function networkComponents(F, tolM) { const { adj } = pipeGraph(F, tolM), seen = new Set(), comps = [];
  F.forEach((f, i) => { if (!parts(f.geometry).length || seen.has(i)) return; const c = [i], q = [i]; seen.add(i); while (q.length) for (const n of adj[q.pop()]) if (!seen.has(n)) { seen.add(n); c.push(n); q.push(n); } comps.push(c.sort((a, b) => a - b)); });
  return { comps: comps.sort((a, b) => b.length - a.length), adj }; }
/** Each valve point is attached to its nearest pipe within tolM. Returns { byPipe: Map(pipe -> [valve indices]), unmatched: [valve indices] }. */
export function assignValves(valves, grid) { const byPipe = new Map(), unmatched = [];
  valves.forEach((v, i) => { if (v.geometry?.type !== 'Point') return unmatched.push(i); const m = grid.near(v.geometry.coordinates, -1); if (!m.size) return unmatched.push(i);
    const [pipe] = [...m].sort((a, b) => a[1] - b[1])[0]; byPipe.set(pipe, [...(byPipe.get(pipe) || []), i]); }); return { byPipe, unmatched }; }
/** Spreads from the failed pipes through the network and stops at pipes that carry a valve. A valve is modelled as closing the whole pipe it sits on (it may not be exactly at a junction). */
export function isolationTrace(adj, start, valvePipes) { const isolated = new Set(start), boundary = new Set(), q = [...start];
  while (q.length) for (const n of adj[q.pop()]) { if (isolated.has(n)) continue; if (valvePipes.has(n)) { boundary.add(n); continue; } isolated.add(n); q.push(n); } return { isolated, boundary }; }
