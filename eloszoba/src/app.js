import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as M from './model.js';
import { faKep, padloKep, vel } from './anyagok.js';
import { bikaGeo, ernyotarto } from './dekor.js';
import { gyartmanyterv } from './gyartas.js';
import { szabasCsv, szabasXlsx } from '../../kozos/szabas.js';
import { NF_SZIN, NF_MINTA, nfSzin, nfGond } from './nettfront.js';
import { DONTES, MERES, VASALAT } from './egyeztetes.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { A, HELYISEG, ULOKE, POLCSOR, PANEL, SOR, MODULOK, LIFT, SZIN } = M;
const mm = .001, v3 = p => new THREE.Vector3(p[0] * mm, p[1] * mm, p[2] * mm), lassu = matchMedia('(prefers-reduced-motion:reduce)').matches;
const all = { nezet: '', sor: 'sor', val: '', resz: 'mind', egyedul: false, elem: -1, szet: 60, elszin: true, front: true, fal: true, mennyezet: true, meret: false, el: true, fogo: true, panel: true, led: true, dekor: true, feny: 60, robb: 0 };
const be = { aljlap: true, labazat: false, felsolec: true, panelElol: false, nyitott: 'mind', fogo: 'rud160' };

/* ---------- jelenet ---------- */
const vaszon = $('#vaszon'); let rajz;
try { rajz = new THREE.WebGLRenderer({ canvas: vaszon, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('#betolt').textContent = 'A böngésző nem tud 3D-t megjeleníteni (a WebGL ki van kapcsolva vagy nem támogatott).'; throw e; }
rajz.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rajz.toneMapping = THREE.NeutralToneMapping;
rajz.shadowMap.enabled = true; rajz.shadowMap.type = THREE.PCFSoftShadowMap; rajz.shadowMap.autoUpdate = false;
const szin = new THREE.Scene(); szin.background = new THREE.Color('#ddd8d0');
const pm = new THREE.PMREMGenerator(rajz); szin.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
let kell = true; const frissit = arny => { kell = true; if (arny === true) rajz.shadowMap.needsUpdate = true; };

const std = p => new THREE.MeshStandardMaterial({ roughness: .7, ...p });
const G = {
  front: std({ roughness: .62 }), mart: std({ roughness: .62, vertexColors: true }), korpusz: std({ map: faKep }), fa: std({ map: faKep, roughness: .6 }), polc: std({ map: faKep, roughness: .6 }), alj: std({ map: faKep, roughness: .6 }), lab: std({ color: '#1d1d1e' }), fogo: std({ color: '#121213', roughness: .45, metalness: .4 }),
  fem: std({ color: '#b9bcbf', roughness: .35, metalness: .8 }), rud: std({ color: '#c8cacc', roughness: .25, metalness: .9 }), hatter: std({ color: '#1b1917', roughness: .95 }),
  fal: std({ color: '#f4f4f3', roughness: .95 }), padlo: std({ map: padloKep, color: '#dedede', roughness: .2, envMapIntensity: .6 }), ajto: std({ map: faKep, color: '#d9d2c6', roughness: .7 }), feher: std({ color: '#f6f7f7', roughness: .35 }),
  uveg: std({ color: '#4b5557', roughness: .28 }), keret: std({ color: '#77736e', roughness: .5 }), lampa: new THREE.MeshBasicMaterial({ color: '#fff' }), led: new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), szegely: std({ color: '#d9d9d8', roughness: .3 }),
};
G.hat = G.korpusz; G.huzo = std({ roughness: .4, metalness: .45 }); const elZart = std({ color: '#1f49d6', roughness: .8 }), elNyers = std({ color: '#ee7a1a', roughness: .9 });      // a gyártási nézetben: élzárt és nyers él
const derengA = (() => {                                            // a LED puha fénye a padlón
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), k = g.createImageData(256, 64);
  for (let i = 0; i < 256 * 64; i++) { const x = (i % 256) / 255, y = (i >> 8) / 63, s = v => v * v * (3 - 2 * v), a = s(Math.min(1, Math.min(x, 1 - x) * 7)) * s(Math.max(0, 1 - Math.abs(y - .45) / .5)); k.data.set([255, 205, 140, a * 150], i * 4); }
  g.putImageData(k, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
})();
const elA = new THREE.LineBasicMaterial({ color: '#14100c', transparent: true, opacity: .42 }), valA = new THREE.LineBasicMaterial({ color: '#1f49d6' });

// Méretpontos hasáb. A mintás anyagoknál a rost az alkatrész leghosszabb élével párhuzamos.
function doboz(a, b, anyag, x = {}) {
  const m = a.map((v, i) => b[i] - v), geo = new THREE.BoxGeometry(...m.map(v => v * mm));
  if (anyag.map || anyag === G.front) {
    const L = m.indexOf(Math.max(...m)), P = geo.attributes.position, N = geo.attributes.normal, uv = geo.attributes.uv, eu = vel(), ev = vel(), k = x.padlo;
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)].findIndex(q => Math.abs(q) > .5);
      if (k) { uv.setXY(i, (p[0] + (a[0] + m[0] / 2 - k.x0) * mm) / 2.4, -(p[2] + (a[2] + m[2] / 2 - k.z0) * mm) / 2.4); continue; }
      const h = n === L ? (L + 1) % 3 : L, u = [0, 1, 2].find(q => q !== n && q !== h); uv.setXY(i, p[u] / .6 + eu, p[h] / 1.2 + ev);
    }
  }
  const s = new THREE.Mesh(geo, anyag); s.position.set(...a.map((v, i) => (v + b[i]) / 2 * mm)); s.castShadow = x.arny !== false; s.receiveShadow = true; return s;
}
// Mart front: a külső lap valódi mélységgel, a többi oldal sík. A rost mindig függőleges. A mélyebb rész kicsit sötétebb, mert a fény nehezebben ér oda.
function martFront(p, m) {
  const ajto = p.b[0] - p.a[0] === A.front, W = ajto ? p.b[2] - p.a[2] : p.b[0] - p.a[0], H = p.b[1] - p.a[1], F = A.front, P = [], N = [], U = [], C = [], E = [], eu = vel(), ev = vel();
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
  const s = new THREE.Mesh(geo, G.mart), l = new THREE.LineSegments(vg, elA); s.position.set(...p.a.map((v, i) => (v + p.b[i]) / 2 * mm)); s.castShadow = s.receiveShadow = true; l.raycast = () => {}; s.add(l); elek.push(l); return s;
}
const elek = [], elez = s => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(s.geometry), elA); l.raycast = () => {}; s.add(l); elek.push(l); return s; };

/* ---------- helyiség ---------- */
const szoba = new THREE.Group(), falak = [], teto = new THREE.Group(), padlo = new THREE.Group(); szin.add(szoba, padlo); szoba.add(teto);
const B = A.belmagassag, KZ = 6300, bejarat = { t: 0, cel: 0, g: null };
for (const [x0, x1, z0, z1] of [[0, 1140, 0, KZ], [1140, 1830, 1030, 3020], [1140, 4310, 3020, 5060]]) {
  padlo.add(doboz([x0, -20, z0], [x1, 0, z1], G.padlo, { padlo: HELYISEG.burkolat, arny: false })); teto.add(doboz([x0, B, z0], [x1, B + 20, z1], G.fal, { arny: false }));
}
for (const f of HELYISEG.falak) {
  const g = new THREE.Group(), T = A.falVastag; falak.push([f, g]); szoba.add(g);
  // t: a fal hossza mentén, q: kifelé
  const d = (t0, t1, y0, y1, q0, q1, anyag, cel = g) => { const c0 = f.c + f.ki * q0, c1 = f.c + f.ki * q1, a = Math.min(c0, c1), b = Math.max(c0, c1), s = f.tengely === 'x' ? doboz([a, y0, t0], [b, y1, t1], anyag, { arny: false }) : doboz([t0, y0, a], [t1, y1, b], anyag, { arny: false }); cel.add(s); return s; };
  const sz = (a, b) => { if (b - a > 1) { d(a, b, 0, B, 0, T, G.fal); d(a, b, 0, HELYISEG.szegely, -8, 0, G.szegely); } };
  let t = f.k[0];
  for (const [a, b, tip, , jobb] of f.nyilas) {
    sz(t, a); t = b;
    if (tip === 'ajto') {
      const H = A.ajtoMagas, K = 70; d(a - 2, b + 2, H - 2, B, 0, T, G.fal);
      d(a, a + K, 0, H, -14, T, G.ajto); d(b - K, b, 0, H, -14, T, G.ajto); d(a + K, b - K, H - K, H, -14, T, G.ajto); d(a + K, b - K, 0, H - K, 55, 95, G.ajto);
      const kx = jobb ? b - K - 60 : a + K + 60; d(kx - 9, kx + 9, 1010, 1028, 10, 55, G.fogo); jobb ? d(kx - 120, kx + 9, 1010, 1028, 0, 14, G.fogo) : d(kx - 9, kx + 120, 1010, 1028, 0, 14, G.fogo); d(kx - 22, kx + 22, 925, 965, 49, 55, G.fogo);
    } else {
      const H = A.bejaratMagas, K = 60; d(a, b, H, B, 20, T, G.feher);
      d(a, a + K, 0, H, 0, 80, G.feher); d(b - K, b, 0, H, 0, 80, G.feher); d(a + K, b - K, H - K, H, 0, 80, G.feher);
      if (tip === 'uveg') { d(a + K, b - K, 0, K, 0, 80, G.feher); d(a + K, b - K, K, H - K, 34, 46, G.uveg); }
      else {
        const l = new THREE.Group(), [u, v] = [a + K, b - K], w = v - u, hz = b - 60; l.position.set(4.31, 0, hz * mm); g.add(l); bejarat.g = l; const r = (...p) => { const s = d(...p, l); s.position.x -= 4.31; s.position.z -= hz * mm; s.userData.bejarat = true; };
        r(u, v, 8, H - K, 5, 70, G.feher); r(u + w * .4, u + w * .6, 150, H - K - 130, -1, 5, G.uveg);
        for (const o of [.12, .7]) { const p = u + w * o, q = p + w * .18; r(p, p + 5, 150, H - K - 130, 3, 5.5, G.keret); r(q, q + 5, 150, H - K - 130, 3, 5.5, G.keret); r(p, q, 150, 155, 3, 5.5, G.keret); r(p, q, H - K - 135, H - K - 130, 3, 5.5, G.keret); }
        r(u + 35, u + 165, 1040, 1060, -50, -34, G.feher); r(u + 35, u + 55, 1040, 1060, -36, 5, G.feher); r(u + 28, u + 62, 940, 1090, -4, 5, G.feher);
      }
    }
  }
  sz(t, f.k[1]);
}
const lampak = [];
for (const [x, z] of HELYISEG.lampak) {
  teto.add(doboz([x - 85, B - 45, z - 85], [x + 85, B, z + 85], G.keret, { arny: false }), doboz([x - 78, B - 48, z - 78], [x + 78, B - 45, z + 78], G.lampa, { arny: false }));
  const l = new THREE.PointLight('#fff8ee', 1, 0, 1.6); l.position.set(x * mm, (B - 140) * mm, z * mm); szin.add(l); lampak.push(l);
}
{ const c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .055, .035, 24), G.feher), [x, z] = HELYISEG.fustjelzo; c.position.set(x * mm, (B - 17) * mm, z * mm); teto.add(c); }
const alap = new THREE.HemisphereLight('#ffffff', '#f3efe9', 1); szin.add(alap);
const arnyek = [[3.0, 4.5, 2.6, 3.1], [.35, 2.9, 1.7, 2.0]].map(([x, z, tx, tz]) => {
  const l = new THREE.SpotLight('#fffaf2', 1, 0, 1.35, .7, 1.2); l.position.set(x, 2.78, z); l.target.position.set(tx, .3, tz); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0006; l.shadow.normalBias = .012; l.shadow.radius = 5; l.shadow.camera.near = .1; l.shadow.camera.far = 9; szin.add(l, l.target); return l;
});

