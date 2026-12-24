// Lakberendezési tárgyak, mm-ben, a saját talppontjuk (0, 0, 0) fölött. A bikát lekerekített testek összeolvasztása adja, az esernyőtartót kivágott lemezek.
import * as THREE from 'three';

/* ---------- bika: x: a farától az orra felé, y: magasság, z: oldalra ---------- */
// [pontok, sugarak, összeolvadás mértéke, világosabb bronz]
const tukor = (P, R, k, v = 0) => [[P, R, k, v], [P.map(([x, y, z]) => [x, y, -z]), R, k, v]];
const TESTEK = [
  [[[36, 82, 0], [66, 77, 0]], [33, 32], 1], [[[66, 77, 0], [100, 76, 0]], [32, 34], 14], [[[100, 76, 0], [148, 82, 0]], [34, 34], 14],
  [[[126, 104, 0], [164, 97, 0]], [17, 17], 16], [[[150, 82, 0], [184, 78, 0]], [33, 25], 14], [[[166, 62, 0], [190, 60, 0]], [13, 9], 12],
  [[[196, 78, 2], [212, 66, 4]], [20, 17], 9], [[[212, 66, 4], [235, 46, 7]], [16, 12], 7], [[[236, 45, 7], [240, 42, 7]], [11.5, 11], 3, .8], [[[220, 48, 5], [233, 37, 7]], [7, 5.5], 4],
  ...tukor([[40, 84, 17], [48, 58, 24]], [23, 17], 10), ...tukor([[150, 84, 17], [152, 62, 25]], [21, 16], 10),
  [[[48, 58, 24], [34, 34, 26]], [21, 12.5], 9], [[[34, 34, 26], [54, 14, 27]], [12, 8.5], 6], [[[54, 12, 27], [64, 7, 28]], [9.5, 8.5], 2.5, 1],
  [[[48, 58, -24], [24, 34, -27]], [21, 12.5], 9], [[[24, 34, -27], [30, 14, -28]], [12, 8.5], 6], [[[30, 12, -28], [40, 7, -29]], [9.5, 8.5], 2.5, 1],
  [[[152, 62, 25], [174, 38, 34]], [20, 13], 10], [[[174, 38, 34], [203, 15, 40]], [12.5, 8.5], 6], [[[203, 13, 40], [215, 7, 42]], [9.5, 8.5], 2.5, 1],
  [[[152, 62, -25], [166, 38, -33]], [20, 13], 10], [[[166, 38, -33], [186, 14, -38]], [12.5, 8.5], 6], [[[186, 12, -38], [197, 7, -40]], [9.5, 8.5], 2.5, 1],
  ...[1, -1].flatMap(s => [[[[196, 86, 2 + 8 * s], [197, 87, 2 + 26 * s]], [6.5, 6], 5, .3], [[[197, 87, 2 + 26 * s], [204, 95, 2 + 38 * s]], [6, 4.6], 3, .6], [[[204, 95, 2 + 38 * s], [212, 108, 2 + 41 * s]], [4.6, 2.8], 2, .9], [[[212, 108, 2 + 41 * s], [217, 118, 2 + 39 * s]], [2.8, 1.5], 2, 1], [[[190, 80, 2 + 12 * s], [184, 74, 2 + 29 * s]], [5, 3], 4], [[[212, 76, 4 + 8 * s], [216, 73, 4 + 9 * s]], [4, 3.6], 2, .5]]),
  ...[[14, 104], [7, 118], [8, 131], [18, 139.5], [31, 139], [40, 131], [38, 122], [29, 119]].map((p, i, L) => i && [[[...L[i - 1], 0], [...p, i > 5 ? 3 : 0]], [i > 5 ? 3.4 : 4, i > 6 ? 2.2 : 3.6], i === 1 ? 6 : 2, i > 4 ? .7 : .2]).filter(Boolean),
];
const PRIM = TESTEK.map(([[a, b], [r0, r1], k, v = 0]) => { const d = b.map((q, i) => q - a[i]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return { a, d, l, r0, r1, k, v }; });
function tav(x, y, z, szin) {                                       // előjeles távolság a felülettől; szin esetén a világosabb bronz aránya
  let s = 1e3, c = 0;
  for (const p of PRIM) {
    const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], t = Math.max(0, Math.min(1, (px * p.d[0] + py * p.d[1] + pz * p.d[2]) / p.l)), q = Math.hypot(px - p.d[0] * t, py - p.d[1] * t, pz - p.d[2] * t) - p.r0 - (p.r1 - p.r0) * t;
    const h = Math.max(0, Math.min(1, .5 + .5 * (s - q) / p.k)); s = s * (1 - h) + q * h - p.k * h * (1 - h); if (szin) c = c * (1 - h) + p.v * h;
  }
  if (x > 78 && x < 122 && y > 62 && y < 104) s += .9 * Math.max(0, Math.sin((x + y * .18) * .72)) * Math.sin((x - 78) / 44 * Math.PI) * Math.sin((y - 62) / 42 * Math.PI);      // bordák
  return szin ? c : Math.max(s, -y);                                // a talpa sík
}
export function bikaGeo(c = 2.5) {
  const n = [106, 60, 42], o = [-3, -1.5, -52], N = n.map(q => q + 1), D = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) D[id(i, j, k)] = tav(o[0] + i * c, o[1] + j * c, o[2] + k * c);
  const V = new Int32Array(D.length).fill(-1), P = [], F = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    let m = 0, x = 0, y = 0, z = 0; const v = q => D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const A = v(q), B = v(q | b); if (A < 0 !== B < 0) { const t = A / (A - B); m++; x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); } }
    if (m) { V[id(i, j, k)] = P.length / 3; P.push(o[0] + (i + x / m) * c, o[1] + (j + y / m) * c, o[2] + (k + z / m) * c); }
  }
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
    const A = D[id(i, j, k)] < 0, lap = (a, b, e, f, ford) => ford ? F.push(a, b, e, a, e, f) : F.push(a, e, b, a, f, e);
    if (A !== D[id(i + 1, j, k)] < 0) lap(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], A);
    if (A !== D[id(i, j + 1, k)] < 0) lap(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], A);
    if (A !== D[id(i, j, k + 1)] < 0) lap(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], A);
  }
  const C = [], sotet = [.032, .026, .022], vilagos = [.42, .27, .13], M = [], e = .8;
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]], g = [tav(x + e, y, z) - tav(x - e, y, z), tav(x, y + e, z) - tav(x, y - e, z), tav(x, y, z + e) - tav(x, y, z - e)], l = Math.hypot(...g) || 1; M.push(...g.map(q => q / l));
    const f = Math.min(1, .85 * tav(x, y, z, true) + .1 * Math.max(0, g[1] / l) ** 2 + .03); C.push(...sotet.map((q, j) => q + (vilagos[j] - q) * f));
  }
  const geo = new THREE.BufferGeometry(); for (const [k, L] of [['position', P], ['normal', M], ['color', C]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(L, 3)); geo.setIndex(F);
  geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.computeBoundingBox(); return geo;
}

