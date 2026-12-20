import { nearestOnSegment } from './snap.js';
const base = t => t.replace('Multi', ''), rad = Math.PI / 180, near = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
/** Same-type merge. Points and lines become Multi* geometries (no geometric union); polygons are unioned with Turf. Keeps the first feature's attributes and says if others differed. */
export function mergeFeatures(F, indices, turf) { const ix = [...indices].sort((a, b) => a - b), items = ix.map(i => F[i]); if (items.length < 2) throw new Error('Select at least 2 features to merge');
  const types = new Set(items.map(f => base(f.geometry.type))), t = [...types][0]; if (types.size !== 1 || !['Point', 'LineString', 'Polygon'].includes(t)) throw new Error('Merge needs features of the same geometry type (point, line or polygon)');
  let geometry; if (t === 'Polygon') { if (!turf) throw new Error('Turf.js is not loaded (needed to union polygons)'); let acc = items[0]; for (const f of items.slice(1)) acc = turf.union(acc, f); if (!acc?.geometry) throw new Error('Union failed'); geometry = acc.geometry; }
  else geometry = { type: 'Multi' + t, coordinates: items.flatMap(f => f.geometry.type.startsWith('Multi') ? f.geometry.coordinates : [f.geometry.coordinates]) };
  const first = JSON.stringify(items[0].properties), diff = items.slice(1).filter(f => JSON.stringify(f.properties) !== first).length;
  return { feature: { type: 'Feature', properties: { ...items[0].properties }, geometry }, note: diff ? `${diff} merged feature(s) had different attributes; the first selected feature's attributes were kept (Undo restores them)` : '' }; }
const mk = parts => parts.length === 1 ? { type: 'LineString', coordinates: parts[0] } : { type: 'MultiLineString', coordinates: parts };
/** Splits a line at the point of the line nearest to pos (must be within tol, in x-scaled degrees). Returns two geometries. Z is not interpolated for the new vertex. */
export function splitLine(g, pos, tol) { const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : null; if (!lines) throw new Error('Select a line feature to split');
  const k = Math.cos(pos[1] * rad); let best = null; lines.forEach((a, li) => { for (let i = 0; i < a.length - 1; i++) { const r = nearestOnSegment(pos, a[i], a[i + 1], k); if (!best || r.d < best.d) best = { d: r.d, li, i, pos: r.pos }; } });
  if (!best || best.d > tol) throw new Error('Click closer to the line'); const a = lines[best.li], p = best.pos; let before, after;
  const vi = near(p, a[best.i]) ? best.i : near(p, a[best.i + 1]) ? best.i + 1 : -1;
  if (vi >= 0) { before = a.slice(0, vi + 1); after = a.slice(vi); } else { before = [...a.slice(0, best.i + 1), p]; after = [p, ...a.slice(best.i + 1)]; }
  if (before.length < 2 || after.length < 2) throw new Error('Cannot split at an end point of the line');
  return [mk([...lines.slice(0, best.li), before]), mk([after, ...lines.slice(best.li + 1)])]; }