/* ---------- lakberendezési tárgyak ---------- */
const dekorG = new THREE.Group(); szin.add(dekorG);
{
  const { bika, ernyo } = M.DEKOR, rak = (g, d) => { g.scale.setScalar(mm); g.position.copy(v3(d.hely)); g.rotation.y = d.forgat; g.traverse(o => { o.castShadow = o.receiveShadow = !!o.isMesh; }); g.userData.felirat = `${d.nev}, ${d.meret.join(' × ')} mm`; dekorG.add(g); };
  const geo = bikaGeo(), b = geo.boundingBox; geo.scale(bika.meret[0] / (b.max.x - b.min.x), bika.meret[1] / b.max.y, 1);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, std({ vertexColors: true, roughness: .36, metalness: .72 }))); rak(g, bika);
  rak(ernyotarto(std({ color: '#d4d4d1', roughness: .5, side: THREE.DoubleSide }), G.fogo), ernyo);
}

/* ---------- bútor ---------- */
const butor = new THREE.Group(), panelG = new THREE.Group(), panelR = {}, ledG = new THREE.Group(); szin.add(butor, panelG, ledG);
const allas = {};                                                  // mozgó egység -> { t, cel }, újraépítés után is megmarad
let minta = 'A33/R3', D, kocsik, mozgok, lapok;
const urit = g => { g.traverse(o => o.geometry?.dispose()); g.clear(); };
function epites() {
  urit(butor); urit(panelG); urit(ledG); elek.length = 0; D = M.epit(be); kocsik = {}; mozgok = {}; lapok = [];
  D.korpusz.forEach(k => { const g = new THREE.Group(); g.userData.k = k; butor.add(g); kocsik[k.id] = g; });
  for (const m of D.mozgo) {
    const g = new THREE.Group(); kocsik[m.k].add(g); allas[m.id] ??= { t: 0, cel: 0 }; mozgok[m.id] = { m, g };
    if (m.fajta === 'ajto') g.position.copy(v3(m.forgas));
    if (m.fajta === 'lift') lift(m, g);
  }
  for (const p of D.al) {
    const mi = NF_MINTA[minta], b2 = p.nev === 'Fogantyú' ? p.b[0] - p.a[0] === 22 ? [[p.a, [p.b[0] + 9, p.b[1], p.b[2]]]] : [[[p.a[0], p.a[1], p.a[2] - 9], p.b]] : [[p.a, p.b]];   // a fogantyú a mart rész aljáig ér
    const gomb = p.nev === 'Fogantyú' && be.fogo === 'gomb', s = gomb ? gombTest(p) : p.osztas && mi.cs !== 'Sima' ? martFront(p, mi) : elez(doboz(...b2[0], p.nev === 'Fogantyú' ? G.huzo : G[p.anyag])), q = p.mozgo && mozgok[p.mozgo]; if (q) s.position.sub(q.g.position);
    if (p.anyag === 'hat' && p.k.startsWith('S-')) s.material = [0, 1, 2, 3, 4, 5].map(i => i === 4 ? G.polc : G.korpusz);      // a hátlap ülőke felől látszó éle a famintás oldalhoz illik
    s.userData = { p, alap: s.position.clone(), anyag: s.material }; if (p.el && s.geometry.groups.length === 6) { const m = p.a.map((v, i) => p.b[i] - v), t = m.indexOf(Math.min(...m)); s.userData.elAnyag = [0, 1, 2, 3, 4, 5].map(i => i >> 1 === t ? G[p.anyag] : p.el.some(([q, r]) => q === i >> 1 && (r > 0) === !(i & 1)) ? elZart : elNyers); } (q ? q.g : kocsik[p.k]).add(s); lapok.push(s);
  }
  // falpanel: helyenként egy csoport, a lamellák és a háttér egybevonva
  for (const n of ['fal', 'elol']) panelG.add(panelR[n] = new THREE.Group());
  for (const p of M.panel(be)) panelR[p.hely].add(doboz(p.a, p.b, p.tipus === 'hatter' ? G.hatter : G.fa));
  for (const p of M.fogasok()) {
    const rud = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .055, 16), G.fogo), gomb = new THREE.Mesh(new THREE.CylinderGeometry(.023, .023, .012, 24), G.fogo);
    for (const [s, z] of [[rud, .0275], [gomb, .06]]) { s.rotation.x = Math.PI / 2; s.position.copy(v3(p)); s.position.z += z; s.castShadow = true; panelR.fal.add(s); }
  }
  // melegfehér fény: süllyesztett spot a sarokpolc fedőlapjának közepén, LED-csík az ülőke alatt
  const S = MODULOK.at(-1), y = S.polc.teteje - A.lap, U = ULOKE, led = (a, b) => ledG.add(doboz(a, b, G.led, { arny: false }));
  led([U.x0 + 60, A.lab - 5, U.z0 + 330], [U.x0 + U.w - 60, A.lab, U.z0 + 338]);
  const sx = SOR.hat - S.d / 2, sz = S.z0 + (S.w + A.lap) / 2, korong = (r, m, h, a) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * mm, r * mm, h * mm, 32), a); c.position.set(sx * mm, (y - m) * mm, sz * mm); ledG.add(c); };
  korong(34, 1, 2, G.fem); korong(25, 2, 2.5, G.led);
  const spot = new THREE.SpotLight('#ffd9a8', 1.1, 1.2, .72, .6, 1.4); spot.position.set(sx * mm, (y - 6) * mm, sz * mm); spot.target.position.set(sx * mm, 1, sz * mm); ledG.add(spot, spot.target);
  const dereng = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .75), derengA); dereng.rotation.x = -Math.PI / 2; dereng.position.set(2.83, .002, 3.38); dereng.raycast = () => {}; ledG.add(dereng);
  valasztElem(); for (const id in mozgok) allit(id); robbant(); lista(); frissit(true);
}
function gombTest(p) {                                              // kerek gomb, a tengelye a frontra merőleges
  const x = p.b[0] - p.a[0] < 29, r = (p.b[1] - p.a[1]) / 2 * mm, l = (x ? p.b[0] - p.a[0] : p.b[2] - p.a[2]) * mm, s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 28), G.huzo); if (x) s.geometry.rotateZ(Math.PI / 2); else s.geometry.rotateX(Math.PI / 2);
  s.position.set(...p.a.map((v, i) => (v + p.b[i]) / 2 * mm)); s.castShadow = true; return s;
}
function lift(m, g) {
  g.position.set(m.x * mm, m.y * mm, 0); const [z0, z1] = m.z, kar = [];
  for (const z of [z0 + 14, z1 - 14]) { const h = doboz([-60, -70, z - 12], [60, 70, z + 12], G.keret); g.add(h); const k = doboz([-8, 0, z - 6], [8, 1000, z + 6], G.fem); kar.push(k); g.add(k); }
  const rud = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, (z1 - z0 - 28) * mm, 20), G.rud); rud.rotation.x = Math.PI / 2; rud.castShadow = true; g.add(rud);
  const fog = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .3, 12), G.fogo); g.add(fog);
  g.traverse(o => { o.userData.lift = m.id; });
  mozgok[m.id].allit = t => {
    const f = t * LIFT.nyitSzog * Math.PI / 180, h = (LIFT.rud - LIFT.forgas + (LIFT.nyitHossz - LIFT.rud + LIFT.forgas) * t) * mm, x = -Math.sin(f) * h, y = Math.cos(f) * h;
    for (const k of kar) { k.scale.y = h; k.position.x = x / 2; k.position.y = y / 2; k.rotation.z = f; }
    rud.position.set(x, y, (z0 + z1) / 2 * mm); fog.position.set(x, y - .15, (z0 + z1) / 2 * mm);
  };
}
function allit(id) {
  const { m, g, allit: sajat } = mozgok[id], t = allas[id].t;
  if (m.fajta === 'ajto') g.rotation.y = m.jel * t * Math.PI / 2; else if (m.fajta === 'fiok') g.position.copy(v3(m.ir.map(v => v * m.ut * t))); else sajat(t);
}
const cel = (id, v) => {
  const m = mozgok[id].m; allas[id].cel = v;
  if (v && m.ajto) cel(m.ajto, 1);                                 // a tálca és a lift csak nyitott ajtónál mozdul
  if (v && m.fajta === 'lift') D.mozgo.forEach(q => q.k === m.k && q.fajta === 'ajto' && cel(q.id, 1));
  if (!v && m.fajta === 'ajto') D.mozgo.forEach(q => { if (q.ajto === id || q.fajta === 'lift' && q.k === m.k) allas[q.id].cel = 0; });
  frissit();
};
const nyitott = id => allas[id].cel === 1;
function mozog(dt) {
  let v = false; const lep = (o, cel) => { const d = cel - o.t; if (Math.abs(d) < 1e-4) return false; o.t = lassu ? cel : Math.abs(d) < .004 ? cel : o.t + d * Math.min(1, dt * 7); return true; };
  for (const id in mozgok) {
    const { m } = mozgok[id], o = allas[id]; let c = o.cel;
    if (m.fajta === 'ajto' && !c && D.mozgo.some(q => (q.ajto === id || q.fajta === 'lift' && q.k === m.k) && allas[q.id].t > .02)) c = 1;     // amíg valami kint van, az ajtó vár
    if (c && (m.ajto && allas[m.ajto].t < .97 || m.fajta === 'lift' && D.mozgo.some(q => q.k === m.k && q.fajta === 'ajto' && allas[q.id].t < .97))) { v = true; continue; }
    if (lep(o, c)) { allit(id); v = true; }
  }
  if (lep(bejarat, bejarat.cel)) { bejarat.g.rotation.y = bejarat.t * 80 * Math.PI / 180; v = true; }
  if (v) frissit(true); return v;
}
let elem = null;                                                    // a gyártási nézetben látszó elem: egy fiók vagy egy korpusz
const valasztElem = () => { elem = all.elem < 0 ? null : M.elemek(D, all.val)[all.elem] || null; if (!elem) all.elem = -1; else if (elem.fajta === 'fiok') Object.assign(allas[elem.id], { t: 0, cel: 0 }); };
const elemDoboz = () => [0, 1, 2].map(i => [Math.min(...elem.al.map(p => p.a[i])), Math.max(...elem.al.map(p => p.b[i]))]);
function eltol(p) {                                                 // szétszedve: minden lap a saját oldala felé mozdul, a fiók alja lefelé
  const s = all.szet / 100, B2 = elemDoboz(), k = elem.fajta === 'fiok' ? [.8, .5, .8] : [.7, .35, .5], d = p.a.map((v, i) => ((v + p.b[i]) / 2 - (B2[i][0] + B2[i][1]) / 2) * k[i] * s);
  if (/ alja$/.test(p.nev)) d[1] -= 130 * s; if (p.tipus === 'Fiókfront' || elem.fajta === 'fiok' && p.nev === 'Fogantyú') d[2] = 230 * s; return d;
}
function robbant() {
  if (elem) { for (const id in kocsik) kocsik[id].position.set(0, 0, 0); for (const l of lapok) { l.position.copy(l.userData.alap); if (elem.al.includes(l.userData.p)) l.position.add(v3(eltol(l.userData.p))); } return; }
  const s = all.robb / 100;
  for (const l of lapok) { const { p, alap } = l.userData, k = kocsik[p.k].userData.k; l.position.copy(alap); if (s && k.id !== 'Ü-tető') p.a.forEach((v, i) => { l.position.setComponent(i, alap.getComponent(i) + ((v + p.b[i]) - (k.a[i] + k.b[i])) / 2 * mm * s * .55); }); }
  for (const id in kocsik) { const g = kocsik[id], k = g.userData.k, i = MODULOK.findIndex(m => m.jel === k.modul); if (i >= 0) g.position.set(0, k.resz === 'felso' ? s * .9 : 0, (i - 4) * .38 * s); else if (id === 'P') g.position.set(.55 * s, .9 * s, .5 * s); else { const n = id === 'Ü-tető' ? 2 : +id[1] - 1; g.position.set((.55 + n * .26) * s, id === 'Ü-tető' ? .75 * s : 0, .5 * s); } }
}

