// Read-only checks on a WGS84 layer. Tolerances are metres, converted with 1 degree of latitude = 111,320 m (adequate for snapping-scale tolerances).
import { haversine } from './geodesy.js';
import { bboxOf, bboxIntersect } from './spatial-query.js';
import { nearestOnSegment } from '../edit/snap.js';
const M_PER_DEG = 111320, rad = Math.PI / 180, MAX_POLY = 3000;
const parts = g => g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : [];
export function duplicateFeatures(F) { const m = new Map(); F.forEach((f, i) => { if (!f.geometry) return; const k = JSON.stringify([f.geometry.type, f.geometry.coordinates ?? f.geometry.geometries]); m.set(k, [...(m.get(k) || []), i]); });
  return [...m.values()].filter(a => a.length > 1).map(indices => ({ type: 'duplicate', indices, msg: `Features ${indices.join(', ')} have identical geometry` })); }
export function nearPoints(F, tolM) { const tol = tolM / M_PER_DEG, grid = new Map(), out = [], pts = F.map((f, i) => ({ i, c: f.geometry?.type === 'Point' ? f.geometry.coordinates : null })).filter(p => p.c), key = (x, y) => `${x},${y}`;
  for (const p of pts) { const cx = Math.floor(p.c[0] / tol), cy = Math.floor(p.c[1] / tol); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of grid.get(key(cx + dx, cy + dy)) || []) {
    const d = haversine(p.c, q.c); if (d > 0 && d <= tolM) out.push({ type: 'near-duplicate point', indices: [q.i, p.i], msg: `Points ${q.i} and ${p.i} are ${d.toFixed(2)} m apart` }); }
    const k = key(cx, cy); grid.set(k, [...(grid.get(k) || []), p]); } return out; }
/** Grid over all line segments. near(p, skip) -> Map(featureIndex -> distance in x-scaled degrees) of features with a segment within tolM of p.
 *  The cell is at least 4x the tolerance and at least 1/400 of the longest segment, so the work per segment stays bounded. */
export function buildSegmentGrid(F, tolM) { const tol = tolM / M_PER_DEG, segs = []; let lat0 = null;
  F.forEach((f, i) => parts(f.geometry).forEach(a => { lat0 = lat0 ?? a[0][1]; for (let s = 0; s < a.length - 1; s++) segs.push({ i, a: a[s], b: a[s + 1] }); })); if (lat0 === null) return { near: () => new Map(), tol };
  const k = Math.cos(lat0 * rad); let longest = 0; for (const s of segs) longest = Math.max(longest, Math.hypot((s.b[0] - s.a[0]) * k, s.b[1] - s.a[1]));
  const cell = Math.max(tol * 4, longest / 400, 1e-7), grid = new Map(), key = (x, y) => `${x},${y}`;
  for (const s of segs) { const x1 = s.a[0] * k, y1 = s.a[1], x2 = s.b[0] * k, y2 = s.b[1], n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (cell / 2))), seen = new Set(); // sample along the segment and register the 3x3 cells around each sample
    for (let t = 0; t <= n; t++) { const cx = Math.floor((x1 + (x2 - x1) * t / n) / cell), cy = Math.floor((y1 + (y2 - y1) * t / n) / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const kk = key(cx + dx, cy + dy); if (!seen.has(kk)) { seen.add(kk); (grid.get(kk) || grid.set(kk, []).get(kk)).push(s); } } } }
  return { tol, near: (p, skip) => { const best = new Map(); for (const s of grid.get(key(Math.floor(p[0] * k / cell), Math.floor(p[1] / cell))) || []) { if (s.i === skip) continue;
    const d = nearestOnSegment(p, s.a, s.b, k).d; if (d <= tol && (!best.has(s.i) || d < best.get(s.i))) best.set(s.i, d); } return best; } }; }
/** Line ends that are not within tolM of any other feature's line. In a pipe or road network the real terminals are legitimate free ends; unexpected ones are gaps. */
export function freeEnds(F, tolM) { const g = buildSegmentGrid(F, tolM), out = [];
  F.forEach((f, i) => parts(f.geometry).forEach(a => { const first = a[0], last = a.at(-1); if (first[0] === last[0] && first[1] === last[1]) return; // a closed loop has no ends
    [first, last].forEach(p => { if (!g.near(p, i).size) out.push({ type: 'free end', indices: [i], msg: `Feature ${i} has a free end at ${p[0].toFixed(6)}, ${p[1].toFixed(6)}` }); }); })); return out; }
export function polygonOverlaps(F, turf, minAreaM2 = 1) { const poly = F.map((f, i) => ({ f, i })).filter(({ f }) => /Polygon$/.test(f.geometry?.type || '')); if (poly.length > MAX_POLY) return { issues: [], note: `Overlap check skipped: more than ${MAX_POLY} polygons` };
  const bb = poly.map(({ f }) => bboxOf(f.geometry)), issues = []; for (let a = 0; a < poly.length; a++) for (let b = a + 1; b < poly.length; b++) { if (!bboxIntersect(bb[a], bb[b])) continue;
    try { const r = turf.intersect(poly[a].f, poly[b].f); if (r) { const area = turf.area(r); if (area >= minAreaM2) issues.push({ type: 'overlap', indices: [poly[a].i, poly[b].i], msg: `Polygons ${poly[a].i} and ${poly[b].i} overlap by ${area.toFixed(1)} m2` }); } } catch (e) { issues.push({ type: 'check failed', indices: [poly[a].i, poly[b].i], msg: `Polygons ${poly[a].i} and ${poly[b].i}: ${e.message}` }); } }
  return { issues, note: '' }; }
/** Runs every check that applies to the layer. Gaps and slivers between polygons are not checked. */
export function checkLayer(F, { tolM = 1, turf = null } = {}) { const issues = [...duplicateFeatures(F)], notes = [];
  if (F.some(f => f.geometry?.type === 'Point')) issues.push(...nearPoints(F, tolM)); if (F.some(f => /LineString$/.test(f.geometry?.type || ''))) issues.push(...freeEnds(F, tolM));
  if (F.some(f => /Polygon$/.test(f.geometry?.type || ''))) { if (!turf) notes.push('Overlap check needs Turf.js'); else { const r = polygonOverlaps(F, turf); issues.push(...r.issues); if (r.note) notes.push(r.note); } }
  const counts = {}; issues.forEach(x => { counts[x.type] = (counts[x.type] || 0) + 1; }); return { issues, indices: [...new Set(issues.flatMap(x => x.indices))].sort((a, b) => a - b), counts, notes }; }
