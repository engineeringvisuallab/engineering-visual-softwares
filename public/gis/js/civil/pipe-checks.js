import { lengthM } from './assets.js';
const r3 = v => v === null || v === undefined ? null : Math.round(v * 1000) / 1000, num = v => typeof v === 'number' && isFinite(v);
/** Gradient and cover per pipe from mapped invert levels. opts: gravity (check fall), minGradPct, maxGradPct, minCoverM, maxCoverM (null = not checked). groundAt(lon, lat) -> metres or null.
 *  Cover is measured to the pipe crown: ground - invert - diameter (diameter taken as the full outside size; wall thickness is not modelled). Gradient = (start invert - end invert) / length. */
export function pipeLevelCheck(F, civil, opts, groundAt) { const m = civil.map; if (!m.invert_start_m || !m.invert_end_m) throw new Error('Map "Invert level start" and "Invert level end" in the Civil Engineering panel first'); const rows = [];
  F.forEach((f, i) => { const g = f.geometry; if (!/LineString$/.test(g?.type || '')) return; const p = f.properties || {}, flags = [], L = lengthM(g), parts = g.type === 'LineString' ? [g.coordinates] : g.coordinates, st = parts[0][0], en = parts.at(-1).at(-1);
    const s = p[m.invert_start_m], e = p[m.invert_end_m], dia = m.diameter_mm && num(p[m.diameter_mm]) ? p[m.diameter_mm] / 1000 : 0; let grad = null;
    if (!num(s) || !num(e)) flags.push('missing invert levels'); else if (L > 0) { grad = (s - e) / L * 100;
      if (opts.gravity) { if (grad < 0) flags.push('uphill: invert rises from start to end'); else { if (num(opts.minGradPct) && grad < opts.minGradPct) flags.push('gradient below minimum'); if (num(opts.maxGradPct) && grad > opts.maxGradPct) flags.push('gradient above maximum'); } } }
    const gs = groundAt ? groundAt(st[0], st[1]) : null, ge = groundAt ? groundAt(en[0], en[1]) : null, cs = num(gs) && num(s) ? gs - s - dia : null, ce = num(ge) && num(e) ? ge - e - dia : null;
    const wantCover = num(opts.minCoverM) || num(opts.maxCoverM); if (wantCover && (cs === null || ce === null) && num(s) && num(e)) flags.push('no ground level for cover check');
    [['start', cs], ['end', ce]].forEach(([w, c]) => { if (c === null) return; if (num(opts.minCoverM) && c < opts.minCoverM) flags.push(`cover below minimum at ${w}`); if (num(opts.maxCoverM) && c > opts.maxCoverM) flags.push(`cover above maximum at ${w}`); });
    rows.push({ index: i, asset_id: m.asset_id ? p[m.asset_id] ?? '' : '', length_m: r3(L), gradient_pct: r3(grad), ground_start_m: r3(gs), ground_end_m: r3(ge), cover_start_m: r3(cs), cover_end_m: r3(ce), flags }); }); return rows; }