/* ---------- méretvonalak ---------- */
const meretG = new THREE.Group(), mV = new THREE.LineBasicMaterial({ color: '#1f49d6', depthTest: false }); let cimkek = []; szin.add(meretG);
function meretek(L, H = []) {
  meretG.children.forEach(o => o.geometry.dispose()); meretG.clear(); $('#feliratok').replaceChildren(); cimkek = []; const p = [];
  const cimke = (hely, sz, o) => { const s = document.createElement('span'); s.textContent = sz; if (o) s.className = o; $('#feliratok').append(s); cimkek.push([hely, s]); };
  for (const [a, b, sz, k] of L) { const P = v3(a), Q = v3(b), t = new THREE.Vector3(...k).multiplyScalar(.03); for (const q of [P, Q, P.clone().add(t), P.clone().sub(t), Q.clone().add(t), Q.clone().sub(t)]) p.push(q.x, q.y, q.z); cimke(P.add(Q).multiplyScalar(.5), sz); }
  for (const [h, sz] of H) cimke(v3(h), sz, 'halk');
  if (!p.length) return;
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), mV); l.renderOrder = 10; l.frustumCulled = false; meretG.add(l);
}
const LX = (z, y, P, k = [0, 0, 1]) => P.slice(1).map((v, i) => [[P[i], y, z], [v, y, z], String(M.ker(v - P[i])), k]), LZ = (x, y, P, k = [1, 0, 0]) => P.slice(1).map((v, i) => [[x, y, P[i]], [x, y, v], String(M.ker(v - P[i])), k]), LY = (x, z, P, k) => P.slice(1).map((v, i) => [[x, P[i], z], [x, v, z], String(M.ker(v - P[i])), k]);
function elemMeret() {                                              // szétszedve minden lap a saját méretével, összerakva a külső méretek
  if (all.szet) { const m = new Map(); for (const p of elem.al) { const n = `${p.nev}|${M.meret(p)}`, q = m.get(n); if (q) q.db++; else if (!/láb$/.test(p.nev)) m.set(n, { p, db: 1 }); }
    return [[], [...m.values()].map(({ p, db }) => { const d = eltol(p); return [p.a.map((v, i) => (v + p.b[i]) / 2 + d[i]), `${p.nev}${db > 1 ? ` (${db} db)` : ''}: ${M.meret(p).join(' × ')}`]; })]; }
  const [x, y, z] = elemDoboz(), t = elem.fajta === 'fiok' ? 40 : 90; return [[...LX(z[1] + t, y[0], x), ...LZ(x[0] - t, y[0], z), ...LY(x[0] - t, z[1] + t, y, [1, 0, 0])], []];
}
function meretLista() {
  if (elem) return elemMeret();
  const U = ULOKE, sorZ = [1030, 1830, 2230, 2630, 3030, 3430], jel = MODULOK.map(m => m.jel), y = 2900, Y = [0, 100, 1404, 2740, 2840];
  if (all.robb) return [[], []];
  if (all.egyedul && all.val) {
    if (all.val === 'Ü') return [[...LX(3560, 0, [1830, 2230, 2630, 3030, 3430, 3830]), ...LX(3560, 520, [1830, 3830]), ...LY(1760, 3430, [0, 100, 414, 450], [1, 0, 0]), ...LZ(3900, 450, [3020, 3430])], []];
    if (all.val === 'P') return [[...LX(3560, 2280, [1830, 2230, 2630, 3030, 3430, 3830]), ...LX(3560, 2800, [1830, 3830]), ...LY(1760, 3430, [...new Set([M.felsoAlja(be), 2340, 2740])], [1, 0, 0]), ...LZ(3900, 2340, [3020, 3430])], []];
    const m = MODULOK.find(q => q.jel === all.val), x = 1830 - m.d, z = m.z0, y1 = all.resz === 'also' ? 1404 : 2740, y0 = all.resz === 'felso' ? 1404 : 0;
    const polc = m.sarok ? [100, 1004, 1404, 1804, 2740] : Y.slice(0, 4), H = [...new Set([y0, ...polc.filter(v => v > y0 && v <= y1), y1])];
    const L = [...LZ(x, y1 + 90, [z, z + m.w]), ...LY(x, z - 90, H, [0, 0, 1]), ...LX(z + m.w + 60, y1 + 90, [x, 1830])];
    for (const [r, a] of [[m.also, 100], [m.felso, 1404]]) if (r?.fakk && a >= y0 - 1 && a < y1 && !(all.resz === 'also' && a > 1000)) { let v = a + 18; for (const f of r.fakk) { L.push([[x, v, z + m.w + 50], [x, v + f, z + m.w + 50], String(f), [0, 0, 1]]); v += f + 18; } }
    if (m.sarok && y1 > 1404) { const P = [1404 + A.lap, m.kulcs - A.lap / 2, m.kulcs + A.lap / 2, m.felsoPolc[0], m.felsoPolc[0] + A.lap, m.felsoPolc[1], m.felsoPolc[1] + A.lap, 2740 - A.lap]; for (let i = 0; i < 8; i += 2) L.push(...LY(x, z + m.w + 50, [P[i], P[i + 1]], [0, 0, 1])); }
    return [L, []];
  }
  if (all.nezet === 'felul') return [[
    ...LX(-230, y, [0, 80, 1030, 1140]), ...LX(-430, y, [0, 1140]), ...LZ(-230, y, [0, 70, 1020, 1880, 2830, 5300]), ...LZ(-450, y, [0, 5300]), ...LZ(1330, y, [0, 60, 860, 1030]), ...LX(900, y, [1140, 1830]), ...LZ(2030, y, [1030, 3020]),
    ...LX(2790, y, [1830, 3830, 4310]), ...LX(2590, y, [1830, 4310]), ...LX(5260, y, [1140, 2920, 3720, 4310]), ...LX(5470, y, [1140, 4310]), ...LZ(4540, y, [3020, 5060]),
    ...LZ(1040, y, sorZ), ...LX(3560, y, [1430, 1830, 3830]), ...LZ(3950, y, [3020, 3430])],
  [...MODULOK.map(m => [[1830 - m.d / 2, y, m.z0 + m.w / 2], m.jel === 'S' ? 'Sarok' : m.jel]), [[2830, y, 3225], 'Ülőke'], [[2500, y, 4200], 'Előtér'], [[500, y, 3900], 'Közlekedő'], ...HELYISEG.falak.flatMap(f => f.nyilas.map(([a, b, , s]) => [f.tengely === 'x' ? [f.c - f.ki * 190, y, (a + b) / 2] : [(a + b) / 2, y, f.c - f.ki * 130], s]))]];
  if (all.nezet === 'elol' && all.sor === 'sor') return [[...LZ(1000, 2990, sorZ), ...LZ(1000, 3130, [1030, 3430]), ...LY(1000, 830, Y, [0, 0, 1]), ...LY(1000, 3560, [100, 1004, 1404, 1804, 2740], [0, 0, 1])], jel.map((n, i) => [[1000, 50, (sorZ[i] + sorZ[i + 1]) / 2], n === 'S' ? 'Sarok' : n])];
  if (all.nezet === 'elol') return [[...LX(3600, -90, [1430, 1830, 2230, 2630, 3030, 3430, 3830, 4310], [0, 1, 0]), ...LX(3600, -230, [1830, 3830], [0, 1, 0]), ...LX(3600, 2920, [1830, 3830, 4310], [0, 1, 0]), ...LY(3980, 3600, [0, 450, M.felsoAlja(be), 2740, 2840], [1, 0, 0]), ...LY(1330, 3600, [0, 100, 1004, 1404, 1804, 2740, 2840], [1, 0, 0])], []];
  if (all.nezet === 'oldal' && all.sor === 'sor') return [[...LX(3700, 2920, [1140, 1430, 1830], [0, 1, 0]), ...LX(3700, 3050, [1140, 1830], [0, 1, 0]), ...LY(1040, 3700, Y, [1, 0, 0])], []];
  if (all.nezet === 'oldal') return [[...LZ(4400, 560, [3020, 3430], [0, 1, 0]), ...LY(4400, 3560, [0, 450, M.felsoAlja(be), 2740, 2840], [0, 0, 1])], []];
  if (all.nezet === 'seta') return [[], []];
  return [[...LZ(1100, 2600, [1030, 1830]), ...LZ(1100, 2600, [1830, 2230]), ...LZ(1400, 2600, [2230, 2630, 3030, 3430]), ...LX(3450, 480, [1830, 3830]), ...LX(3450, 480, [3830, 4310]), ...LY(3870, 3430, [0, 450], [1, 0, 0]), ...LY(1400, 3450, [100, 1004, 1404, 1804, 2740], [0, 0, 1])], []];
}

