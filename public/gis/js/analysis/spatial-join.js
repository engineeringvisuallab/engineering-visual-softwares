import { bboxOf, pointInPolygon } from './spatial-query.js';
import { mergeProps } from './overlay.js';
/** Copies the attributes of the polygon containing each point onto the point (first polygon wins if several contain it; clashing names get a b_ prefix). Unmatched points keep their own attributes only. */
export function joinPointsToPolygons(P, Z) { const polys = Z.filter(f => /Polygon$/.test(f.geometry?.type || '')).map(f => ({ f, b: bboxOf(f.geometry) })), errors = [], features = []; let ambiguous = 0, unmatched = 0;
  if (!polys.length) return { features, errors: ['Second layer has no polygon features'], ambiguous, unmatched };
  P.forEach((f, i) => { if (f.geometry?.type !== 'Point') return errors.push(`Feature ${i}: not a point`); const c = f.geometry.coordinates;
    const hits = polys.filter(z => c[0] >= z.b[0] && c[0] <= z.b[2] && c[1] >= z.b[1] && c[1] <= z.b[3] && pointInPolygon(c, z.f.geometry)); if (hits.length > 1) ambiguous++; if (!hits.length) unmatched++;
    features.push({ type: 'Feature', properties: hits.length ? mergeProps(f.properties, hits[0].f.properties) : { ...f.properties }, geometry: f.geometry }); }); return { features, errors, ambiguous, unmatched }; }
