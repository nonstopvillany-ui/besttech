// Terhelhetőség, becslés: a polclapok gerendák, a keretek rugós támaszok, a teher a kereteken át megy polcról polcra a padlóig. N és mm.
// Óvatos kiindulás: fenyőpalló tartós teherrel, falhoz rögzítés nélkül, a két oldal össze van csavarozva. Csak a függőleges terhet és a borulást nézi, nem statikai igazolás.
// A laposvas rács oldalirányban merevít, függőleges teherbírásként nem számít bele.
import { vilag } from './model.js';
const E_FA = 6000, S_FA = 7, E_AC = 210000, S_AC = 160, CSAVAR_N = 800, CSAVAR_K = 1000, G0 = 9.81, SURU = 700, LEHAJLAS = 250;
export function terheles(e) {
  const { M, polc, keret } = e, S = M.sz, EI = E_FA * M.mely * M.pv ** 3 / 12, W = M.mely * M.pv ** 2 / 6, I = (S ** 4 - (S - 2 * M.fv) ** 4) / 12, kar = M.km - S, kKar = 20 * E_AC * I / kar ** 3, mKar = S_AC * I / (S / 2), xb = M.bw - M.km + S / 2;
  // kapcsolatok két polclap (vagy a padló, 0) között: [polc, x, polc, x, merevség, határerő, név]
  const L = []; for (const k of keret) { const x = k.x + S / 2, ny = k.nyit !== undefined; L.push([k.alatt, x, k.felett, x, ny ? kKar / (k.nyit ? 1 : 2) : 60000, ny ? mKar / (kar / 2) : 1e9, `a(z) ${k.n}. keret kinyúló karja`]); if (k.oldal) L.push([k.n === 10 ? 8 : 4, x, k.oldalP, xb, CSAVAR_K, CSAVAR_N, `a(z) ${k.n}. keret oldalsó csavarja`]); }
  if (e.sarok === 'bal') for (const [b, j] of [[1, 2], [10, 11], [12, 13]]) if (Math.abs(polc[b - 1].y0 - polc[j - 1].y0) < 1) L.push([j, S / 2, b, M.bw - M.mely / 2, CSAVAR_K / 2, CSAVAR_N, `a(z) ${b}. és ${j}. polclap összekötő vasa`]);
  // csomópontok polconként: minden támasz, és közte legfeljebb 100 mm
  const P = polc.map(p => { const X = new Set([p.x0, p.x1]); for (const [a, xa, b, xb] of L) { if (a === p.n) X.add(xa); if (b === p.n) X.add(xb); } const s = [...X].sort((a, b) => a - b), t = [s[0]]; for (let i = 1; i < s.length; i++) { const n = Math.ceil((s[i] - s[i - 1]) / 100); for (let j = 1; j <= n; j++) t.push(s[i - 1] + (s[i] - s[i - 1]) * j / n); } return { p, x: t }; });
  let N = 0; for (const q of P) { q.i = N; N += q.x.length; } const n = 2 * N, oszlop = polc.length + 1, A = Array.from({ length: n }, () => new Float64Array(n + oszlop)), hol = (l, x) => { const q = P[l - 1]; return 2 * (q.i + q.x.reduce((b, v, i) => Math.abs(v - x) < Math.abs(q.x[b] - x) ? i : b, 0)); };
  const onsuly = M.mely * M.pv * SURU * G0 / 1e9, elem = l => [[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]].map(r => r.map(v => v * EI / l ** 3)), eq = (w, l) => [w * l / 2, w * l * l / 12, w * l / 2, -w * l * l / 12];
  P.forEach((q, s) => { for (let i = 1; i < q.x.length; i++) { const l = q.x[i] - q.x[i - 1], d = 2 * (q.i + i - 1), K = elem(l); for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) A[d + a][d + b] += K[a][b]; A[d + a][n] += eq(onsuly, l)[a]; A[d + a][n + 1 + s] += eq(G0 / 1000, l)[a]; } } });
  for (const [a, xa, b, x, k] of L) { const i = a ? hol(a, xa) : -1, j = hol(b, x); A[j][j] += k; if (i >= 0) { A[i][i] += k; A[i][j] -= k; A[j][i] -= k; } }
  for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return null; for (let r = 0; r < n; r++) if (r !== i && A[r][i]) { const f = A[r][i] / A[i][i]; for (let c = i; c < n + oszlop; c++) A[r][c] -= f * A[i][c]; } }
  const u = (d, c) => A[d][n + c] / A[d][d], H = [], sor = fn => Array.from({ length: oszlop }, (_, c) => fn(c));
  // határok: { v: [önsúly, polconként 1 kg/m hatása], h: megengedett, nev }
  P.forEach((q, s) => { const { p } = q; for (let i = 1; i < q.x.length; i++) { const l = q.x[i] - q.x[i - 1], d = 2 * (q.i + i - 1), K = elem(l); for (const a of [1, 3]) H.push({ polc: p.n, h: S_FA * W, nev: 'a fa hajlítása', v: sor(c => K[a].reduce((o, k, b) => o + k * u(d + b, c), 0) - (c === 0 ? eq(onsuly, l)[a] : c === s + 1 ? eq(G0 / 1000, l)[a] : 0)) }); }
    const t = keret.filter(k => k.felett === p.n).map(k => k.x + S / 2).sort((a, b) => a - b); for (let i = 1; i < t.length; i++) { const a = hol(p.n, t[i - 1]), b = hol(p.n, t[i]); for (let d = a + 2; d < b; d += 2) { const f = (d - a) / (b - a); H.push({ polc: p.n, h: (t[i] - t[i - 1]) / LEHAJLAS, nev: 'a behajlás', v: sor(c => u(d, c) - u(a, c) * (1 - f) - u(b, c) * f) }); } } });
  for (const [a, xa, b, x, k, h, nev] of L) if (h < 1e8) H.push({ h, nev, v: sor(c => k * (u(hol(b, x), c) - (a ? u(hol(a, xa), c) : 0))) });
  // egyszerre minden polcon ennyi kg lehet folyóméterenként
  let egy = Infinity, miatt = ''; for (const h of H) { const g = h.v.slice(1).reduce((a, b) => a + b, 0); if (Math.abs(g) < 1e-9) continue; const x = Math.max(0, ((g > 0 ? h.h : -h.h) - h.v[0]) / g); if (x < egy) { egy = x; miatt = h.nev + (h.polc ? `, a(z) ${h.polc}. polclapnál` : ''); } }
  const ajanl = Math.floor(Math.min(egy / 2, 60) / 5) * 5, lab = keret.filter(k => k.lab), tam = sor(c => lab.reduce((o, k) => o + 60000 * u(hol(k.felett, k.x + S / 2), c), 0));
  return { egy, miatt, ajanl, polcok: polc.map(p => ({ n: p.n, k: p.k, kg: Math.floor(ajanl * (p.x1 - p.x0) / 5000) * 5 })), borul: borulas(e), borulB: borulas(e, 'B'), borulJ: borulas(e, 'J'), tam };
}
// üres polc: ekkora vízszintes húzás (kg) a tetejénél billentené ki a szoba felé; k: csak az egyik oldal, összecsavarozás nélkül
export function borulas(e, k) {
  let m = 0, sx = 0, sz = 0; const L = []; for (const a of e.al) { if (k && a.k !== k || a.anyag !== 'fa' && a.anyag !== 'fem') continue; const [p, q] = vilag(e, a.k, a.a, a.b), h = a.b.map((v, i) => v - a.a[i]), t = a.kg ? a.kg : a.anyag === 'fa' ? h[0] * h[1] * h[2] * SURU / 1e9 : Math.max(...h) * 4 * e.M.fv * (e.M.sz - e.M.fv) * 7.85e-6; m += t; sx += t * (p[0] + q[0]) / 2; sz += t * (p[2] + q[2]) / 2; if (a.keret && p[1] < 1) for (const x of [p[0], q[0]]) for (const z of [p[2], q[2]]) L.push([x, z]); }
  const c = [sx / m, sz / m]; let d = Infinity; for (const a of L) for (const b of L) { const w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < 1) continue; const n = [(b[1] - a[1]) / w, (a[0] - b[0]) / w], t = p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]; if (L.every(p => t(p) < .01) && (n[0] < -.01 || n[1] > .01)) d = Math.min(d, -t(c)); }
  return { kg: m, huzas: m * d / e.teto };
}