/* ---------- nézetek ---------- */
const kp = new THREE.PerspectiveCamera(60, 1, .03, 60), ko = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 40); let kam = kp;
const vez = new OrbitControls(kp, vaszon); Object.assign(vez, { enableDamping: !lassu, dampingFactor: .12, minDistance: .3, maxDistance: 16, screenSpacePanning: true }); vez.addEventListener('change', () => frissit());
const V = (...p) => new THREE.Vector3(...p), jar = { yaw: 0, pitch: 0, gomb: new Set() }; let keret = null, tw = null;
const PERSP = { persp: [V(.3, 1.6, 5), V(2.75, 1.12, 3.35), 68], kozl: [V(.22, 1.6, 4.75), V(1.05, 1.25, 1.9), 66], kivul: [V(-3.6, 5.2, 9.2), V(1.9, .7, 2.9), 42] };
const ORTO = { felul: [V(2, 12, 2.8), V(2, 0, 2.7999), 5.8, 6.8], 'elol-sor': [V(-9, 1.45, 2.23), V(1, 1.45, 2.23), 3.3, 3.7], 'elol-uloke': [V(2.8, 1.38, 14), V(2.8, 1.38, 3), 3.7, 3.7], 'oldal-sor': [V(1.5, 1.45, 14), V(1.5, 1.45, 3), 1.5, 3.7], 'oldal-uloke': [V(14, 1.35, 3.6), V(3, 1.35, 3.6), 1.8, 3.5] };
function ortoKeret() { if (!keret) return; const a = vaszon.clientWidth / vaszon.clientHeight, h = Math.max(keret[1], keret[0] / a) / 2; Object.assign(ko, { left: -h * a, right: h * a, top: h, bottom: -h }); ko.updateProjectionMatrix(); }
function repul(p, t, fov) {
  const a = kp.aspect || 1; kp.fov = a < 1.15 ? Math.min(82, fov * 1.22) : fov; kp.updateProjectionMatrix();
  if (lassu || all.nezet === '') { kp.position.copy(p); vez.target.copy(t); vez.update(); } else tw = { p0: kp.position.clone(), t0: vez.target.clone(), p: p.clone(), t: t.clone(), k: performance.now() }; frissit();
}
function nezet(n, ut = {}) {
  const orto = ['felul', 'elol', 'oldal'].includes(n), elso = !all.nezet; tw = null; jar.gomb.clear(); $('#alkatresz').hidden = true;
  if (all.robb && !['kivul', 'elol', 'oldal'].includes(n)) { all.robb = 0; $('#k-robb').value = 0; robbant(); }
  if (!ut.elem && all.elem >= 0) { all.elem = -1; elem = null; robbant(); }
  if (all.egyedul && !ut.marad) all.egyedul = false;
  kam = orto ? ko : kp; vez.object = kam; vez.enabled = n !== 'seta'; vez.enableRotate = !orto; ko.zoom = 1;
  vez.mouseButtons.LEFT = orto ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; vez.touches.ONE = orto ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
  $('#alnezet').hidden = n !== 'elol' && n !== 'oldal'; $('#iranyok').hidden = n !== 'seta';
  if (orto) { const [p, t, w, h] = ORTO[n === 'felul' ? n : `${n}-${all.sor}`]; keret = all.robb ? [w * 1.7, h * 1.6] : [w, h]; ko.position.copy(p); ko.far = n === 'felul' ? 40 : { 'elol-sor': 10.95, 'elol-uloke': 11.1, 'oldal-sor': 13.1, 'oldal-uloke': 12.7 }[`${n}-${all.sor}`]; vez.target.copy(t); ortoKeret(); vez.update(); if (all.nezet !== n) { all.meret = true; } }
  else if (n === 'seta') { all.meret = false; kp.position.set(.57, 1.62, 5.7); jar.yaw = -.35; jar.pitch = -.05; kp.fov = kp.aspect < 1.15 ? 78 : 66; kp.updateProjectionMatrix(); vaszon.focus({ preventScroll: true }); }
  else { if (all.nezet !== n && !ut.cel) all.meret = false; if (elso) all.nezet = ''; repul(...(ut.cel || PERSP[n])); }
  all.nezet = n; allapot();
}
function egyedul(jel, resz) {
  if (jel === 'P' || jel === 'Ü') resz = 'mind'; all.val = jel; all.resz = resz; all.egyedul = true; all.robb = 0; $('#k-robb').value = 0; robbant(); all.meret = true;
  const c = jel === 'Ü' ? [V(1.9, 1.25, 5.7), V(2.83, .22, 3.2), 42] : jel === 'P' ? [V(1.9, 2.1, 5.9), V(2.83, 2.5, 3.2), 42] : (() => { const m = MODULOK.find(q => q.jel === jel), z = (m.z0 + m.w / 2) * mm, y = resz === 'also' ? .7 : resz === 'felso' ? 2.05 : 1.4, t = resz === 'mind' ? 3.7 : 2.4; return [V(1.4 - t * .88, y + .35, z + t * .5), V(1.45, y, z), 44]; })();
  nezet('kivul', { marad: true, cel: c });
}

function elemNezet(i) {
  all.elem = i; all.egyedul = true; all.robb = 0; $('#k-robb').value = 0; valasztElem(); if (elem.fajta === 'fiok') allit(elem.id); robbant(); all.meret = true;
  const B2 = elemDoboz(), c = B2.map(([a, b]) => (a + b) / 2 * mm), R = Math.hypot(...B2.map(([a, b]) => b - a)) * mm * (kp.aspect < 1.15 ? 2.3 : elem.fajta === 'fiok' ? 1.95 : 1.6), u = all.val === 'Ü' || all.val === 'P', d = V(...(u ? [-.5, .7, .85] : [-.85, elem.fajta === 'fiok' ? .7 : .35, .6])).normalize().multiplyScalar(R);
  nezet('kivul', { marad: true, elem: true, cel: [V(...c).add(d), V(...c), 40] }); adatlap(); $('#p1').scrollTop = 0;
}

