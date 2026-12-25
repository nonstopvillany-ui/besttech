// Méretezett vonalas rajzok SVG-ben: alaprajz, elölnézet, két metszet. Egység: milliméter.
import { SZOBA } from './model.js';
const KEK = '#1f49d6', INK = '#26231f', fx = v => Math.round(v * 10) / 10;
function lap() {
  const S = []; let B = [1e9, 1e9, -1e9, -1e9]; const bel = (...p) => { for (let i = 0; i < p.length; i += 2) B = [Math.min(B[0], p[i]), Math.min(B[1], p[i + 1]), Math.max(B[2], p[i]), Math.max(B[3], p[i + 1])]; };
  const t = { B: () => B, rect(a, b, c, d, o = {}) { bel(a, b, c, d); S.push(`<rect x="${fx(Math.min(a, c))}" y="${fx(Math.min(b, d))}" width="${fx(Math.abs(c - a))}" height="${fx(Math.abs(d - b))}" fill="${o.f || 'none'}" stroke="${o.s || INK}" stroke-width="${o.v || 3}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`); },
    vonal(a, b, c, d, o = {}) { bel(a, b, c, d); S.push(`<path d="M${fx(a)} ${fx(b)}L${fx(c)} ${fx(d)}" stroke="${o.s || INK}" stroke-width="${o.v || 3}" fill="none"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`); },
    ut(d, o = {}) { S.push(`<path d="${d}" stroke="${o.s || INK}" stroke-width="${o.v || 3}" fill="${o.f || 'none'}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`); },
    kor(x, y, r, o = {}) { bel(x - r, y - r, x + r, y + r); S.push(`<circle cx="${fx(x)}" cy="${fx(y)}" r="${r}" fill="${o.f || 'none'}" stroke="${o.s || INK}" stroke-width="${o.v || 3}"/>`); },
    tx(x, y, s, m, o = {}) { const w = String(s).length * m * .3; if (o.fel) bel(x - m / 2, y - w, x + m / 2, y + w); else bel(x - (o.a === 'start' ? 0 : w), y - m / 2, x + (o.a === 'start' ? 2 : 1) * w, y + m / 2); S.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${m}" text-anchor="${o.a || 'middle'}" dominant-baseline="central" fill="${o.c || INK}" font-weight="${o.w || 400}"${o.fel ? ` transform="rotate(-90 ${fx(x)} ${fx(y)})"` : ''}>${s}</text>`); },
    // méretlánc: P pontok, vízszintes (y = q) vagy függőleges (x = q)
    lanc(P, q, fugg, m, ki = 1) { const s = m * .28; P.forEach((p, i) => { fugg ? this.vonal(q - s, p, q + s, p, { s: KEK, v: m / 14 }) : this.vonal(p, q - s, p, q + s, { s: KEK, v: m / 14 }); if (!i) return; const o = P[i - 1], d = Math.abs(p - o), k = (p + o) / 2; fugg ? this.vonal(q, o, q, p, { s: KEK, v: m / 14 }) : this.vonal(o, q, p, q, { s: KEK, v: m / 14 }); const sz = String(fx(d)).replace('.', ',').length * m * .62; if (fugg) this.tx(q + ki * m * .75, k, String(Math.round(d)), m, { c: KEK, w: 600, fel: sz < d }); else this.tx(k, q + ki * m * .75, String(Math.round(d)), m, { c: KEK, w: 600, fel: 0 }); }); },
    kesz(cim, perem = 40) { const [a, b, c, d] = B, v = [a - perem, b - perem, c - a + 2 * perem, d - b + 2 * perem].map(fx); return { v, s: (x = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}" role="img" aria-label="${cim}" font-family="Avenir Next,Segoe UI,Arial,sans-serif" ${x}>${S.join('')}</svg>` }; } };
  return t;
}
const FA = '#e6d3b8', FAL = '#d9d6cf', GEP = '#dfe3e6';
export function alaprajz(e) {
  const R = lap(), { M } = e, W = M.w, m = 90, F = 100, A = e.adat, f = (a, b, c, d) => R.rect(a, b, c, d, { f: FAL, v: 4 }); let z = 0;
  f(-F, -F, W + F, 0); f(-F, 0, 0, SZOBA.bal); for (const [a, h] of SZOBA.ajtok) { f(W, z, W + F, a); z = a + h; } f(W, z, W + F, SZOBA.jobb); const [ba, bh] = SZOBA.balAjto; f(-ba, SZOBA.bal - F, -F, SZOBA.bal); f(-SZOBA.balVeg, SZOBA.bal - F, -ba - bh, SZOBA.bal);
  R.rect(A.belso[0], A.kz, A.belso[1], A.z1, { f: FA }); R.rect(0, 0, W, M.gep, { f: GEP, d: '16 10' }); R.tx(W / 2, M.gep / 2, 'gépészet', m); R.tx(W / 2, (A.kz + A.z1) / 2, 'szekrény', m * .9);
  const [a1, h1] = SZOBA.ajtok[0]; R.ut(`M${W} ${a1 + h1}L${W + h1} ${a1 + h1}A${h1} ${h1} 0 0 0 ${W} ${a1}`, { s: '#8d8678', d: '14 10' }); R.vonal(W, a1 + h1, W + h1, a1 + h1, { v: 8 }); R.tx(W + h1 * .5, a1 + h1 * .72, 'fürdő', m);
  R.kor(...SZOBA.lampa, 70); R.vonal(SZOBA.lampa[0] - 50, SZOBA.lampa[1] - 50, SZOBA.lampa[0] + 50, SZOBA.lampa[1] + 50); R.vonal(SZOBA.lampa[0] - 50, SZOBA.lampa[1] + 50, SZOBA.lampa[0] + 50, SZOBA.lampa[1] - 50); R.tx(SZOBA.lampa[0], SZOBA.lampa[1] + 140, 'lámpa', m * .8);
  R.lanc([0, W], -230, false, m, -1); R.lanc([0, SZOBA.bal], -260, true, m, -1); const J = [0]; for (const [a, h] of SZOBA.ajtok) J.push(a, a + h); J.push(SZOBA.jobb); R.lanc(J, W + 1150, true, m); R.lanc([-SZOBA.balVeg, -ba - bh, -ba, 0], SZOBA.bal + 170, false, m); return R.kesz('Alaprajz méretekkel', 90);
}
export function elol(e, zart) {
  const R = lap(), { M } = e, m = 62, A = e.adat, y = v => -v, rend = ['K', 'T', 'P', 'A', 'F'], C = { keret: FA, belso: '#f6f3ec', front: '#d9bd97', hat: '#efe9dd', lamella: '#c9a57a', fem: '#77797b', led: '#ffd98a' };
  R.rect(0, 0, M.w, y(M.h), { v: 6, f: '#fff' });
  if (!zart) R.rect(A.tarto[1], 0, A.belso[1], y(A.ky), { f: GEP }); for (const p of e.al.filter(p => zart || p.anyag !== 'front' && !p.mozgo).sort((a, b) => a.b[2] - b.b[2] || rend.indexOf(a.k) - rend.indexOf(b.k))) R.rect(p.a[0], y(p.a[1]), p.b[0], y(p.b[1]), { f: C[p.anyag], v: p.anyag === 'lamella' ? 1 : 3 });
  if (!zart) R.tx((A.tarto[1] + A.belso[1]) / 2, y(1000), 'gépészet', m, { fel: 1 });
  if (zart) for (const q of e.mozgo.filter(q => q.t === 'ajto')) { const p = e.al.find(p => p.mozgo === q.id && p.anyag === 'front'), [x, u] = q.jel < 0 ? [p.b[0], p.a[0]] : [p.a[0], p.b[0]], k = (p.a[1] + p.b[1]) / 2; R.ut(`M${x} ${y(p.a[1])}L${u} ${y(k)}L${x} ${y(p.b[1])}`, { s: '#8a6a45', d: '18 12', v: 3 }); } if (zart) { const c = (A.tarto[1] + A.belso[1]) / 2, k = y(1300); R.ut(`M${c + 130} ${k}H${c - 130}M${c - 90} ${k - 32}L${c - 130} ${k}L${c - 90} ${k + 32}`, { s: '#8a6a45', v: 5 }); }
  const L = zart ? [0, M.lab, M.piros, M.felso, A.Y, M.h] : [0, M.lab, M.piros, ...e.sor.flatMap(([, t], i) => i < M.polc ? [t, t + 36] : [t]), M.felso, A.Y, M.h]; R.lanc((zart ? L : [M.piros, ...e.sor.slice(0, -1).map(s => s[1] + 36), A.ky]).map(y), -90, true, m, -1); if (!zart) R.lanc([0, M.piros].map(y), -90, true, m, -1); if (zart) { R.lanc([0, M.piros].map(y), -230, true, m, -1); R.lanc([0, M.h].map(y), M.w + 90, true, m); R.lanc([0, M.zold, M.w], 90, false, m); R.lanc([0, M.w], 200, false, m); const c = (A.belso[0] + A.belso[1]) / 2; R.lanc([A.belso[0], c, A.belso[1]], y(M.h) - 80, false, m, -1); }
  else { R.lanc([0, A.belso[0], A.tarto[0]], 90, false, m); R.lanc([A.tarto[1], A.belso[1]], 90, false, m); R.lanc([M.felso, A.Y].map(y), M.w + 90, true, m); }
  return R.kesz(zart ? 'Elölnézet csukott ajtókkal' : 'Elölnézet frontok nélkül', 50);
}
export function metszet(e) {                                          // függőleges metszet a polcos részen át, balról nézve
  const R = lap(), { M } = e, m = 62, A = e.adat, y = v => -v, x = 250; R.rect(-60, 0, 0, y(M.h), { f: FAL }); R.vonal(0, 0, 1000, 0, { v: 6 }); R.vonal(0, y(M.h), 1000, y(M.h), { v: 6 });
  R.rect(0, 0, M.gep, y(1300), { f: GEP, d: '16 10' }); R.rect(0, y(1700), Math.min(480, M.gep), y(2600), { f: GEP, d: '16 10' }); R.tx(M.gep / 2, y(650), 'tartály helye', m * .85, { fel: 1 }); R.tx(M.gep / 2, y(2150), 'bojler helye', m * .85, { fel: 1 });
  const C = { keret: FA, belso: '#f6f3ec', front: '#d9bd97', hat: '#c9c2b7', lamella: '#c9a57a', led: '#ffd98a', fem: '#77797b' }; for (const p of e.al) { if (p.k === 'T' && p.mozgo && p.anyag === 'front') { R.rect(p.a[2], y(p.a[1]), p.b[2], y(p.b[1]), { f: C.front }); continue; } if (p.a[0] > x || p.b[0] < x) { if (p.anyag !== 'lamella') continue; } if (p.anyag === 'lamella' && p.a[0] !== e.al.find(q => q.anyag === 'lamella').a[0]) continue; R.rect(p.a[2], y(p.a[1]), p.b[2], y(p.b[1]), { f: C[p.anyag] }); }
  R.lanc([0, M.gep], 90, false, m); R.lanc([A.uz, A.z1], 90, false, m); R.lanc([0, A.z1], 210, false, m); R.lanc([0, M.piros, M.felso, A.Y, M.h].map(y), A.z1 + 130, true, m); R.lanc([A.kz, A.z1], y(M.h) - 80, false, m, -1); return R.kesz('Függőleges metszet a polcos részen át', 50);
}
export function felul(e) {                                            // vízszintes metszet 1200 mm magasan
  const R = lap(), { M } = e, m = 34, A = e.adat, t = e.al.find(p => p.nev === 'Tolóajtó'), u = e.mozgo.find(q => q.id === 'tolo').ut; R.rect(-60, -60, M.w + 60, 0, { f: FAL }); R.rect(-60, 0, 0, 1000, { f: FAL }); R.rect(M.w, 0, M.w + 60, 825, { f: FAL }); R.rect(M.w, 825, M.w + 60, 1000, { f: '#fff' }); R.tx(M.w - 110, 925, 'fürdőajtó →', m);
  R.rect(4, 4, M.w - 4, M.gep, { f: GEP, d: '12 8' }); R.tx(M.w / 2, M.gep / 2, `gépészet helye, ${M.gep} mm`, m * 1.1);
  for (const k of ['Bal keretoldal', 'Jobb keretoldal', 'Középső tartó', 'Hátfal']) for (const p of e.al.filter(p => p.nev === k)) R.rect(p.a[0], p.a[2], p.b[0], p.b[2], { f: FA }); for (const p of e.al.filter(p => p.nev === 'Lamella' && p.a[1] === M.piros)) R.rect(p.a[0], p.a[2], p.b[0], p.b[2], { f: '#c9a57a', v: 1.5 }); const q = e.al.find(p => p.nev === 'Vastag polc'); R.rect(q.a[0], q.a[2], q.b[0], q.b[2], { f: '#f0e3cf' }); R.tx((q.a[0] + q.b[0]) / 2, (q.a[2] + q.b[2]) / 2, 'polc', m);
  R.rect(t.a[0] + u, t.a[2], t.b[0] + u, t.b[2], { d: '10 7', s: '#8a6a45' }); R.rect(t.a[0], t.a[2], t.b[0], t.b[2], { f: '#d9bd97' }); R.tx((t.a[0] + t.b[0]) / 2 + 20, t.b[2] + 34, 'tolóajtó csukva', m * .9);
  R.lanc([0, M.zold, M.w], 1060, false, m); R.lanc([A.belso[0], A.tarto[0]], 960, false, m); R.lanc([0, M.gep, A.uz, A.z1], -120, true, m, -1); R.lanc([0, 825], M.w + 130, true, m); return R.kesz('Vízszintes metszet, felülről nézve', 40);
}
