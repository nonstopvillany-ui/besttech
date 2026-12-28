// Szerelési útmutató PDF bármelyik bútortervhez: sorrend, szerszám és csavar, laponként a kimérendő furatok, lépésenként robbantott rajz, végül a helyszíni összeállítás.
// A terv csak az egységeit adja át (lásd kotes.js); a csavarok helyét, a furatrajzot és a lépések képét ez a fájl számolja.
import { pdf } from './pdf.js';
import { furatLapok } from './pant.js';
import { CSAVAR, kotesek, furatok, csavarok, vastag } from './kotes.js';
export const W = 2480, H = 1754, B = 90;
const INK = '#26231f', HALK = '#6b655c', KEK = '#1f49d6', UJ = '#f4c37a', BETU = '"Avenir Next","Segoe UI",system-ui,Arial,sans-serif', ker = v => Math.round(v * 10) / 10, sz = v => String(ker(v)).replace('.', ',');
export const TIP = {                                                   // nem csavarból származó jelölések a lapokon
  sin: { nev: 'Fióksín csavarja', szin: KEK, r: 5, leir: 'Ø2 előfúrás, 3,5 × 13 mm-es csavar' }, sinvonal: { nev: 'Fióksín középvonala', szin: KEK, leir: 'a sín közepe erre a vonalra kerül' },
  pant: { nev: 'Pánttalp', szin: '#8a3ffc', r: 9, leir: 'a talp közepe az elülső éltől 37 mm, a két csavar tőle 16-16 mm-re fel és le, Ø2 előfúrás' }, lab: { nev: 'Láb', szin: '#5c6670', r: 14, leir: 'a láb közepe, a lap alsó oldalán' },
  spot: { nev: 'LED-spot', szin: '#b8860b', r: 22, leir: 'a furat átmérője a megvett spot szerint' }, lift: { nev: 'Ruhalift', szin: '#b0126e', r: 12, leir: 'forgáspont, a furatkép a megvett lift adatlapja szerint' }, fal: { nev: 'Falrögzítő csavar', szin: '#b0126e', r: 7, leir: 'Ø8 átmenő furat, a tipli a fal anyagához' }, fogo: { nev: 'Süllyesztett fogantyú', szin: '#b0126e', r: 20, leir: 'a marás közepe, a mérete a megvett fogantyú szerint' },
  rud: { nev: 'Ruhafogasrúd', szin: '#b0126e', r: 12, leir: 'a rúdtartó közepe' },
};
const szinkod = t => (CSAVAR[t] || TIP[t]).szin, CIMKE = [['BAL', 'JOBB'], ['LENT', 'FENT'], ['HÁTUL', 'ELÖL']];

/* lapok, szöveg, táblázat */
export function rajzolo(fejlec) {
  const L = [], o = { L, y: 0 }; let g;
  o.tx = (s, x, y, m = 32, q = {}) => { g.font = `${q.v || 400} ${m}px ${BETU}`; g.fillStyle = q.c || INK; g.textAlign = q.h || 'left'; g.textBaseline = q.b || 'alphabetic'; g.fillText(s, x, y); };
  o.tor = (s, m, w, v = 400) => { g.font = `${v} ${m}px ${BETU}`; const ki = ['']; for (const q of String(s).split(' ')) { const u = ki.at(-1) ? ki.at(-1) + ' ' + q : q; if (g.measureText(u).width > w && ki.at(-1)) ki.push(q); else ki[ki.length - 1] = u; } return ki; };
  o.von = (a, b, c, d, w = 2, cc = INK, da = []) => { g.strokeStyle = cc; g.lineWidth = w; g.setLineDash(da); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]); };
  o.kor = (x, y, r, k, c = INK, w = 2) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (k) { g.fillStyle = k; g.fill(); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  o.sik = (P, k, c = INK, w = 2) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = k; g.fill(); if (w) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } };
  o.jel = (s, x, y, m = 26) => { g.font = `650 ${m}px ${BETU}`; const w = g.measureText(s).width + 22; g.beginPath(); g.roundRect(x - w / 2, y - m * .75, w, m * 1.5, 10); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); o.tx(s, x, y + 1, m, { v: 650, h: 'center', b: 'middle' }); return w; };
  o.lap = (cim, al = '') => { const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); o.tx(cim, B, 116, 58, { v: 650 }); if (al) o.tx(al, B, 170, 31, { c: HALK }); o.tx(fejlec, W - B, 108, 28, { h: 'right', c: HALK }); o.von(B, 196, W - B, 196, 3); L.push(c); o.y = 250; o.g = g; return L.length; };
  o.ra = i => { g = L[i].getContext('2d'); o.g = g; };
  o.kep = (k, x, y, w, h) => { const s = Math.min(w / k.width, h / k.height); g.drawImage(k, x + (w - k.width * s) / 2, y + (h - k.height * s) / 2, k.width * s, k.height * s); };
  // táblázat: O = [felirat, szélesség, jobbra zárt]; uj(): folytató lap
  o.tabla = (x, O, S, uj, m = 28) => { const fej = () => { let q = x; for (const [f, w, j] of O) { o.tx(f, j ? q + w - 24 : q, o.y, m - 2, { c: HALK, h: j ? 'right' : 'left' }); q += w; } o.y += 13; o.von(x, o.y, q, o.y, 2, '#8d8678'); }; fej();
    for (const s of S) { const R = s.map((v, i) => o.tor(v, m, O[i][1] - 24)), h = Math.max(...R.map(r => r.length)) * (m + 6) + 14; if (o.y + h > H - 90 && uj) { uj(); x = B; fej(); } let q = x; R.forEach((r, i) => { r.forEach((v, n) => o.tx(v, O[i][2] ? q + O[i][1] - 24 : q, o.y + m + 7 + n * (m + 6), m, { h: O[i][2] ? 'right' : 'left', v: s.vastag ? 650 : 400, c: s.c })); q += O[i][1]; }); o.y += h; o.von(x, o.y, q, o.y, 1, '#d8d2c8'); } o.y += 50; };
  o.bek = (s, x, w, m = 30, q = {}) => { for (const v of o.tor(s, m, w, q.v)) { o.tx(v, x, o.y, m, q); o.y += m * 1.34; } o.y += q.koz ?? 10; };
  o.pont = (s, x, w, m = 30) => { o.kor(x + 8, o.y - m * .33, 5, INK); o.bek(s, x + 30, w - 30, m); };
  return o;
}