/* ---------- állapot -> látvány ---------- */
const latszik = k => elem ? k.id === elem.k : !all.egyedul || k.modul === all.val && (all.resz === 'mind' || all.val === 'Ü' || k.resz === all.resz);
function allapot() {
  const csak = all.egyedul || all.robb > 0, f = (all.feny / 60) ** 1.4;
  lampak.forEach(l => { l.intensity = .62 * f; }); arnyek.forEach(l => { l.intensity = 5 * f; }); alap.intensity = .3 + 1.15 * f; szin.environmentIntensity = .1 + .28 * f; G.lampa.color.set('#fff').multiplyScalar(all.feny ? 1 : .55);
  for (const id in kocsik) kocsik[id].visible = latszik(kocsik[id].userData.k);
  $('#eljel').hidden = !elem || !all.elszin;
  for (const l of lapok) { const p = l.userData.p, fr = p.osztas; l.material = elem && all.elszin && l.userData.elAnyag || l.userData.anyag; const h = p.nev === 'Fogantyú'; l.visible = elem ? elem.al.includes(p) : (all.front || !fr && !h) && (all.fogo || !h); }
  for (const id in mozgok) if (mozgok[id].m.fajta === 'lift') mozgok[id].g.visible = !elem;
  for (const l of elek) { const v = all.val && !all.egyedul && kocsik[l.parent.userData.p.k].userData.k.modul === all.val; l.material = v ? valA : elA; l.visible = v || all.el; }
  szoba.visible = !csak; padlo.visible = !csak; panelG.visible = all.panel && !csak; ledG.visible = all.led && !csak; dekorG.visible = all.dekor && !csak;
  meretek(...(all.meret ? meretLista() : [[]]));
  $$('#nezetek button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nezet === all.nezet && !all.egyedul)); $$('#alnezet button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sor === all.sor));
  $$('[data-k]').forEach(b => { b.checked = all[b.dataset.k]; }); $$('[data-be]').forEach(b => { b.checked = be[b.dataset.be]; }); $$('#nyitott button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === be.nyitott));
  $('#k-fogo').value = be.fogo; $('#robb-ki').textContent = all.robb + '%'; $('#feny-ki').textContent = all.feny + '%'; $$('#valaszto button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === all.val)); mindGomb(); mentesKi(); frissit(true);
}
function kulso() {                                                  // kívülről nézve a felénk eső falak és a mennyezet eltűnnek
  const p = kam.position, felul = all.nezet === 'felul', kint = f => all.fal && (p[f.tengely] / mm - f.c) * f.ki < 0 && !(f.takar && (p.x < 0 || p.y > B * mm));
  for (const [f, g] of falak) g.visible = kint(f);
  teto.visible = all.mennyezet && !felul && p.y < B * mm;
}

/* ---------- panel ---------- */
const td = (...c) => `<tr>${c.map((x, i) => i ? `<td>${x}</td>` : `<th>${x}</th>`).join('')}</tr>`, nevek = [...MODULOK.map(m => [m.jel, m.nev, m]), ['Ü', ULOKE.nev, ULOKE], ['P', POLCSOR.nev, POLCSOR]];
const modMozgo = jel => D.mozgo.filter(m => kocsik[m.k].userData.k.modul === jel);
$('#valaszto').innerHTML = nevek.map(([j, n]) => `<button data-n="${j}" aria-label="${n}">${j === 'S' ? 'Sarok' : j === 'Ü' ? 'Ülőke' : j === 'P' ? 'Felső' : j}</button>`).join('');
$('#valaszto').onclick = e => { const n = e.target.dataset.n; if (!n) return; if (all.egyedul) egyedul(n, all.resz); else { all.val = all.val === n ? '' : n; allapot(); } adatlap(); };
// a fiók beépítése felülnézetben, a modell lapjaiból rajzolva; lent van a szekrény eleje
function beepitRajz() {
  const B2 = M.beepites(D, elem), { u, v } = B2, w = u.ig - u.tol, h = v.ig, sz = { fa: '#d9b88b', fem: '#8d9194', hat: '#6b655c', front: '#3d4145' }, b = q => q.ki.find(([n]) => n === 'A fiók belseje')[1];
  const elotte = q => q.ki.slice(0, q.ki.findIndex(([n]) => n === 'A fiók belseje')).reduce((s, [, x]) => s + x, 0), um = elotte(u), vm = elotte(v);
  const lanc = ({ ki }, nev) => `<table>${ki.map(([n, x]) => td(n, `${M.ker(x)} mm`)).join('')}<tr class="ossz"><th>${nev}</th><td>${M.ker(ki.reduce((s, [, x]) => s + x, 0))} mm</td></tr></table>`;
  return `<h2>A fiók helye felülnézetben</h2><svg class="beepit" viewBox="${u.tol - 4} -4 ${w + 8} ${h + 8}" role="img" aria-label="A fiók a szekrényben, felülnézetben">${B2.L.filter(q => q.u[1] > u.tol && q.u[0] < u.ig).map(q => { const a = Math.max(q.u[0], u.tol), z = Math.min(q.u[1], u.ig); return `<rect x="${a}" y="${q.v[0]}" width="${z - a}" height="${q.v[1] - q.v[0]}" fill="${sz[q.p.anyag] || '#efeeea'}"/>`; }).join('')}
    <text x="${u.tol + um + b(u) / 2}" y="${v.tol + vm + b(v) / 2}">${M.ker(b(u))} × ${M.ker(b(v))}</text></svg><p class="kis">Fent van a fal, lent a szekrény eleje.</p><h2>Mélység, a faltól előre</h2>${lanc(v, 'Teljes mélység')}<h2>Szélesség, balról jobbra</h2>${lanc(u, 'Oldallaptól oldallapig')}`;
}
function elemLap() {
  const fi = elem.fajta === 'fiok', B2 = elemDoboz().map(([a, b]) => M.ker(b - a)), L = M.jegyzek(elem.al), oldalt = all.val === 'Ü' || all.val === 'P', [w, d] = oldalt ? [B2[0], B2[2]] : [B2[2], B2[0]];
  $('#adatlap').innerHTML = `<div class="gombok"><button data-resz="mind">Vissza a szekrényhez</button><button data-terv="1" class="fo">Gyártmányterv PDF</button></div><div id="terv-kesz" role="status"></div>${tipusLap()}<h3>${elem.nev}</h3><p>${elem.db} db készül belőle. ${fi ? 'Sínnel együtt ' : ''}${w} × ${d} × ${B2[1]} mm, szélesség × mélység × magasság.</p>
    <label class="csu"><span>Szétszedve <output>${all.szet}%</output></span><input type="range" id="k-szet" min="0" max="100" value="${all.szet}"></label><p class="kis">Teljesen balra húzva összerakva látszik, a külső méretekkel.</p>
    <label class="kap"><span>Élzárás színnel jelölve</span><input type="checkbox" id="k-elszin"${all.elszin ? ' checked' : ''}></label>
    <h2>Lapok és vasalat egy darabhoz</h2><p class="kis">Élzáró egy darabhoz: ${M.elMeter(elem.al).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} m</p><table>${L.map(p => td(`${p.nev}, ${p.db} db<small>${p.anyag}${p.el ? `<br>Élzárás: ${p.el}` : ''}</small>`, `${p.h} × ${p.s} × ${p.v}`)).join('')}</table>${fi ? beepitRajz() : ''}`;
  $('#k-elszin').onchange = e => { all.elszin = e.target.checked; allapot(); };
  $('#k-szet').oninput = e => { all.szet = +e.target.value; e.target.previousElementSibling.querySelector('output').textContent = all.szet + '%'; robbant(); allapot(); };
}
function adatlap() {
  if (elem) return elemLap();
  const [j, n, m] = nevek.find(q => q[0] === all.val) || [];
  if (!j) { $('#adatlap').innerHTML = `<p>Válassz szekrényt fent, vagy koppints rá a modellben. Az ajtók, fiókok és tálcák koppintásra nyílnak. A kiválasztott szekrénynél a Gyártási nézet külön mutatja a fiókokat és a korpuszt.</p>${tervGomb('Gyártmányterv PDF, teljes előszoba', true)}<table>${nevek.map(([, n, m]) => td(n, `${m.w} × ${m.d} mm`)).join('')}</table>`; return; }
  const U = j === 'Ü', L = D.al.filter(p => kocsik[p.k].userData.k.modul === j), mz = modMozgo(j), gy = mz.filter(q => U ? q.fajta === 'fiok' : q.fajta === 'ajto'), ny = gy.some(q => nyitott(q.id)), lf = mz.find(q => q.fajta === 'lift'), g = (r, s) => `<button data-resz="${r}" aria-pressed="${all.egyedul && all.resz === r}">${s}</button>`;
  $('#adatlap').innerHTML = `<h3>${n}</h3><p>${m.h ? `${m.w} × ${m.d} × ${m.h}` : `${m.w} × ${m.d} × 2740`} mm, szélesség × mélység × magasság</p>
    <div class="gombok"><button data-nyit="${ny ? 0 : 1}">${U ? ny ? 'Fiókok betolása' : 'Fiókok kihúzása' : ny ? 'Ajtók csukása' : 'Ajtók nyitása'}</button>${lf ? `<button data-lift="${nyitott(lf.id) ? 0 : 1}">${nyitott(lf.id) ? 'Ruhalift fel' : 'Ruhalift le'}</button>` : ''}</div>
    <h2>Külön megjelenítés</h2><div class="gombok">${m.h ? g('mind', 'Csak ez') : g('mind', 'Egész') + g('also', 'Alsó korpusz') + g('felso', 'Felső korpusz')}${all.egyedul ? '<button data-resz="">Vissza a szobába</button>' : ''}</div>
    <h2>Gyártási nézet</h2><div class="gombok">${M.elemek(D, j).map((q, i) => `<button data-elem="${i}">${q.nev}${q.db > 1 ? `, ${q.db} db` : ''}</button>`).join('')}</div>${tervGomb('Gyártmányterv PDF, teljes szekrény')}
    <h2>Kész frontok</h2><table>${M.frontlista(L).map(f => td(`${f.tipus}, ${f.db} db`, `${f.w} × ${f.h} mm`)).join('')}</table>
    <h2>Alkatrészek</h2><table>${M.jegyzek(L).filter(p => !/Ajtólap|Fiókfront/.test(p.tipus)).reduce((T, p) => { const q = T.find(x => x.nev === p.nev && x.h === p.h && x.s === p.s && x.v === p.v); q ? q.db += p.db : T.push({ ...p }); return T; }, []).map(p => td(`${p.nev}, ${p.db} db`, `${p.h} × ${p.s} × ${p.v}`)).join('')}</table>`;
}
$('#adatlap').onclick = e => {
  const d = e.target.dataset;
  if (d.terv === 'front') return terv([], 'Frontok', false, 'adatlap');
  if (d.terv) return tervKattint();
  if (d.elem) return elemNezet(+d.elem);
  if (d.nyit) modMozgo(all.val).forEach(q => { if (q.fajta === (all.val === 'Ü' ? 'fiok' : 'ajto')) cel(q.id, +d.nyit); }); else if (d.lift) cel('1A-felső/lift', +d.lift);
  else if (d.resz) egyedul(all.val, d.resz); else if (d.resz === '') nezet('persp'); else return; mindGomb(); adatlap();
};
const MIND = { ajto: q => q.fajta === 'ajto', fiok: q => q.fajta === 'fiok' && !q.ajto, lift: q => q.fajta === 'lift' };
function mindGomb() { $$('[data-mind]').forEach(d => { const L = D.mozgo.filter(MIND[d.dataset.mind]), n = L.filter(q => nyitott(q.id)).length; d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v ? n === L.length : !n)); }); }
$$('[data-mind]').forEach(d => { d.onclick = e => { if (!e.target.dataset.v) return; D.mozgo.filter(MIND[d.dataset.mind]).forEach(q => cel(q.id, +e.target.dataset.v)); mindGomb(); adatlap(); }; });
$$('[data-k]').forEach(b => { b.onchange = () => { all[b.dataset.k] = b.checked; allapot(); }; });
$$('[data-be]').forEach(b => { b.onchange = () => { be[b.dataset.be] = b.checked; epites(); allapot(); adatlap(); }; });
$('#k-fogo').innerHTML = Object.entries(M.FOGOK).map(([n, f]) => `<option value="${n}">${f.n}</option>`).join(''); $('#k-fogo').onchange = e => { be.fogo = e.target.value; epites(); allapot(); adatlap(); };
$('#nyitott').onclick = e => { if (e.target.dataset.v) { be.nyitott = e.target.dataset.v; epites(); allapot(); adatlap(); } };
$('#k-feny').oninput = e => { all.feny = +e.target.value; allapot(); };
$('#k-robb').oninput = e => { const s = +e.target.value; if (s && !['kivul', 'elol', 'oldal'].includes(all.nezet) || all.egyedul) nezet('kivul', { cel: [V(-3.9, 3.7, 7.6), V(1.75, 1.45, 2.7), 50] }); all.robb = s; robbant(); allapot(); };

const SORSZIN = [['front', 'Frontok', G.front], ['korpusz', 'Korpuszok', G.korpusz], ['polc', 'Nyitott sarokpolc és oldala', G.polc], ['alj', 'Felső szekrény alja', G.alj], ['fa', 'Lamella, ülőke teteje, fiókok', G.fa], ['fogo', 'Fogantyúk', G.huzo]], szinek = { front: 'antracit', korpusz: 'fehér', polc: 'natúr tölgy', alj: 'natúr tölgy', fa: 'natúr tölgy', fogo: 'fekete' };
const gombSor = (k, n, L) => Object.entries(L).map(([s, c]) => `<button data-c="${k}" data-s="${s}" style="background:${c}" aria-label="${n}: ${s}" title="${s}" aria-pressed="${szinek[k] === s}"></button>`).join('');
const frontNev = () => { const q = nfSzin(szinek.front); return `${SZIN.front[szinek.front] || q ? szinek.front : 'egyedi szín'}${q ? ` (Nett Front, ${q.fajta.toLowerCase()})` : ''}`; };
function nettfront() {
  const cs = {}; for (const k in NF_MINTA) (cs[NF_MINTA[k].cs] ||= []).push(k); const gond = nfGond(minta, M.frontlista(D.al));
  $('#nettfront').innerHTML = `<label class="nfm">Marásminta<select id="nf-minta">${Object.entries(cs).map(([c, L]) => `<optgroup label="${c}">${L.map(k => `<option value="${k}"${k === minta ? ' selected' : ''}>${k} · ${NF_MINTA[k].n}</option>`).join('')}</optgroup>`).join('')}</select></label>${gond.map(g => `<p class="kis nfg">${g}</p>`).join('')}
    <div class="szinsor"><b>Kiválasztva: ${frontNev()}</b>${Object.entries(NF_SZIN).map(([f, L]) => `<span class="kis">${f}</span><div>${gombSor('front', 'Nett Front', L)}</div>`).join('')}</div>`;
}
$('#nettfront').onchange = e => { if (e.target.id !== 'nf-minta') return; minta = e.target.value; epites(); allapot(); adatlap(); nettfront(); $('#nf-minta').focus(); };
$('#nettfront').onclick = e => { const s = e.target.dataset.s; if (!s) return; szinek.front = s; szinez(); $(`#nettfront [data-s="${s}"]`).focus(); };
function szinez() {
  const nf = nfSzin(szinek.front), fm = nf?.fa ? faKep : null; for (const a of [G.front, G.mart]) { a.color.set(nf?.c || SZIN.front[szinek.front] || szinek.front); a.metalness = nf?.fem ? .45 : 0; a.roughness = nf?.fem ? .42 : .62; if (a.map !== fm) { a.map = fm; a.needsUpdate = true; } }
  for (const [k, , a] of SORSZIN.slice(1)) { const c = SZIN[k][szinek[k]] || szinek[k]; a.color.set(c); if (k === 'korpusz') { const m = szinek[k] === 'tölgy' ? faKep : null; if (a.map !== m) { a.map = m; a.needsUpdate = true; } } }
  $('#szinek').innerHTML = SORSZIN.map(([k, n]) => `<div class="szinsor"><b>${n}: ${k === 'front' ? frontNev() : SZIN[k][szinek[k]] ? szinek[k] : 'egyedi'}</b><div>${gombSor(k, n, SZIN[k])}<label>Egyedi <input type="color" data-c="${k}" value="${(k === 'front' && nfSzin(szinek[k])?.c) || SZIN[k][szinek[k]] || szinek[k]}"></label></div></div>`).join(''); if (D) { nettfront(); lista(); mentesKi(); } frissit();
}
$('#szinek').onclick = e => { const d = e.target.dataset; if (d.s) { szinek[d.c] = d.s; szinez(); $(`#szinek [data-c="${d.c}"][data-s="${d.s}"]`).focus(); } };
$('#szinek').onchange = e => { if (e.target.type === 'color') { szinek[e.target.dataset.c] = e.target.value; szinez(); } };

function lista() {
  const t = (f, S) => `<table class="lista"><thead><tr>${f.map(x => `<th>${x}</th>`).join('')}</tr></thead>${S.map(s => `<tr>${s.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`, F = M.frontlista(D.al), L = M.laplista(D.al);
  $('#l-front').innerHTML = t(['Front', 'Osztás', 'db', 'Kész méret'], F.map(f => [f.tipus, `${f.ow} × ${f.oh}`, f.db, `${f.w} × ${f.h}`])) + `<p class="kis">Szélesség × magasság, ${NF_MINTA[minta].va} mm vastag. Marásminta: ${minta}, ${NF_MINTA[minta].n.toLowerCase()}. Szín: ${frontNev()}.</p>`;
  $('#l-lap').innerHTML = [...new Set(L.map(l => l.anyag))].map(a => { const Q = L.filter(l => l.anyag === a); return `<p class="kis">${a}: ${M.terulet(Q).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} m²</p>` + t(['Méret', 'db', 'Élzárás'], Q.map(l => [`${l.h} × ${l.s}`, l.db, l.el])); }).join('') + `<p class="kis">Élzáró összesen, frontok nélkül: ${M.elMeter(D.al.filter(p => !p.osztas)).toLocaleString('hu-HU', { maximumFractionDigits: 0 })} m, ráhagyás nélkül.</p>` + '<p class="kis">A 36 mm-es fedőlapok két 18 mm-es rétegként szerepelnek. A 2000 mm-es lapot egy darabból kell szabni. A lamellás falpanel nincs a listában.</p>';
}
const csv = S => new Blob(['\ufeff' + S.map(s => s.map(x => `"${String(x).replace(/"/g, '""').replace(/(\d)\.(\d)/g, '$1,$2')}"`).join(';')).join('\r\n')], { type: 'text/csv' });
$('#p3 .gombok').onclick = e => {
  if (e.target.dataset.terv) return terv([], 'Frontok', false, 'lista'); const n = e.target.dataset.csv; if (!n) return; const hol = l => [...l.hol].join(', ');
  const [nev, S] = { front: () => ['Előszoba frontlista', [['Típus', 'Osztás szélesség', 'Osztás magasság', 'Kész szélesség', 'Kész magasság', 'Vastagság', 'db', 'Marásminta', 'Szín', 'Korpusz'], ...M.frontlista(D.al).map(f => [f.tipus, f.ow, f.oh, f.w, f.h, NF_MINTA[minta].va, f.db, minta, frontNev(), hol(f)])]],
    lap: () => ['Előszoba bútorlaplista', [['Hossz', 'Szélesség', 'Vastagság', 'Anyag', 'db', 'Élzárás', 'Korpusz'], ...M.laplista(D.al).map(l => [l.h, l.s, l.v, l.anyag, l.db, l.el, hol(l)])]],
    alk: () => ['Előszoba alkatrészjegyzék', [['Korpusz', 'Típus', 'Alkatrész', 'Hossz', 'Szélesség', 'Vastagság', 'Anyag', 'db', 'Élzárás'], ...M.jegyzek(D.al).map(p => [p.k, p.tipus, p.nev, p.h, p.s, p.v, p.anyag, p.db, p.el])]] }[n]();
  $('#kesz').replaceChildren(...letoltok(new File([csv(S)], nev + '.csv', { type: 'text/csv' })));
};
// szabásjegyzék: a modell kész méreteiből az élzáró levonva; a 36 mm-es lap két rétegként
let elz = 1; try { const v = +localStorage.getItem('eloszoba-elzaro'); if ([.4, 1, 2].includes(v)) elz = v; } catch { /* marad az 1 mm */ }
$('#k-elz').value = String(elz); $('#k-elz').onchange = e => { elz = +e.target.value; $('#szab-kesz').replaceChildren(); try { localStorage.setItem('eloszoba-elzaro', elz); } catch { /* privát ablakban csak a bezárásig marad */ } };
let szm = 'szabas'; try { if (localStorage.getItem('szabas-meret') === 'brutto') szm = 'brutto'; } catch { /* marad a szabásméret */ }
$('#k-szm').value = szm; $('#k-szm').onchange = e => { szm = e.target.value; $('#szab-kesz').replaceChildren(); try { localStorage.setItem('szabas-meret', szm); } catch { /* privát ablakban csak a bezárásig marad */ } };
function szabLista() {
  const m = new Map(); for (const p of D.al) {
    if (p.osztas || ['lab', 'fogo', 'fem', 'rud'].includes(p.anyag)) continue;
    const d = p.a.map((v, i) => p.b[i] - v), T = d.indexOf(Math.min(...d)), [A1, C] = [0, 1, 2].filter(i => i !== T).sort((a, b) => d[b] - d[a]), elH = (p.el || []).filter(q => q[0] === C).length, elS = (p.el || []).filter(q => q[0] === A1).length, hat = p.anyag === 'hat', r = p.reteg || 1;
    const l = { nev: p.nev, anyag: hat ? `MDF hátlap, ${szinNev(p)}` : `Bútorlap, ${szinNev(p)}`, v: hat ? A.hatlap : A.lap, h: d[A1] - elS * elz, s: d[C] - elH * elz, elH, elS, fas: !hat && G[p.anyag].map === faKep, megj: r > 1 ? 'két réteg összeragasztva, 36 mm: az élzáró ragasztás után kerül rá' : '' }, k = JSON.stringify(l), q = m.get(k), hol = kocsik[p.k].userData.k.nev;
    if (q) { q.db += r; q.H.add(hol); } else m.set(k, { ...l, db: r, H: new Set([hol]) });
  }
  return [...m.values()].sort((a, b) => a.anyag.localeCompare(b.anyag, 'hu') || b.h - a.h || b.s - a.s).map((l, i) => ({ ...l, jel: `E-${String(i + 1).padStart(2, '0')}`, hol: [...l.H].join(', ') }));
}
$('#szabas').onclick = e => { const n = e.target.dataset.sz; if (!n) return; const b = n === 'csv' ? szabasCsv(szabLista(), elz, szm === 'brutto') : szabasXlsx(szabLista(), elz, 'Előszoba, szabásjegyzék a frontok nélkül', szm === 'brutto'); $('#szab-kesz').replaceChildren(...letoltok(new File([b], `Előszoba szabásjegyzék.${n}`, { type: b.type }))); };
$('#egyeztetes').innerHTML = [['Eldöntendő', DONTES], ['Helyszínen ellenőrizendő', MERES], ['Vasalat és rögzítés', VASALAT]].map(([c, L]) => `<h2>${c}</h2><ol>${L.map(([b, s]) => `<li><b>${b}</b>${s}</li>`).join('')}</ol>`).join('');
const ful = b => { $$('#fulek button').forEach(q => { const v = q === b; q.setAttribute('aria-selected', v); q.tabIndex = v ? 0 : -1; $('#' + q.getAttribute('aria-controls')).hidden = !v; }); };
$('#fulek').onclick = e => e.target.role === 'tab' && ful(e.target); $('#fulek').onkeydown = e => { const L = $$('#fulek button'), i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + 4) % 4]; b.focus(); ful(b); } };
$('#nezetek').onclick = e => { if (e.target.dataset.nezet) { nezet(e.target.dataset.nezet); adatlap(); } }; $('#alnezet').onclick = e => { if (e.target.dataset.sor) { all.sor = e.target.dataset.sor; nezet(all.nezet); } };

