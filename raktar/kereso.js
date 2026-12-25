// Kereső: a szavak sorrendje, ékezete és toldaléka nem számít, egy elütést is elnéz.
import { sima } from './xlsx.js';
const TOLT = new Set('a az hol van vannak hova tettem keresem keress ahol es egy nekem mutasd kerem'.split(' '));
export const polcNev = p => /(^|\s)\d+\.?$/.test(p) ? p.replace(/\.?$/, '. polc') : p;                 // 5 → 5. polc, bal 5 → bal 5. polc
export const helye = t => [t.hely, t.allv, polcNev(t.polc || '')].filter(Boolean);
const tavol = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 2; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x === y ? 0 : x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2) ? 1 : 2; };
const kozos = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
function pont(k, w) { if (w === k) return 10; if (/^\d+$/.test(k)) return /^\d/.test(w) && w.startsWith(k) && !/^\d/.test(w.slice(k.length)) ? 8 : 0; if (w.startsWith(k)) return 8; if (k.length >= 3 && w.includes(k)) return 5; const n = kozos(k, w); if (w.length >= 3 && n === w.length && k.length - n <= 5) return 6; if (n >= 5 && k.length - n <= 3 && w.length - n <= 3) return 4; if (k.length >= 4 && (tavol(k, w) < 2 || w.length > k.length && tavol(k, w.slice(0, k.length)) < 2)) return 3; return 0; }
export function keres(lista, mit) {                                    // { L: találatok, reszben: csak a szavak egy része egyezik }
  let K = sima(mit).split(' ').filter(Boolean); const S = K.filter(k => !TOLT.has(k)); if (S.length) K = S; if (!K.length) return { L: lista, reszben: false };
  const R = lista.map(t => { const N = sima(t.nev).split(' '), H = sima([...helye(t), t.kat, t.megj].join(' ')).split(' '); let p = 0, n = 0, tn = 0; for (const k of K) { const a = Math.max(...N.map(w => pont(k, w))), b = Math.max(...H.map(w => pont(k, w))); if (a) tn++; if (a || b) { n++; p += Math.max(a * 3, b); } } return { t, p, n, tn }; }).filter(r => r.n).sort((a, b) => b.n - a.n || b.p - a.p);
  const mind = R.filter(r => r.n === K.length); if (mind.length) return { L: mind.map(r => r.t), reszben: false }; const m = R.filter(r => r.tn && r.n === R[0].n); return { L: m.map(r => r.t), reszben: true };
}