/* axonometrikus rajz tengelyekkel párhuzamos hasábokból; T: { a, b, szin, uj, elt, jel }, cs: csavarvonalak [[p, q, szín]] */
const NEZ = (az, el) => { const A = az * Math.PI / 180, e = el * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(e), se = Math.sin(e); return { v: [sa * ce, se, ca * ce], ki: p => [p[0] * ca - p[2] * sa, -p[1] * ce + (p[0] * sa + p[2] * ca) * se] }; };
const arny = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(Math.max(0, Math.min(255, v * k)))).join(',')})`; };
export function axo(o, X, Y, w, h, T, { az = 32, el = 20, cs = [] } = {}) {
  const N = NEZ(az, el), D = T.map(t => { const e = t.elt || [0, 0, 0], a = t.a.map((v, i) => v + e[i]), b = t.b.map((v, i) => v + e[i]), S = [0, 1, 2, 3, 4, 5, 6, 7].map(i => N.ki([i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]])), x = S.map(s => s[0]), y = S.map(s => s[1]); return { t, a, b, bx: [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)], m: [0, 1, 2].reduce((s, i) => s + N.v[i] * (a[i] + b[i]) / 2, 0), be: 0, ki: [] }; });
  const P = cs.flatMap(c => [N.ki(c[0]), N.ki(c[1])]), x0 = Math.min(...D.map(d => d.bx[0]), ...P.map(p => p[0])), x1 = Math.max(...D.map(d => d.bx[1]), ...P.map(p => p[0])), y0 = Math.min(...D.map(d => d.bx[2]), ...P.map(p => p[1])), y1 = Math.max(...D.map(d => d.bx[3]), ...P.map(p => p[1])), k = Math.min(w / (x1 - x0), h / (y1 - y0)), ox = X + (w - (x1 - x0) * k) / 2 - x0 * k, oy = Y + (h - (y1 - y0) * k) / 2 - y0 * k, pr = p => { const q = N.ki(p); return [ox + q[0] * k, oy + q[1] * k]; };
  const elso = (A, C) => [0, 1, 2].some(i => N.v[i] > 0 ? A.b[i] <= C.a[i] + .2 : A.a[i] >= C.b[i] - .2);   // A biztosan nem takarja C-t
  for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const A = D[i], C = D[j]; if (A.bx[1] <= C.bx[0] || C.bx[1] <= A.bx[0] || A.bx[3] <= C.bx[2] || C.bx[3] <= A.bx[2]) continue; const p = elso(A, C), q = elso(C, A); if (p && !q) { A.ki.push(C); C.be++; } else if (q && !p) { C.ki.push(A); A.be++; } }
  const var_ = new Set(D); while (var_.size) { let d = null; for (const q of var_) if (!q.be && (!d || q.m < d.m)) d = q; if (!d) for (const q of var_) if (!d || q.m < d.m) d = q; var_.delete(d); for (const q of d.ki) q.be--;
    const c = d.t.uj ? UJ : d.t.szin || '#efece6', { a, b } = d, F = [[0, 1, 2], [1, 0, 2], [2, 0, 1]];
    if (d.t.P) { o.sik(d.t.P.map(p => pr(p.map((v, i) => v + (d.t.elt?.[i] || 0)))), arny(c, .94), d.t.uj ? INK : '#8d867b', d.t.uj ? 2.5 : 1.4); continue; }   // vékony lemez, a sarkaival megadva
    for (const [i, p, q] of F) { if (Math.abs(N.v[i]) < .01) continue; const s = N.v[i] > 0 ? b[i] : a[i], S = [[a[p], a[q]], [b[p], a[q]], [b[p], b[q]], [a[p], b[q]]].map(([m, n]) => { const r = [0, 0, 0]; r[i] = s; r[p] = m; r[q] = n; return pr(r); }); o.sik(S, arny(c, i === 1 ? 1.03 : i === 0 ? .84 : .94), d.t.uj ? INK : '#8d867b', d.t.uj ? 2.5 : 1.4); } }
  for (const [p, q, c] of cs) { const a = pr(p), b = pr(q); o.von(...a, ...b, 3, c, [10, 6]); o.kor(...a, 6, c, '#fff', 1.5); }
  const volt = []; for (const d of D) if (d.t.jel) { const t = vastag(d), O = [0, 1, 2].filter(i => i !== t); let jo; for (const [m, n] of [[.5, .5], [.5, .25], [.5, .75], [.25, .5], [.75, .5], [.2, .2], [.8, .8], [.8, .2], [.2, .8]]) { const p = [0, 0, 0]; p[t] = N.v[t] > 0 ? d.b[t] : d.a[t]; p[O[0]] = d.a[O[0]] + (d.b[O[0]] - d.a[O[0]]) * m; p[O[1]] = d.a[O[1]] + (d.b[O[1]] - d.a[O[1]]) * n; const q = pr(p); if (!volt.some(v => Math.abs(v[0] - q[0]) < 104 && Math.abs(v[1] - q[1]) < 44)) { jo = q; break; } } if (jo && !volt.some(v => v[2] === d.t.jel && volt.length > 14)) { volt.push([...jo, d.t.jel]); o.jel(d.t.jel, ...jo, 25); } }
}

/* egy lap egyik felülete a kimérendő furatokkal */
const jobbra = (t, s) => t === 0 ? [2, -s] : t === 1 ? [0, s] : [0, s];   // a rajz vízszintes tengelye, ha a felület felénk néz
const szet = (L, koz) => { const S = [...L].sort((a, b) => a.k - b.k); S.forEach((q, i) => { q.h = Math.max(q.k, i ? S[i - 1].h + koz : -1e9); }); const tul = S.length ? (S.at(-1).h - S.at(-1).k) / 2 : 0; for (let i = S.length - 1, v = 1e9; i >= 0; i--) { S[i].h = Math.min(S[i].h - tul, v); v = S[i].h - koz; } S.forEach((q, i) => { if (i) q.h = Math.max(q.h, S[i - 1].h + koz); }); return S; };
function lapFurat(o, x, y, w, h, R) {
  const { l, t, s, fel, el, db } = R, [hx, hs] = jobbra(t, s), vy = t === 1 ? 2 : 1, vs = t === 1 ? -1 : 1, D = [0, 1, 2].map(i => l.b[i] - l.a[i]), lab = 150, k = Math.min((w - lab - 60) / D[hx], (h - 236) / D[vy], 1.6), u = D[hx] * k, v = D[vy] * k, X = x + lab + (w - lab - 60 - u) / 2, Y = y + 116 + Math.min(40, (h - 236 - v) / 2);
  const U = p => hs > 0 ? p[hx] - l.a[hx] : l.b[hx] - p[hx], Q = p => vs > 0 ? p[vy] - l.a[vy] : l.b[vy] - p[vy], px = p => X + U(p) * k, py = p => Y + v - Q(p) * k, g = o.g;
  o.jel(l.jel || '•', x + 46, y + 14, 27); o.tx(`${R.nev}${db > 1 ? `, ${db} db` : ''}`, x + 104, y + 24, 30, { v: 650 }); o.tx(`${sz(D[hx])} × ${sz(D[vy])} mm, ${R.nezet}`, x + 104, y + 60, 25, { c: HALK });
  g.fillStyle = '#faf6ee'; g.fillRect(X, Y, u, v);
  for (const q of fel.hely) { const a = [px(q.a), px(q.b)].sort((m, n) => m - n), b = [py(q.a), py(q.b)].sort((m, n) => m - n), x0 = Math.max(X, a[0]), x1 = Math.min(X + u, a[1]), y0 = Math.max(Y, b[0]), y1 = Math.min(Y + v, b[1]); if (x1 <= x0 || y1 <= y0) continue; g.fillStyle = '#e4dccc'; g.fillRect(x0, y0, x1 - x0, y1 - y0); const alo = y1 - y0 > x1 - x0, hossz = Math.max(y1 - y0, x1 - x0); if (hossz > 150 && q.Q.jel) { g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); if (alo) g.rotate(-Math.PI / 2); o.tx(q.Q.jel, 0, 1, 20, { h: 'center', b: 'middle', c: '#7a705f' }); g.restore(); } }
  g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(X, Y, u, v);
  if (l.kivag) { const a = [px(l.kivag.a), px(l.kivag.b)].sort((m, n) => m - n), b = [py(l.kivag.a), py(l.kivag.b)].sort((m, n) => m - n); g.fillStyle = '#d11f1f'; g.fillRect(a[0], b[0], Math.max(4, a[1] - a[0]), Math.max(4, b[1] - b[0])); }
  const HU = new Map(), HV = new Map(), fel_ = (M, q, c) => { const n = ker(q); if (!M.has(n)) M.set(n, c); }, elolX = hx === 2 ? hs > 0 ? D[hx] : 0 : 0;     // vízszintesen elölről, ha van eleje, különben a rajz bal szélétől
  const mU = p => Math.abs(U(p) - elolX);
  for (const f of fel.furat) {
    const c = szinkod(f.tip), a = px(f.p), b = py(f.p), r = Math.max(6, (f.d ? f.d / 2 : 0) * k, TIP[f.tip]?.r || 0);
    if (f.p2) { o.von(a, b, px(f.p2), py(f.p2), 3, c, [14, 8]); fel_(HV, Q(f.p), c); continue; }
    if (f.tip === 'pant') { o.von(a - 14, b, a + 14, b, 3, c); for (const e of [-16, 16]) o.kor(a, b + e * k, 5, c, c); } else if (TIP[f.tip]?.r > 10) { o.kor(a, b, r, null, c, 3); o.von(a - r - 5, b, a + r + 5, b, 1.5, c); o.von(a, b - r - 5, a, b + r + 5, 1.5, c); } else o.kor(a, b, r, f.tip === 'tipli' || f.tip === 'polctarto' ? '#fff' : c, c, 3);
    fel_(HU, mU(f.p), c); fel_(HV, Q(f.p), c);
  }
  for (const e of el) { const c = szinkod(e.tip); if (e.ax === hx) { const j = e.s * hs > 0, a = j ? X + u : X, b = py(e.p), d = j ? 1 : -1; o.sik([[a + d * 4, b], [a + d * 24, b - 10], [a + d * 24, b + 10]], c, c, 0); fel_(HV, Q(e.p), c); } else if (e.ax === vy) { const f = e.s * vs > 0, b = f ? Y : Y + v, a = px(e.p), d = f ? -1 : 1; o.sik([[a, b + d * 4], [a - 10, b + d * 24], [a + 10, b + d * 24]], c, c, 0); fel_(HU, mU(e.p), c); } }
  const ex = X - 34, SV = szet([...HV].map(([m, c]) => ({ m, c, k: -(Y + v - m * k) })), 27); for (const q of SV) { const yy = -q.k, yh = -q.h; o.von(X - 26, yy, X - 8, yy, 1.5, HALK); o.von(ex - 6, yh, X - 26, yy, 1.5, HALK); o.tx(sz(q.m), ex - 12, yh + 1, 25, { h: 'right', b: 'middle', v: 600, c: q.c }); }
  const irany = elolX ? -1 : 1, SU = szet([...HU].map(([m, c]) => ({ m, c, k: X + (elolX + irany * m) * k })), 84); for (const q of SU) { o.von(q.k, Y + v + 26, q.k, Y + v + 36, 1.5, HALK); o.von(q.k, Y + v + 36, q.h, Y + v + 52, 1.5, HALK); o.tx(sz(q.m), q.h, Y + v + 74, 25, { h: 'center', v: 600, c: q.c }); }
  const C = (i, z) => CIMKE[i][z > 0 ? 1 : 0]; o.tx(C(vy, vs), X + u / 2, Y - 30, 21, { h: 'center', c: HALK, v: 600 }); o.tx(C(vy, -vs), X + u / 2, Y + v + 104, 21, { h: 'center', c: HALK, v: 600 });
  for (const [j, xx] of [[-1, X - 6], [1, X + u + 36]]) { g.save(); g.translate(j < 0 ? x + 12 : xx, Y + v / 2); g.rotate(-Math.PI / 2); o.tx(C(hx, hs * j), 0, 0, 21, { h: 'center', c: HALK, v: 600 }); g.restore(); }
}
const OLDAL = (t, s, l, T) => t === 1 ? s > 0 ? 'felülről nézve' : 'alulról nézve' : t === 2 ? s > 0 ? 'elölről nézve' : 'hátulról nézve' : s > 0 ? 'a jobbra néző oldala' : 'a balra néző oldala';
// a lapok furatrajzai, az azonosak összevonva
export function furatRajzok(u) {
  const F = furatok(u), T = u.lapok.filter(p => p.fajta === 'lap'), m = new Map(), kx = T.length ? (Math.min(...T.map(p => p.a[0])) + Math.max(...T.map(p => p.b[0]))) / 2 : 0;
  for (const l of T) {
    const f = F.get(l); if (!f) continue; const t = vastag(l), f1 = f.fel[1], f2 = f.fel[-1], csakJel = q => q.furat.length && !q.hely.length && q.furat.every(p => ['lab', 'spot'].includes(p.tip)), L = [];
    if (f1.furat.length && f2.furat.length && !csakJel(f1) && !csakJel(f2)) L.push([1, f1], [-1, f2]); else if (f1.furat.length || f2.furat.length) { const s = f1.furat.length && !csakJel(f1) || !f2.furat.length ? 1 : -1, r = s > 0 ? f2 : f1; L.push([s, { hely: f.fel[s].hely, furat: [...f.fel[s].furat, ...r.furat] }]); } else if (f.el.length) L.push([1, f1]);
    const tars = T.filter(q => q !== l && q.jel === l.jel && vastag(q) === t && t === 0 && !q.polc), nev = l.nev + (tars.length && !/bal|jobb/i.test(l.nev) ? (l.a[0] + l.b[0]) / 2 < kx ? ' (bal)' : ' (jobb)' : '');
    L.forEach(([s, fel], i) => { const q = v => ker(v), R = p => p.map((v, i) => q(v - l.a[i])).join(','), kul = [l.jel, nev, t, s, l.b.map((v, i) => q(v - l.a[i])), fel.furat.map(p => p.tip + R(p.p)).sort(), f.el.map(p => p.tip + p.ax + p.s + R(p.p)).sort()].join('|'); if (m.has(kul)) m.get(kul).db++; else m.set(kul, { l, t, s, fel, el: i ? [] : f.el, db: 1, nev, nezet: OLDAL(t, s) }); });
  }
  return [...m.values()];
}
const vasSor = c => Object.entries(c).map(([k, n]) => [CSAVAR[k].nev, n, CSAVAR[k].leir]);
function egysegLapok(o, u, sor) {
  const J = kotesek(u), nev = u.nev, al = `${u.db > 1 ? `${u.db} egyforma készül${u.hova ? ': ' + u.hova : ''}` : u.hova || ''}`, uj = (s = '') => o.lap(nev, [al, s].filter(Boolean).join(' · ')); const kezd = uj();
  const jelek = new Set(), T = u.lapok.map(p => ({ ...p, jel: p.jel && !jelek.has(p.jel) && (jelek.add(p.jel), true) ? p.jel : '' })); axo(o, B, 230, 1040, 1330, T, { az: u.az ?? 32, el: 20 });
  const X = 1210, m = new Map(); for (const p of u.lapok) if (p.jel) { const D = [0, 1, 2].map(i => p.b[i] - p.a[i]).sort((a, b) => b - a), k = p.jel; if (m.has(k)) m.get(k)[2]++; else m.set(k, [p.jel, p.nev.replace(/, (alsó|felső) (korpusz|réteg)/, ''), 1, p.meret || `${sz(D[0])} × ${sz(D[1])} × ${sz(D[2])}`]); }
  const foly = () => uj('folytatás'); o.y = 250; o.tabla(X, [['Jel', 130], ['Lap', 590], ['db', 80, 1], ['Méret, mm', 380, 1]], [...m.values()], foly); const vs = [...vasSor(csavarok(u, J)), ...(u.vas || [])]; if (vs.length) o.tabla(o.y > H - 260 ? (foly(), B) : X, [['Csavar', 340], ['db', 90, 1], ['Furat', 750]], vs, foly);
  if (u.jegyzet?.length) { if (o.y > H - 90 - u.jegyzet.length * 85) { foly(); for (const s of u.jegyzet) o.pont(s, B, W - 2 * B); } else for (const s of u.jegyzet) o.pont(s, X, W - B - X, 29); }
  // furatrajzok: a magas lapok egy hasábot kapnak, a széles hosszúak egy teljes sort, a kicsik kettesével állnak
  const R = furatRajzok(u), fajta = r => { const [hx] = jobbra(r.t, r.s), w = r.l.b[hx] - r.l.a[hx], h = r.t === 1 ? r.l.b[2] - r.l.a[2] : r.l.b[1] - r.l.a[1]; return w > 1050 && w > 1.5 * h ? 'szeles' : h > 700 ? 'magas' : 'kicsi'; };
  const cim = 'furatok kimérése, a számok a lap alsó és elülső élétől értendők', kesz = new Set(), lab = () => { let x = B; for (const t of kesz) { const C = CSAVAR[t], q = `${(C || TIP[t]).nev}: ${(C || TIP[t]).leir}`; o.g.font = `400 23px ${BETU}`; const w = o.g.measureText(q).width + 60; if (x + w > W - 250) { x = B; o.y += 32; } o.kor(x + 9, o.y - 8, 8, szinkod(t), szinkod(t)); o.tx(q, x + 26, o.y, 23, { c: HALK }); x += w; } kesz.clear(); };
  const zar = () => { if (kesz.size) { o.y = H - 150; lab(); } }, HH = 1340, hasab = (W - 2 * B) / 4; let c = 4, fel = 0; const lapra = () => { zar(); uj(cim); c = 0; fel = 0; };
  const jegy = r => { for (const f of r.fel.furat) kesz.add(f.tip); for (const f of r.el) kesz.add(f.tip); };
  const szel = R.filter(r => fajta(r) === 'szeles'); szel.forEach((r, i) => { if (i % 2 === 0) lapra(); lapFurat(o, B, 240 + i % 2 * 690, W - 2 * B, 670, r); jegy(r); }); if (szel.length % 2 && R.some(r => fajta(r) === 'kicsi')) { c = 0; fel = -1; } else c = 4;
  const kicsi = R.filter(r => fajta(r) === 'kicsi'); if (fel < 0) { while (kicsi.length && c < 4) { const r = kicsi.shift(); lapFurat(o, B + c++ * hasab, 930, hasab - 20, 670, r); jegy(r); } c = 4; fel = 0; }
  for (const r of R.filter(r => fajta(r) === 'magas')) { if (c >= 4) lapra(); lapFurat(o, B + c++ * hasab, 240, hasab - 20, HH, r); jegy(r); }
  const sorok = kicsi.length > (4 - c) * 2 && kicsi.length <= (4 - c) * 3 ? 3 : 2, SM = 1345 / sorok;      // hármasával, ha így nem kell új oldal
  for (const r of kicsi) { if (c >= 4) lapra(); lapFurat(o, B + c * hasab, 236 + fel * SM, hasab - 20, SM - 14, r); jegy(r); if (++fel === sorok) { fel = 0; c++; } } zar();
  // lépések, laponként három
  const van = new Set(), max = Math.max(...[0, 1, 2].map(i => Math.max(...u.lapok.map(p => p.b[i])) - Math.min(...u.lapok.map(p => p.a[i])))), tav = Math.max(45, max * .11);
  u.lepesek.forEach((L, i) => {
    if (i % 3 === 0) uj('összerakás'); const x = B + i % 3 * 785, w = 730, uk = new Set(L.uj || []), elt = new Map(), el = [...van]; let elso = !van.size;
    for (const p of uk) { const j = J.find(j => j.P === p && (el.includes(j.Q)) || j.Q === p && el.includes(j.P)); if (j) { const q = j.P === p ? j.Q : j.P, e = [...(elt.get(q) || [0, 0, 0])]; e[j.ax] += (j.Q === p ? j.s : -j.s) * tav * (j.tip === 'polctarto' ? 0 : 1); if (j.tip === 'polctarto') e[2] += tav * 2; elt.set(p, e); } else if (!elso && p.fajta !== 'lap') { const t = vastag(p), e = [0, 0, 0]; if (p.fajta === 'hat') e[t] = -tav; else if (p.fajta === 'lab') e[1] = p.a[1] > 1000 ? tav : -tav * .6; elt.set(p, e); } elso = false; el.push(p); }
    const JL = J.filter(j => (uk.has(j.P) || uk.has(j.Q)) && el.includes(j.P) && el.includes(j.Q)), cs = JL.filter(j => j.tip !== 'polctarto').flatMap(j => j.pontok.map(p => { const e = elt.get(j.P) || [0, 0, 0], f = elt.get(j.Q) || [0, 0, 0], v = j.P.b[j.ax] - j.P.a[j.ax], a = p.map((q, n) => q + e[n]), b = p.map((q, n) => q + f[n]); a[j.ax] -= j.s * (v + tav * .45); b[j.ax] += j.s * 12; return [a, b, szinkod(j.tip)]; }));
    o.g.strokeStyle = INK; o.g.lineWidth = 3; o.g.strokeRect(x, 238, 30, 30); { const c = `${sor.n++}. ${L.cim}`; o.g.font = `650 36px ${BETU}`; o.tx(c, x + 48, 266, Math.min(36, 36 * (w - 50) / o.g.measureText(c).width), { v: 650 }); } const Jv = new Set(); axo(o, x, 300, w, 820, el.concat(L.mutat || []).map(p => ({ ...p, uj: uk.has(p) || L.mutat?.includes(p), elt: elt.get(p), jel: uk.has(p) && p.jel && !Jv.has(p.jel) && (Jv.add(p.jel), true) ? p.jel : '' })), { az: L.hatul ? 212 : L.az ?? u.az ?? 32, el: L.alul ? -22 : 20, cs });
    for (const p of uk) van.add(p);
    const G = new Map(); for (const j of JL) { const k = [CSAVAR[j.tip].nev, j.P.jel, j.Q.jel].join('|'); G.set(k, (G.get(k) || 0) + j.pontok.length); } o.y = 1175;
    if (G.size) o.tabla(x, [['Csavar', 260], ['db', 60, 1], ['Ezen a lapon át', 220], ['ebbe', 170]], [...G].map(([k, n]) => { const [a, b, c] = k.split('|'); return [a, n, b, c]; }), null, 27); else o.y += 10; for (const s of [...(L.szoveg || [])]) o.pont(s, x, w, 29);
  });
  return kezd;
}

// Minden terv közös bevezetője. cs: összes csavar
function bevezeto(o, cs, eszkoz, t) {
  o.lap('Szerszámok és csavarok', 'Ezt készítsd elő, mielőtt belekezdesz'); o.tabla(B, [['Csavar', 420], ['Összesen', 170, 1], ['Előfúrás', 700]], vasSor(cs)); const y1 = o.y; o.y = 250; for (const s of ['Mérőszalag, derékszög, ceruza, pontozó', 'Akkus csavarozó, csavarbehajtó hatlapos és keresztfejes heggyel', 'Fafúró: Ø2, Ø3, Ø4,5, Ø5, Ø7, Ø8 mm, fúróütközővel', 'Lépcsős konfirmátfúró 7 mm-es csavarhoz: egyszerre fúrja az Ø7-et, az Ø5-öt és a fej süllyesztését', 'Legalább 4 szorító, gumikalapács, vízmérték', ...eszkoz]) o.pont(s, 1500, W - B - 1500);
  o.y = Math.max(y1, o.y) + 30; o.tx('Így készül a konfirmátkötés', B, o.y, 36, { v: 650 }); const y = o.y + 50, g = o.g, k = 7;
  g.fillStyle = '#efe6d8'; g.fillRect(B + 80, y, 18 * k, 330); g.fillRect(B + 80 + 18 * k, y + 330 / 2 - 9 * k, 420, 18 * k); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(B + 80, y, 18 * k, 330); g.strokeRect(B + 80 + 18 * k, y + 330 / 2 - 9 * k, 420, 18 * k); const c = y + 165; g.fillStyle = '#d95f02'; g.fillRect(B + 80, c - 3.5 * k, 18 * k, 7 * k); g.fillStyle = '#f0a35e'; g.fillRect(B + 80 + 18 * k, c - 2.5 * k, 35 * k, 5 * k);
  o.tx('Ø7 átmenő', B + 80 + 9 * k, y - 14, 26, { h: 'center', v: 600 }); o.tx('Ø5, 35 mm mély', B + 80 + 18 * k + 17.5 * k, c + 9 * k + 38, 26, { h: 'center', v: 600 }); o.y = y + 30;
  for (const s of ['Jelöld be a furatot az átfúrt lapon a rajz szerint, és pontozd meg a közepét.', 'Fúrd át Ø7-tel, alátétfával, hogy a másik oldal ne szakadjon ki. A fejnek kívül süllyessz kb. Ø10-et.', 'Szorítsd össze a két lapot derékszögben. A másik lap élének pontosan a közepe, 9 mm legyen a furat alatt.', 'A furaton át fúrd az élbe az Ø5-öt 35 mm mélyen, majd hajtsd be a csavart. Ne húzd túl, a forgácslap kitörik.']) o.pont(s, B + 760, W - 2 * B - 760);
  o.lap('Hogyan olvasd a furatrajzot', 'Minden laphoz tartozik egy rajz a pontos méretekkel'); for (const s of ['A rajzon az az oldal látszik, amelyiket a felirat mondja. A legtöbb lapnál ez a szekrény belseje felé néző oldal. Tedd magad elé úgy a lapot, hogy az ELÖL, HÁTUL, FENT, LENT feliratok egyezzenek.', 'A bal oldali számok a lap aljától, a lenti számok az elülső éltől értendők, ha a lapnak van eleje, különben a rajz bal szélétől. Mindig ugyanattól az éltől mérj, ne furattól furatig, így nem adódik össze a hiba.', 'A pont a furat helye. A lap szélén kívüli kis háromszög azt mutatja, hol kap furatot a lap éle; ez mindig a vastagság közepén, a felülettől 9 mm-re van.', 'A világosbarna sáv azt mutatja, hová ér a másik lap, benne a jele. Ceruzával rajzold át, úgy nem lehet elcsúszni.', 'A bal és a jobb oldal egymás tükörképe. Jelöld meg rajtuk az elejét és az alját, mielőtt fúrsz.', t.meretNote || 'A méretek a kész, élzárt lapra vonatkoznak.', 'Az első korpusznál fúrás előtt próbáld össze a lapokat szárazon.', 'Ha több egyforma lap készül, a furatokat egy vékony sablonlapról jelöld át.', 'A lépések melletti négyzetet pipáld ki, ha kész.']) o.pont(s, B, W - 2 * B, 34);
}
/* t: { cim, fajlcim, kep: vászon, leiras: [...], egysegek: [...], ajtok: a pant.js furatLapok listája, helyszin: { lapok, lepesek, leiras }, eszkoz, valtozat, halad } */
export async function szerelesPdf(t) {
  const datum = new Date().toLocaleString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), o = rajzolo(`${t.cim}, szerelési útmutató · ${datum}`), sor = { n: 1 }, tart = [], cs = {};
  o.lap(t.cim, 'Szerelési útmutató az első furattól a kész bútorig');
  for (const u of t.egysegek) for (const [k, n] of Object.entries(csavarok(u))) cs[k] = (cs[k] || 0) + n * (u.db || 1); bevezeto(o, cs, t.eszkoz || [], t);
  for (const [i, u] of t.egysegek.entries()) { t.halad?.(i + 1, t.egysegek.length + 1); await new Promise(r => setTimeout(r, 0)); const n = sor.n, p = egysegLapok(o, u, sor); tart.push([`${i + 1}.`, u.nev, u.db > 1 ? `${u.db} db` : '', `${n}–${sor.n - 1}.`, p]); }
  if (t.ajtok?.length) { const p = o.L.length + 1; furatLapok(t.ajtok, al => { o.lap('Ajtók', al); return o.g; }); tart.push([`${tart.length + 1}.`, 'Ajtólapok pántfuratai', t.ajtok.length, '', p]); }
  if (t.helyszin) { const Z = t.helyszin, van = new Set(), n = sor.n; let p = 0;
    Z.lepesek.forEach((L, i) => { if (i % 2 === 0) { const q = o.lap(Z.nev || 'Összeállítás a helyszínen', Z.leiras || ''); p ||= q; } const x = B + i % 2 * 1180, w = 1120, uj = new Set(L.cs || []); for (const c of uj) van.add(c); for (const c of L.el || []) van.delete(c);
      o.g.strokeStyle = INK; o.g.lineWidth = 3; o.g.strokeRect(x, 238, 30, 30); o.tx(`${sor.n++}. ${L.cim}`, x + 48, 266, 36, { v: 650 }); const T = Z.lapok.filter(q => van.has(q.cs)); if (T.length) axo(o, x, 300, w, 820, T.map(q => ({ ...q, uj: uj.has(q.cs), jel: '' })), { az: L.az ?? Z.az ?? 32, el: L.dol ?? 24 }); o.y = T.length ? 1185 : 330; for (const s of L.szoveg) o.pont(s, x, w, 29); });
    tart.push([`${tart.length + 1}.`, Z.nev || 'Összeállítás a helyszínen', '', `${n}–${sor.n - 1}.`, p]); }
  // a borító tartalomjegyzéke, amikor már megvannak az oldalszámok
  o.ra(0); if (t.kep) o.kep(t.kep, B, 230, 960, 1300); o.y = 250; for (const s of t.leiras || []) o.bek(s, 1110, W - B - 1110, 30); o.y += 20; o.tx('Ebben a sorrendben haladj', 1110, o.y, 36, { v: 650 }); o.y += 50; const m = tart.length > 17 ? 24 : 28; o.tabla(1110, [['', 60], ['Mi készül', 700], ['db', 100, 1], ['Lépések', 190, 1], ['Oldal', 130, 1]], tart, null, m);
  o.L.forEach((_, i) => { o.ra(i); o.tx(`${i + 1} / ${o.L.length}`, W - B, H - 38, 26, { h: 'right', c: HALK }); o.tx('Méretek milliméterben', B, H - 38, 24, { c: HALK }); }); return pdf(o.L);
}
