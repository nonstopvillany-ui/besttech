// A közlekedő szekrény egységei a szerelési útmutatóhoz: lapok, kötésszabályok, fúrópontok. A vasalatlista darabszámai is innen jönnek.
import { pantHely } from '../../kozos/pant.js';
const V = 18, LAP = new Set(['keret', 'belso', 'front', 'hat']);
export function egysegek(e, jel = () => '') {
  const { al, adat: A, M } = e, bx0 = A.belso[0], reteg = k => {
    const L = []; for (const p of al) { if (p.k !== k || p.pant || p.nev === 'Fogantyú') continue; const lap = LAP.has(p.anyag), be = (a, b, nev = p.nev, x = {}) => L.push({ id: L.length, jel: lap ? jel(p) : '', nev, a, b, p, fajta: lap ? 'lap' : 'egyeb', ...x });
      if (p.reteg) { be([...p.a], [p.b[0], p.a[1] + V, p.b[2]], `${p.nev}, alsó réteg`, { also: 1 }); be([p.a[0], p.a[1] + V, p.a[2]], [...p.b], `${p.nev}, felső réteg`, { felso: 1, lapos: p.nev === 'Fedőlap' }); }
      else be([...p.a], [...p.b], p.nev, { ra: p.nev === 'Külső takarólap', lapos: k === 'F' && p.nev === 'Alsó szerelőlap', kivag: p.kivag && { a: [...p.kivag.a, p.a[2]], b: [...p.kivag.b, p.b[2]] }, kesobb: ['Lábazat', 'Felső takaróléc'].includes(p.nev) }); }
    return L;
  };
  const n = (P, r) => r.test(P.nev), pt = (p, n, tip, x = {}) => ({ p, n, tip, ...x });
  // ajtóhoz a pánttalp: a lap felülete mögött 37 mm-rel, az ajtó hátsó síkjától mérve
  const pantok = (k, L) => al.filter(p => p.pant && p.k === k).flatMap(p => { const bal = p.pant === 'bal', h = p.b[1] - p.a[1]; return pantHely(h).map(q => { const y = p.b[1] - q, l = L.filter(l => l.fajta === 'lap' && !l.ra && l.b[0] - l.a[0] < V + 1 && l.a[1] <= y && l.b[1] >= y && l.b[2] > p.a[2] - 60).sort((s, t) => bal ? s.a[0] - t.a[0] : t.a[0] - s.a[0])[0]; return pt([bal ? l.b[0] : l.a[0], y, p.a[2] - 37], [0, bal ? 1 : -1], 'pant', { lap: l.id }); }); });
  const F = reteg('F'), P = reteg('P'), K = reteg('K'), T = reteg('T'), sz = al.find(p => p.nev === 'Alsó szerelőlap'), lab = [];
  { const f = P.find(l => l.nev === 'Fenéklap'); for (const x of [f.a[0] + 60, f.b[0] - 60]) for (const z of [f.a[2] + 60, M.mely + A.uz - 110]) lab.push({ id: P.length + lab.length, jel: '', nev: 'Láb', fajta: 'lab', a: [x - 20, 0, z - 20], b: [x + 20, M.lab, z + 20] }); }
  K.push({ id: K.length, jel: jel(sz), nev: 'Alsó szerelőlap (a felső szekrény része)', a: [...sz.a], b: [...sz.b], fajta: 'lap', vendeg: 1 });
  const falra = l => { const bal = l.a[0] < 100; return [150, 800, 1450, l.b[1] - 150].map(y => pt([bal ? l.b[0] : l.a[0], y, (l.a[2] + l.b[2]) / 2], [0, bal ? 1 : -1], 'fal', { d: 8 })); }, ajto = T.find(l => l.nev === 'Tolóajtó'), fg = T.find(l => /fogantyú/.test(l.nev));
  const ki = {
    F: { lapok: F, pontok: pantok('F', F), kotes: (P, Q, j) => {
      if (n(P, /^Alsó szerelőlap/) || n(P, /^Felső takaróléc/) || Q.nev === 'Felső takaróléc' || P.nev === 'Polc') return false; if (Q.nev === 'Polc') return j.tip === 'polctarto' ? {} : false; if (Q.nev === 'Alsó szerelőlap') return P.nev === 'Fenéklap' ? {} : false; return {}; } },
    K: { lapok: K, pontok: K.filter(l => n(l, /oldalcsík/)).flatMap(falra), kotes: (P, Q) => n(P, /^Alsó szerelőlap/) ? n(Q, /^Csatlakozólap/) ? { tip: 'facsavar', db: 3 } : n(Q, /^Síntakaró/) ? { tip: 'facsavar', db: 4 } : false : n(P, /^Csatlakozólap/) && n(Q, /^Bal oldalcsík/) ? { tip: 'facsavar', db: 6 } : false },
    T: { lapok: T, pontok: fg ? [pt([(fg.a[0] + fg.b[0]) / 2, (fg.a[1] + fg.b[1]) / 2, ajto.b[2]], [2, 1], 'fogo')] : [], kotes: () => false },
    P: { lapok: [...P, ...lab], pontok: [...pantok('P', P), ...lab.map(l => pt([(l.a[0] + l.b[0]) / 2, M.lab, (l.a[2] + l.b[2]) / 2], [1, -1], 'lab'))], kotes: (P, Q, j) => {
      if (P.nev === 'Lábazat' || Q.nev === 'Lábazat' || P.nev === 'Polc') return false; if (Q.nev === 'Polc') return j.tip === 'polctarto' ? {} : false; const polc = /^(Vastag polc|Felső lap)/;
      if (n(P, polc)) return false;
      if (n(Q, polc)) return Q.also ? false : P.nev === 'Hátfal' ? { tip: 'facsavar', db: 5 } : P.nev === 'Bal oldal' ? {} : false;             // a csavar a felső rétegbe megy, az alsóban a LED hornya van
      if (P.nev === 'Fedőlap, alsó réteg') return Q.nev === 'Fedőlap, felső réteg' || Q.nev === 'Alsó jobb oldal, belső' ? {} : false;
      if (P.nev === 'Fedőlap, felső réteg') return Q.nev === 'Polcok jobb oldala' ? { tip: 'facsavar' } : false;
      if (n(Q, /^Fedőlap/) && Q.also) return P.nev === 'Hátfal' || P.nev === 'Bal oldal' ? {} : false; if (n(Q, /^Fedőlap/)) return false; if (Q.nev === 'Polcok jobb oldala') return P.nev === 'Hátfal' ? { tip: 'facsavar', db: 4 } : false; return {}; } },
  };
  return ki;
}