/* ---------- esernyőtartó ---------- */
const csepp = (x, y, h) => { const s = new THREE.Path(), r = h * .27; s.moveTo(x, y + h * .62); s.bezierCurveTo(x + r * .35, y + h * .3, x + r, y + h * .1, x + r, y - h * .1); s.absarc(x, y - h * .1, r, 0, Math.PI, true); s.bezierCurveTo(x - r, y + h * .1, x - r * .35, y + h * .3, x, y + h * .62); return s; };
function ernyo(cx, cy, w, dol) {                                     // hat cikk a bordák között, alattuk a kampós nyél
  const f = ([x, y]) => new THREE.Vector2(cx + (x * Math.cos(dol) - y * Math.sin(dol)) * w, cy + (x * Math.sin(dol) + y * Math.cos(dol)) * w), ki = [], X = [-.5, -.34, -.17, 0, .17, .34, .5], al = x => -.02 - .1 * (1 - 4 * x * x) * .4;
  const borda = (x, t) => { const s = Math.sin(t * Math.PI / 2), q = Math.cos(t * Math.PI / 2); return [x * s, al(x) + (.44 - al(x)) * q]; };
  for (let i = 0; i < 6; i++) { const a = X[i] + .012, b = X[i + 1] - .012, P = []; for (let t = .12; t <= 1.001; t += .11) P.push(borda(a, Math.min(1, t))); for (const u of [.25, .5, .75]) P.push([a + (b - a) * u, al(a) + (al(b) - al(a)) * u + .035 * Math.sin(u * Math.PI)]); for (let t = 1; t >= .119; t -= .11) P.push(borda(b, t)); ki.push(new THREE.Path(P.map(f))); }
  const N = []; for (const [r, ir] of [[.014, 1], [-.014, -1]]) { const L = [[r, -.1], [r, -.46]]; for (let i = 1; i <= 8; i++) { const g = i / 8 * Math.PI, q = .05 - r; L.push([.05 - q * Math.cos(g), -.46 - q * Math.sin(g)]); } N.push(...(ir > 0 ? L : L.reverse())); }
  ki.push(new THREE.Path(N.map(f))); return ki;
}
export function ernyotarto(feher, sotet) {
  const g = new THREE.Group(), W = 155, H = 490, L = 8, v = 1.5, lap = lyuk => { const s = new THREE.Shape([[-W / 2, L], [W / 2, L], [W / 2, H], [-W / 2, H]].map(q => new THREE.Vector2(...q))); s.holes.push(...lyuk); return new THREE.ExtrudeGeometry(s, { depth: v, bevelEnabled: false, curveSegments: 10 }); };
  const A = [...ernyo(0, 118, 118, 0), ...[[-52, 398, 46], [12, 428, 28], [-18, 352, 50], [44, 372, 42], [-48, 300, 38], [30, 296, 30], [-22, 232, 40], [48, 236, 34]].map(q => csepp(...q))];
  const B = [...ernyo(-4, 330, 116, -.3), ...[[-46, 438, 30], [10, 446, 34], [50, 420, 40], [-50, 230, 34], [40, 226, 42], [-6, 190, 34], [28, 140, 48], [-42, 142, 30], [-14, 84, 36], [48, 72, 32], [-50, 60, 40]].map(q => csepp(...q))];
  [A, B, A, B].forEach((q, i) => { const m = new THREE.Mesh(lap(q), feher), p = new THREE.Group(); m.position.z = W / 2 - v; p.rotation.y = i * Math.PI / 2; p.add(m); g.add(p); });
  const d = (x, y, z, a, b, c, m) => { const s = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); s.position.set(x, y, z); g.add(s); };
  d(0, L + 1, 0, W - 4, 2, W - 4, feher); for (const x of [-60, 60]) for (const z of [-60, 60]) d(x, L / 2, z, 20, L, 20, sotet);
  for (const z of [-28, 24]) { d(W / 2 + 1.5, H - 20, z, 2, 42, 12, feher); d(W / 2 + 8, H - 40, z, 14, 2, 12, feher); d(W / 2 + 15, H - 35, z, 2, 12, 12, feher); }      // két akasztó a kisebb esernyőknek
  return g;
}