/* ---------- gyártmányterv PDF ---------- */
// kézzel beírt típusok a gyártmánytervhez; azonnal megjegyzi ezen az eszközön
const TIPUSOK = { fogantyu: 'Fogantyú', pant: 'Kivetőpánt', sin: 'Fióksín', polctarto: 'Polctartó', lab: 'Állítható láb', lift: 'Ruhalift', rud: 'Ruhafogasrúd', elzaro: 'Élzáró', megj: 'Megjegyzés' }, TIPKULCS = 'eloszoba-vasalat', tipus = {}; let tipNyitva = false;
try { const o = JSON.parse(localStorage.getItem(TIPKULCS) || '{}'); for (const k in TIPUSOK) if (typeof o[k] === 'string') tipus[k] = o[k].slice(0, 120); } catch { /* üresen indul */ }
const htmlJel = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tipusLap = () => `<details id="tipusok"${tipNyitva ? ' open' : ''}><summary>Vasalatok típusa, kézzel átírható</summary><p class="kis">Amit ide írsz, az kerül a gyártmánytervbe. Ezen az eszközön megmarad.</p>${Object.entries(TIPUSOK).map(([k, n]) => `<label>${n}<input type="text" data-tipus="${k}" maxlength="120" value="${htmlJel(tipus[k] || '')}" placeholder="${k === 'fogantyu' ? `${M.FOGOK[be.fogo].n}, ${szinNev({ anyag: 'fogo' })}` : k === 'megj' ? '' : 'nincs megadva'}"></label>`).join('')}</details>`;
$('#adatlap').addEventListener('input', e => { const k = e.target.dataset.tipus; if (!k) return; const s = e.target.value.trim(); if (s) tipus[k] = s; else delete tipus[k]; try { localStorage.setItem(TIPKULCS, JSON.stringify(tipus)); } catch { /* privát ablakban csak a bezárásig marad */ } });
$('#adatlap').addEventListener('toggle', e => { if (e.target.id === 'tipusok') tipNyitva = e.target.open; }, true);
let pdfKeszul = false;
const letoltok = f => { const gomb = (s, fn) => { const b = document.createElement('button'); b.textContent = s; b.onclick = fn; return b; }, p = document.createElement('p'), d = document.createElement('div'); d.className = 'gombok'; p.textContent = 'Kész: ' + f.name;
  d.append(gomb('Letöltés', () => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); })); if (navigator.canShare?.({ files: [f] })) d.append(gomb('Mentés vagy küldés', () => navigator.share({ files: [f] }).catch(() => {}))); return [p, d]; };
