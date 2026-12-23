// Geometria: minden mm-ben, y lefelé nő. A helyiség sokszöge az óramutató járása szerint áll, így a falak belülről nézve balról jobbra futnak.
export const terulet = p => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
export const rendez = p => { p = p.filter(([x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return Math.hypot(a - x, b - y) > 1; }); return terulet(p) < 0 ? p.reverse() : p; };
export const falak = s => s.p.map((a, i) => { const b = s.p[(i + 1) % s.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, nx = -dy, ny = dx;
  return { s, i, a, b, L, dx, dy, nx, ny, f: (Math.round(Math.atan2(nx, -ny) * 180 / Math.PI) + 360) % 360, nyitott: !!s.ny?.includes(i) }; });
export const pont = (f, u) => [f.a[0] + f.dx * u, f.a[1] + f.dy * u];
export const vetit = (f, x, y) => ({ u: (x - f.a[0]) * f.dx + (y - f.a[1]) * f.dy, d: (x - f.a[0]) * f.nx + (y - f.a[1]) * f.ny });
export const bent = (p, x, y) => { let b = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) b = !b; return b; };
// a falhoz tartozó nyílások: párhuzamosak, és a falsík mögött legfeljebb falvastagságnyira vannak
export const nyilasok = (T, f) => T.nyil.filter(o => (Math.abs(f.dx) < .5) === !!o.v).map(o => { const q = vetit(f, o.x, o.y); return { o, d: q.d, u0: q.u - o.w / 2, u1: q.u + o.w / 2, y0: (o.p || 0), y1: (o.p || 0) + o.m }; })
  .filter(q => q.d <= 80 && q.d >= -480 && q.u1 > 50 && q.u0 < f.L - 50).map(q => ({ ...q, u0: Math.max(0, q.u0), u1: Math.min(f.L, q.u1) })).sort((a, b) => a.u0 - b.u0);
export const falon = (T, f, e) => { if (e.f == null || Math.abs((e.f - f.f + 540) % 360 - 180) > 5) return null; const q = vetit(f, e.x, e.y); return Math.abs(q.d) < 8 && q.u > -5 && q.u < f.L + 5 ? q.u : null; };
export const falE = (T, e) => { if (e.f == null) return null; for (const s of T.szobak) for (const f of falak(s)) { const u = falon(T, f, e); if (u != null) return { f, u }; } return null; };
export const szobaE = (T, e) => falE(T, e)?.f.s || T.szobak.filter(s => bent(s.p, e.x, e.y)).sort((a, b) => terulet(a.p) - terulet(b.p))[0];
export const kozelFal = (T, x, y, tav) => { let j = null; for (const s of T.szobak) { const be = bent(s.p, x, y) ? 0 : 80; for (const f of falak(s)) { if (f.nyitott) continue; const q = vetit(f, x, y); if (q.u < -tav / 2 || q.u > f.L + tav / 2) continue; const d = Math.abs(q.d) + be + Math.max(0, -q.u, q.u - f.L); if (d <= tav && (!j || d < j.d)) j = { d, f, u: Math.min(f.L, Math.max(0, q.u)) }; } } return j; };
// távolság a falakig négy irányban a szobán belül: [bal, jobb, fel, le]
export const sugarak = (s, x, y) => { const R = [1e9, 1e9, 1e9, 1e9]; s.p.forEach(([a, b], i) => { const [c, d] = s.p[(i + 1) % s.p.length]; if (Math.abs(a - c) < 1) { if (y >= Math.min(b, d) && y <= Math.max(b, d)) { if (a <= x) R[0] = Math.min(R[0], x - a); if (a >= x) R[1] = Math.min(R[1], a - x); } } else if (Math.abs(b - d) < 1 && x >= Math.min(a, c) && x <= Math.max(a, c)) { if (b <= y) R[2] = Math.min(R[2], y - b); if (b >= y) R[3] = Math.min(R[3], b - y); } }); return R; };
