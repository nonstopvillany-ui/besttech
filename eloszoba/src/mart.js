import * as THREE from 'three';
import { vel } from './anyagok.js';
const mm = .001;
// Mart front: a külső lap valódi mélységgel, a többi oldal sík. A rost mindig függőleges. A mélyebb rész kicsit sötétebb, mert a fény nehezebben ér oda.
// p: a front hasábja, m: marásminta, F: a front vastagsága. geo: a test, vonal: a kiemelt élek.
export function martGeo(p, m, F) {
  const ajto = p.b[0] - p.a[0] === F, W = ajto ? p.b[2] - p.a[2] : p.b[0] - p.a[0], H = p.b[1] - p.a[1], P = [], N = [], U = [], C = [], E = [], eu = vel(), ev = vel();
  // u: szélesség, v: magasság, d: mélység a külső síktól befelé; középre igazítva
  const v3m = (u, v, d) => ajto ? [(d - F / 2) * mm, (v - H / 2) * mm, (u - W / 2) * mm] : [(u - W / 2) * mm, (v - H / 2) * mm, (F / 2 - d) * mm], ki = ajto ? ([x, y, z]) => [-z, y, x] : q => q;
  const lap = (Q, n) => { const X = Q.map(q => v3m(...q)), [a, b, c] = X, e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), nn = ki(n), k = nn[0] * (e[1] * f[2] - e[2] * f[1]) + nn[1] * (e[2] * f[0] - e[0] * f[2]) + nn[2] * (e[0] * f[1] - e[1] * f[0]) > 0;
    for (const i of k ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...X[i]); N.push(...nn); U.push(Q[i][0] * mm / .6 + eu, Q[i][1] * mm / 1.2 + ev); const s = 1 - .05 * Math.min(5, Q[i][2] < F ? Q[i][2] : 0); C.push(s, s, s); } };
  const vonal = (...Q) => { for (let i = 1; i < Q.length; i++) E.push(...v3m(...Q[i - 1]), ...v3m(...Q[i])); }, ferde = (nu, nv, ds, dd) => { const l = Math.hypot(ds, dd); return [nu * dd / l, nv * dd / l, ds / l]; };
  const keret = (u0, v0, u1, v1, K) => {                            // körbefutó profil és a közepe
    for (let i = 1; i < K.length; i++) { const [s, d] = K[i - 1], [t, e] = K[i], a = [u0 + s, v0 + s, d], b = [u1 - s, v0 + s, d], c = [u1 - s, v1 - s, d], g = [u0 + s, v1 - s, d], A2 = [u0 + t, v0 + t, e], B2 = [u1 - t, v0 + t, e], C2 = [u1 - t, v1 - t, e], G2 = [u0 + t, v1 - t, e], n = (x, y) => ferde(x, y, t - s, e - d);
      lap([a, b, B2, A2], n(0, 1)); lap([b, c, C2, B2], n(-1, 0)); lap([c, g, G2, C2], n(0, -1)); lap([g, a, A2, G2], n(1, 0)); if (d !== e) vonal(A2, B2, C2, G2, A2); }
    const [s, d] = K.at(-1); lap([[u0 + s, v0 + s, d], [u1 - s, v0 + s, d], [u1 - s, v1 - s, d], [u0 + s, v1 - s, d]], [0, 0, 1]);
  };
  let D0 = 0;                                                       // ilyen mélyen kezdődnek a sík oldalak
  if (m.kor) { D0 = m.kor[0][1]; keret(0, 0, W, H, m.kor); }
  else if (m.tok) {
    const k = m.tok, r = 3, L = (a, b, c, d, z) => lap([[a, c, z], [b, c, z], [b, d, z], [a, d, z]], [0, 0, 1]);
    L(0, k, 0, H, 0); L(W - k, W, 0, H, 0);                         // a két álló léc végigfut, a fekvők közéjük illeszkednek
    for (const [a, i] of [[k, 1], [W - k, -1]]) { lap([[a, 0, 0], [a, H, 0], [a + i * r / 2, H, 2.5], [a + i * r / 2, 0, 2.5]], ferde(i, 0, r / 2, 2.5)); vonal([a, 0, 0], [a, H, 0]); for (const [v0, v1] of [[0, k], [H - k, H]]) lap([[a + i * r / 2, v0, 2.5], [a + i * r / 2, v1, 2.5], [a + i * r, v1, 0], [a + i * r, v0, 0]], ferde(-i, 0, r / 2, 2.5)); lap([[a + i * r / 2, k, 2.5], [a + i * r / 2, H - k, 2.5], [a + i * r, H - k, 4], [a + i * r, k, 4]], ferde(i, 0, r / 2, 1.5)); }
    for (const [v0, v1, v, i] of [[0, k, k, 1], [H - k, H, H - k, -1]]) { L(k + r, W - k - r, v0, v1, 0); lap([[k + r, v, 0], [W - k - r, v, 0], [W - k - r, v + i * 2, 4], [k + r, v + i * 2, 4]], ferde(0, i, 2, 4)); vonal([k, v, 0], [W - k, v, 0]); }
    L(k + r, W - k - r, k + 2, H - k - 2, 4);
  } else {
    D0 = m.max; const d = u => { const t = (((u - 23.5 + 12.5) % 25) + 25) % 25 - 12.5; return m.borda(Math.abs(t)); }, n = Math.round(W / .8);
    for (let i = 0; i < n; i++) { const a = W * i / n, b = W * (i + 1) / n, da = d(a), db = d(b), l = Math.hypot(b - a, db - da); lap([[a, 0, da], [b, 0, db], [b, H, db], [a, H, da]], [(db - da) / l, 0, (b - a) / l]); for (const [v, y] of [[0, -1], [H, 1]]) lap([[a, v, D0], [b, v, D0], [b, v, db], [a, v, da]], [0, y, 0]); }
    for (const [u, x] of [[0, -1], [W, 1]]) lap([[u, 0, D0], [u, H, D0], [u, H, d(u)], [u, 0, d(u)]], [x, 0, 0]);
  }
  for (const [u, x] of [[0, -1], [W, 1]]) lap([[u, 0, D0], [u, H, D0], [u, H, F], [u, 0, F]], [x, 0, 0]);
  for (const [v, y] of [[0, -1], [H, 1]]) lap([[0, v, D0], [W, v, D0], [W, v, F], [0, v, F]], [0, y, 0]);
  lap([[0, 0, F], [W, 0, F], [W, H, F], [0, H, F]], [0, 0, -1]);
  for (const z of [D0, F]) vonal([0, 0, z], [W, 0, z], [W, H, z], [0, H, z], [0, 0, z]); for (const [u, v] of [[0, 0], [W, 0], [W, H], [0, H]]) vonal([u, v, D0], [u, v, F]);
  const geo = new THREE.BufferGeometry(), vg = new THREE.BufferGeometry(); for (const [k, L, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(L, n)); vg.setAttribute('position', new THREE.Float32BufferAttribute(E, 3));
  return { geo, vonal: vg };
}