const szinNev = p => { const q = p.anyag === 'hat' ? 'korpusz' : p.anyag; return q === 'front' ? frontNev() : SZIN[q]?.[szinek[q]] ? szinek[q] : `egyedi szín, ${szinek[q]}`; };
function elemKep(e, w, h) {                                         // egy elem szétszedett képe fehér alapon, az élek színével
  const volt = [elem, all.szet, all.elszin, all.egyedul, all.feny, all.led, all.val], hatter = szin.background, a = allas[e.id], ta = a && { ...a };
  elem = e; Object.assign(all, { szet: 60, elszin: true, egyedul: true, feny: 60, led: false, val: '' }); if (a) { a.t = a.cel = 0; allit(e.id); } robbant(); allapot(); szin.background = new THREE.Color('#ffffff');
  const B2 = elemDoboz().map(([a, b]) => [a * mm, b * mm]), c = V(...B2.map(([a, b]) => (a + b) / 2)), u = /^[ÜP]/.test(e.k), R = Math.hypot(...B2.map(([a, b]) => b - a)) * (e.fajta === 'fiok' ? 2.05 : 1.8), k = new THREE.PerspectiveCamera(40, w / h, .03, 60); k.position.copy(c).add(V(...(u ? [-.5, .7, .85] : [-.85, e.fajta === 'fiok' ? .7 : .4, .6])).normalize().multiplyScalar(R)); k.lookAt(c); k.updateMatrixWorld();
  rajz.setPixelRatio(1); rajz.setSize(w, h, false); rajz.shadowMap.needsUpdate = true; meretG.visible = false; rajz.render(szin, k); const kep = document.createElement('canvas'); kep.width = w; kep.height = h; kep.getContext('2d').drawImage(vaszon, 0, 0); meretG.visible = true;
  // betűjelhez: a lap képen valóban látszó pontjai, a közepétől kifelé
  const L = lapok.filter(l => e.al.includes(l.userData.p)), ray = new THREE.Raycaster(), R9 = [.5, .35, .65, .2, .8, .08, .92]; butor.updateMatrixWorld(true);
  const E = new Map(L.map(l => { const p = l.userData.p, d = eltol(p), m = p.a.map((v, i) => p.b[i] - v), T = m.indexOf(Math.min(...m)), [A, C] = [0, 1, 2].filter(i => i !== T), ki = [], pont = []; for (const a of R9) for (const b of R9) pont.push([a, b, Math.abs(a - .5) + Math.abs(b - .5)]); pont.sort((a, b) => a[2] - b[2]); for (const a of R9) pont.push([a, .003, 1], [a, .997, 1], [.003, a, 1], [.997, a, 1]);
    for (const [a, b] of pont) { const q = [0, 0, 0]; q[T] = (p.a[T] + p.b[T]) / 2 + d[T]; q[A] = p.a[A] + m[A] * a + d[A]; q[C] = p.a[C] + m[C] * b + d[C]; const v = v3(q).project(k); ray.setFromCamera(new THREE.Vector2(v.x, v.y), k); if (ray.intersectObjects(L, false)[0]?.object === l) ki.push([(v.x + 1) / 2, (1 - v.y) / 2]); } return [p, ki]; }));
  szin.background = hatter; [elem, all.szet, all.elszin, all.egyedul, all.feny, all.led, all.val] = volt; if (a) { Object.assign(a, ta); allit(e.id); } robbant(); return { kep, pont: p => E.get(p) || [] };
}
function szekrenyKep(jel, resz, w, h) {                             // [csukva, nyitva] kép egy szekrényről (jel nélkül az egészről), azonos nézetből
  const volt = { ...all }, ve = elem, hatter = szin.background, regi = D.mozgo.map(m => [m.id, { ...allas[m.id] }]), ki = [];
  elem = null; Object.assign(all, { val: jel, resz: resz || 'mind', egyedul: !!jel, robb: jel ? 0 : 1e-6, front: true, feny: 60, led: false }); robbant(); szin.background = new THREE.Color('#ffffff'); meretG.visible = false; rajz.setPixelRatio(1); rajz.setSize(w, h, false);
  const L = D.mozgo.filter(m => latszik(kocsik[m.k].userData.k)), all1 = t => { for (const m of D.mozgo) { Object.assign(allas[m.id], { t: 0, cel: 0 }); allit(m.id); } for (const m of L) if (m.fajta === 'ajto' || m.k[0] === 'Ü') { allas[m.id].t = allas[m.id].cel = t; allit(m.id); } allapot(); butor.updateMatrixWorld(true); };
  all1(1); const d = new THREE.Box3(); for (const l of lapok) if (latszik(kocsik[l.userData.p.k].userData.k)) d.expandByObject(l);
  const c = d.getCenter(V()), P = [0, 1, 2, 3, 4, 5, 6, 7].map(i => V(i & 1 ? d.max.x : d.min.x, i & 2 ? d.max.y : d.min.y, i & 4 ? d.max.z : d.min.z)), aj = L.filter(m => m.fajta === 'ajto'), u = jel === 'Ü' || jel === 'P', old = aj.length && !u && jel && aj.every(m => m.jel === aj[0].jel) ? Math.sign(c.z - aj[0].forgas[2] * mm) || 1 : 1;
  const ir = (!jel ? V(-.8, .32, .7) : jel === 'Ü' ? V(-.45, .75, 1) : u ? V(-.35, .05, 1) : V(-1, .22, .42 * old)).normalize(), k = new THREE.PerspectiveCamera(30, w / h, .03, 80); let a = .3, z = 40;
  for (let i = 0; i < 24; i++) { const q = (a + z) / 2; k.position.copy(c).addScaledVector(ir, q); k.lookAt(c); k.updateMatrixWorld(); if (P.every(p => { const v = p.clone().project(k); return v.z < 1 && Math.abs(v.x) < .97 && Math.abs(v.y) < .97; })) z = q; else a = q; }
  k.position.copy(c).addScaledVector(ir, z); k.lookAt(c); k.updateMatrixWorld();
  for (const t of [0, 1]) { all1(t); rajz.shadowMap.needsUpdate = true; rajz.render(szin, k); const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').drawImage(vaszon, 0, 0); ki.push(q); }
  for (const [id, o] of regi) { Object.assign(allas[id], o); allit(id); } Object.assign(all, volt); elem = ve; szin.background = hatter; meretG.visible = true; robbant(); allapot(); return ki;
}
async function terv(E, cim, osszesit, csakFront) {
  if (pdfKeszul) return; pdfKeszul = true; const b = $('#betolt'); b.hidden = false; b.textContent = 'A gyártmányterv készül…'; let ki;
  try { await new Promise(r => setTimeout(r, 40)); const va = NF_MINTA[minta].va, kod = p => p.anyag === 'front' ? nfSzin(szinek.front)?.c || SZIN.front[szinek.front] || szinek.front : SZIN[p.anyag === 'hat' ? 'korpusz' : p.anyag][szinek[p.anyag === 'hat' ? 'korpusz' : p.anyag]] || szinek[p.anyag === 'hat' ? 'korpusz' : p.anyag];
    const f = await gyartmanyterv({ D, frontVa: va, csakFront, tipus: { ...tipus }, fogoNev: `${M.FOGOK[be.fogo].n}, ${szinNev({ anyag: 'fogo' })}`, nyomos: be.fogo === 'nyomos', fogoVan: p => !!M.FOGOK[be.fogo].h && !!p.osztas, gond: nfGond(minta, M.frontlista(D.al)), szinNev, szinKod: kod, szin: p => p.osztas ? `Front, ${minta} ${NF_MINTA[minta].n.toLowerCase()}, ${szinNev(p)}` : p.anyag === 'hat' ? `MDF hátlap, ${szinNev(p)}` : `Bútorlap, ${szinNev(p)}`, kep: elemKep, szekreny: szekrenyKep, jel: all.val, halad: (i, n) => { b.textContent = `A gyártmányterv készül… ${i} / ${n}`; } }, E, cim, osszesit);
    ki = letoltok(new File([f], `Gyártmányterv - ${cim}.pdf`, { type: 'application/pdf' }));
  } catch (x) { console.error(x); const p = document.createElement('p'); p.textContent = 'A gyártmányterv nem készült el. Próbáld újra, vagy készítsd el szekrényenként.'; ki = [p]; }
  rajz.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rajz.setSize(vaszon.parentElement.clientWidth, vaszon.parentElement.clientHeight, false); pdfKeszul = false; b.hidden = true; allapot(); $(csakFront === 'lista' ? '#kesz' : '#terv-kesz')?.replaceChildren(...ki);
}
const tervGomb = (s, front) => `<div class="gombok"><button data-terv="1" class="fo">${s}</button>${front ? '<button data-terv="front">Csak a frontok, PDF</button>' : ''}</div><div id="terv-kesz" role="status"></div>${tipusLap()}`;
$('#p3 .gombok').insertAdjacentHTML('afterbegin', '<button data-terv="front">Frontok gyártmányterve, PDF</button>');
function tervKattint() {
  if (elem) return terv([{ ...elem }], all.val === 'Ü' || elem.fajta === 'korpusz' ? elem.nev : `${elem.nev} ${all.val}`, false);
  if (all.val) return terv(M.elemek(D, all.val), nevek.find(q => q[0] === all.val)[1] + (all.val.length === 2 ? ` ${all.val}` : ''), true);
  return terv(nevek.flatMap(([j]) => M.elemek(D, j)), 'Teljes előszoba', true);
}

/* ---------- beállítások megtartása ---------- */
// a gombbal elmentett színek, marásminta, világítás és láthatóság a következő megnyitáskor is ez marad; a nézet, a kijelölés és a nyitott ajtók nem
// a vendég a neki küldött linkben kapott beállítással indul; amit ő ment, külön kulcsra kerül
let kapott = null; try { kapott = JSON.parse(localStorage.getItem('vendeg'))?.b?.eloszoba ?? null; } catch { /* nincs vendégadat */ }
const MENTKULCS = kapott ? 'eloszoba-beallitas-vendeg' : 'eloszoba-beallitas', MENTK = ['front', 'fal', 'mennyezet', 'el', 'fogo', 'panel', 'led', 'dekor', 'feny'];
const beall = () => JSON.stringify({ minta, szinek, be, all: Object.fromEntries(MENTK.map(k => [k, all[k]])) });
let GYARI = beall(), mentve = GYARI, mentHiba = '';
function beallit(s) {                                               // csak az ismert és érvényes értékeket veszi át
  const o = JSON.parse(s), jo = (cel, k, v) => { if (v !== undefined && typeof v === typeof cel[k]) cel[k] = v; };
  if (Object.hasOwn(NF_MINTA, o.minta)) minta = o.minta;
  for (const k in szinek) { const c = o.szinek?.[k]; if (typeof c === 'string' && (/^#[0-9a-f]{6}$/i.test(c) || Object.hasOwn(SZIN[k], c) || k === 'front' && nfSzin(c))) szinek[k] = c; }
  for (const k in be) if (k !== 'nyitott' && k !== 'fogo') jo(be, k, o.be?.[k]); if (Object.hasOwn(M.FOGOK, o.be?.fogo ?? '')) be.fogo = o.be.fogo; if (['mind', 'eloter', 'uloke'].includes(o.be?.nyitott)) be.nyitott = o.be.nyitott;
  for (const k of MENTK) if (k !== 'feny') jo(all, k, o.all?.[k]); const f = o.all?.feny; if (Number.isFinite(f)) all.feny = Math.max(0, Math.min(100, f));
  $('#k-feny').value = all.feny;
}
function mentesKi() { const most = beall(); $('#megtart').disabled = most === mentve && !mentHiba; $('#eredeti').disabled = most === GYARI; $('#mentes-ki').textContent = mentHiba || (most !== mentve ? 'Van nem mentett módosítás.' : mentve === GYARI ? kapott ? 'Most a neked küldött beállítás látszik.' : 'Most az eredeti beállítás látszik.' : 'Megjegyezve. Ezen az eszközön így nyílik meg.'); }
$('#megtart').onclick = () => { const s = beall(); try { localStorage.setItem(MENTKULCS, s); mentve = s; mentHiba = ''; } catch { mentHiba = 'Ez a böngésző nem engedi a mentést. Privát ablakban nem működik.'; } mentesKi(); };
$('#eredeti').onclick = () => { beallit(GYARI); epites(); szinez(); allapot(); adatlap(); };
if (kapott) { try { beallit(JSON.stringify(kapott)); mentve = GYARI = beall(); } catch { beallit(GYARI); } }
try { const s = localStorage.getItem(MENTKULCS); if (s) { beallit(s); mentve = beall(); } } catch { beallit(GYARI); }

/* ---------- mutató, séta ---------- */
const sugar = new THREE.Raycaster(); let le = null;
function talalat(x, y) {
  const r = vaszon.getBoundingClientRect(); sugar.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), kam); kulso();
  return sugar.intersectObjects([butor, szoba, padlo, panelG, dekorG], true).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return !h.object.isLine; })?.object;
}
function koppint(x, y) {
  const o = talalat(x, y), u = o?.userData || {}, ki = $('#alkatresz'); ki.hidden = true;
  for (let q = o; q; q = q.parent) if (q.userData.felirat) { ki.textContent = q.userData.felirat; ki.hidden = false; return; }
  if (u.bejarat) { bejarat.cel = 1 - bejarat.cel; frissit(); return; }
  if (u.lift) { cel(u.lift, nyitott(u.lift) ? 0 : 1); mindGomb(); adatlap(); return; }
  if (!u.p) { if (all.val && !all.egyedul) { all.val = ''; allapot(); adatlap(); } return; }
  const p = u.p, k = kocsik[p.k].userData.k, m = M.meret(p); if (!all.egyedul) all.val = k.modul;
  ki.textContent = `${p.nev}, ${p.osztas ? `${m[1] === p.osztas[0] - 4 ? `${m[1]} × ${m[0]}` : `${m[0]} × ${m[1]}`}` : `${m[0]} × ${m[1]}`} × ${m[2]} mm · ${k.nev}`; ki.hidden = false;
  if (p.mozgo && !elem) cel(p.mozgo, nyitott(p.mozgo) ? 0 : 1); allapot(); adatlap();
}
vaszon.addEventListener('pointerdown', e => { if (le) { le.u = 99; return; } tw = null; le = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0 }; if (all.nezet === 'seta') vaszon.setPointerCapture(e.pointerId); });
vaszon.addEventListener('pointermove', e => { if (!le || e.pointerId !== le.id) return; const dx = e.clientX - le.x, dy = e.clientY - le.y; le.u += Math.abs(dx) + Math.abs(dy); le.x = e.clientX; le.y = e.clientY; if (all.nezet === 'seta') { jar.yaw += dx * .004; jar.pitch = Math.max(-1.2, Math.min(1.2, jar.pitch + dy * .004)); frissit(); } });
vaszon.addEventListener('pointerup', e => { if (le?.id === e.pointerId) { if (le.u < 7) koppint(e.clientX, e.clientY); le = null; } }); vaszon.addEventListener('pointercancel', () => { le = null; });
const BILL = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', KeyD: 'd', KeyQ: 'q', ArrowLeft: 'q', KeyE: 'e', ArrowRight: 'e' };
addEventListener('keydown', e => { const k = BILL[e.code]; if (all.nezet !== 'seta' || !k || e.target.closest?.('aside,header') || e.ctrlKey || e.metaKey) return; jar.gomb.add(k); e.preventDefault(); frissit(); });
addEventListener('keyup', e => jar.gomb.delete(BILL[e.code])); addEventListener('blur', () => jar.gomb.clear());
$$('#iranyok button').forEach(b => { const k = b.dataset.ir; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); jar.gomb.add(k); }; b.onpointerup = b.onpointercancel = () => jar.gomb.delete(k); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') jar.gomb.add(k); }; b.onkeyup = b.onblur = () => jar.gomb.delete(k); });
const r = .17, JARHATO = [[r, 1140 * mm - r, r, KZ * mm - r], [r, 1.43 - r, 2.23 + r, 5.06 - r], [r, 4.31 - r, 3.43 + r, 5.06 - r], [3.83 + r, 4.31 - r, 3.24 + r, 5.06 - r]], szabad = (x, z) => JARHATO.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
function seta(dt) {
  const g = jar.gomb, e = (g.has('w') ? 1 : 0) - (g.has('s') ? 1 : 0), o = (g.has('d') ? 1 : 0) - (g.has('a') ? 1 : 0), f = (g.has('q') ? 1 : 0) - (g.has('e') ? 1 : 0); jar.yaw += f * dt * 1.5;
  const s = Math.sin(jar.yaw), c = Math.cos(jar.yaw), P = kp.position, x = P.x + (-s * e + c * o) * dt * 1.4, z = P.z + (-c * e - s * o) * dt * 1.4; if (szabad(x, z)) { P.x = x; P.z = z; } else if (szabad(x, P.z)) P.x = x; else if (szabad(P.x, z)) P.z = z;
  kp.rotation.set(jar.pitch, jar.yaw, 0, 'YXZ'); if (e || o || f) frissit();
}

/* ---------- ciklus ---------- */
new ResizeObserver(() => { const w = vaszon.parentElement.clientWidth, h = vaszon.parentElement.clientHeight; if (!w || !h) return; rajz.setSize(w, h, false); kp.aspect = w / h; kp.updateProjectionMatrix(); ortoKeret(); frissit(); }).observe(vaszon.parentElement);
let elozo = performance.now(); const seged = new THREE.Vector3();
function kor(most) {
  if (pdfKeszul) { requestAnimationFrame(kor); return; }
  const dt = Math.min(.05, (most - elozo) / 1000); elozo = most;
  if (tw) { const k = Math.min(1, (most - tw.k) / 700), s = k * k * (3 - 2 * k); kp.position.lerpVectors(tw.p0, tw.p, s); vez.target.lerpVectors(tw.t0, tw.t, s); if (k === 1) tw = null; frissit(); }
  if (all.nezet === 'seta') seta(dt); else vez.update(); mozog(dt);
  if (kell) {
    kell = false; kulso(); rajz.render(szin, kam); const w = vaszon.clientWidth, h = vaszon.clientHeight, volt = [];
    for (const [p, s] of cimkek) { seged.copy(p).project(kam); const x = (seged.x + 1) / 2 * w, y = (1 - seged.y) / 2 * h, b = s.offsetWidth || 30, jo = seged.z < 1 && !volt.some(q => Math.abs(q[0] - x) < (q[2] + b) / 2 && Math.abs(q[1] - y) < 17); s.style.visibility = jo ? '' : 'hidden'; if (jo) { volt.push([x, y, b]); s.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } }
  }
  requestAnimationFrame(kor);
}
epites(); szinez(); adatlap(); kp.aspect = vaszon.clientWidth / vaszon.clientHeight || 1; nezet('persp'); $('#betolt').hidden = true; requestAnimationFrame(kor);
window.__e = { all, allas, get D() { return D; }, kp, ko, vez, koppint, nezet, rajz, bejarat };
