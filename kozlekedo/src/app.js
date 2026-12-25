// Közlekedő szekrény: 3D megjelenítés és kezelés. 1 egység = 1 m.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { faKep, vel } from '../../eloszoba/src/anyagok.js';
import { SZIN as ALAPSZIN } from '../../butortervezo/src/terv.js';
import { szabasCsv, szabasXlsx } from '../../kozos/szabas.js';
import { ALAP, MEZO, SZOBA, EGYSEG, FOGOK, epit, lapok, vasalat } from './model.js';
import { alaprajz, elol, metszet, felul } from './rajz.js';
import { PONTOK } from './egyeztetes.js';
import { terPdf, elek } from './gyartas.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], mm = .001, E = v => v * mm, html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SZIN = { borovi: ['Natúr tölgy', '#a37a56', 1], vilagos: ['Világos tölgy', ALAPSZIN.tolgy[1], 1], sotettolgy: ALAPSZIN.sotettolgy, feher: ALAPSZIN.feher, tortfeher: ALAPSZIN.tortfeher, homok: ALAPSZIN.homok, antracit: ALAPSZIN.antracit };
const RESZ = { front: 'Ajtók', keret: 'Keret, polcok, fedőlap', lamella: 'Lamellák', belso: 'Szekrények belseje' };
/* ---------- beállítások ---------- */
let kapott = null; try { kapott = JSON.parse(localStorage.getItem('vendeg'))?.b?.kozlekedo ?? null; } catch { /* nincs vendégadat */ }
const KULCS = kapott ? 'kozlekedo-beallitas-vendeg' : 'kozlekedo-beallitas', all = { m: {}, szin: { front: 'borovi', keret: 'borovi', lamella: 'borovi', belso: 'feher' }, fogo: 'nincs', el: 1, led: true, lampa: true, front: true, gepeszet: true, fal: true, disz: true, szm: 'szabas' };
try {
  const b = JSON.parse(localStorage.getItem(KULCS)) || kapott || {}; for (const [k, , a, f] of MEZO) if (Number.isFinite(b.m?.[k]) && b.m[k] >= a && b.m[k] <= f) all.m[k] = b.m[k];
  for (const k in all.szin) if (Object.hasOwn(SZIN, b.szin?.[k] ?? '')) all.szin[k] = b.szin[k]; if (Object.hasOwn(FOGOK, b.fogo ?? '')) all.fogo = b.fogo; if ([.4, 1, 2].includes(b.el)) all.el = b.el; if (b.szm === 'brutto') all.szm = 'brutto';
  for (const k of ['led', 'lampa', 'front', 'gepeszet', 'fal', 'disz']) if (typeof b[k] === 'boolean') all[k] = b[k];
} catch { /* hibás mentésnél az alapérték marad */ }
const ment = () => { try { localStorage.setItem(KULCS, JSON.stringify(all)); } catch { /* privát ablakban nincs mentés */ } };
const szin = k => { const [nev, kod, fa] = SZIN[all.szin[k === 'hat' ? 'belso' : k]]; return { nev, kod, fa: !!fa }; };
let terv = epit(all.m, all.fogo);

/* ---------- színpad ---------- */
const vaszon = $('#vaszon'), rajz = new THREE.WebGLRenderer({ canvas: vaszon, antialias: true, preserveDrawingBuffer: false }); rajz.setPixelRatio(Math.min(devicePixelRatio, 2)); rajz.shadowMap.enabled = true; rajz.shadowMap.type = THREE.PCFSoftShadowMap; rajz.toneMapping = THREE.ACESFilmicToneMapping; rajz.toneMappingExposure = 1;
const szinter = new THREE.Scene(), pm = new THREE.PMREMGenerator(rajz); szinter.environment = pm.fromScene(new RoomEnvironment(), .04).texture; szinter.environmentIntensity = .55; szinter.background = new THREE.Color('#ddd8d0'); pm.dispose();
const kam = new THREE.PerspectiveCamera(40, 1, .05, 40), vez = new OrbitControls(kam, vaszon); vez.enableDamping = true; vez.dampingFactor = .12; vez.maxPolarAngle = Math.PI * .55; vez.minDistance = .4; vez.maxDistance = 9;
const lassu = matchMedia('(prefers-reduced-motion:reduce)').matches;
szinter.add(new THREE.HemisphereLight('#ffffff', '#cdc4b8', .75)); const nap = new THREE.DirectionalLight('#fff8f0', 1.25); nap.position.set(-1.2, 2.9, 4.6); nap.target.position.set(.5, 1, .6); nap.castShadow = true; nap.shadow.mapSize.set(2048, 2048); Object.assign(nap.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .1, far: 9 }); nap.shadow.bias = -.0004; nap.shadow.normalBias = .02; szinter.add(nap, nap.target);
const lampaFeny = new THREE.PointLight('#ffe9cf', 2.6, 5, 2), belsoFeny = new THREE.PointLight('#ffffff', .5, 2, 2); szinter.add(lampaFeny, belsoFeny); const ledek = Array.from({ length: 7 }, () => { const l = new THREE.PointLight('#ffc986', 0, .75, 1.6); szinter.add(l); return l; });
const G = { fal: new THREE.Group(), men: new THREE.Group(), gep: new THREE.Group(), but: new THREE.Group(), disz: new THREE.Group() }; for (const k in G) szinter.add(G[k]);
const any = (o) => new THREE.MeshStandardMaterial(o), ANY = { front: any({ roughness: .58 }), keret: any({ roughness: .58 }), lamella: any({ roughness: .6 }), belso: any({ roughness: .55 }), hat: any({ roughness: .7 }), mely: any({ roughness: .8, map: faKep }), fem: any({ color: '#a9abad', metalness: .75, roughness: .35 }), led: any({ color: '#fff3df', emissive: '#ffd59b', emissiveIntensity: 2.2 }) };
const FALA = any({ color: '#f1f1ef', roughness: .95 }), MENNY = any({ color: '#f7f7f5', roughness: .95 }), TOLGY = any({ map: faKep, color: SZIN.borovi[1], roughness: .55 }), CSEMPE = any({ color: '#dfe4e5', roughness: .5 }), SZEG = any({ color: '#f7f7f5', roughness: .6 }), KIL = any({ color: '#8f9193', metalness: .8, roughness: .35 });
const padloKep = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), n = 5, w = 1024 / n; for (let i = 0; i < n; i++) for (let y = -vel() * 700; y < 1024;) { const l = 620 + vel() * 260, q = vel(); g.fillStyle = `hsl(${24 + q * 5} ${20 + q * 5}% ${31 + q * 5}%)`; g.fillRect(i * w, y, w, l); for (let k = 0; k < 60; k++) { g.fillStyle = `hsla(24 30% ${15 + vel() * 45}% / ${.06 + vel() * .14})`; g.fillRect((i + vel()) * w, y, .8 + vel() * 2, l * (.3 + vel() * .7)); } g.fillStyle = 'rgba(25,14,8,.6)'; g.fillRect(i * w, y, w, 1.8); g.fillRect(i * w, y, 1.6, l); y += l; } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
const geo = (a, b, r = 1) => { const d = a.map((v, i) => E(b[i] - v)), g = new THREE.BoxGeometry(...d), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, u0 = vel(), v0 = vel(); for (let i = 0; i < P.count; i++) { const n = [N.getX(i), N.getY(i), N.getZ(i)].findIndex(v => Math.abs(v) > .5), x = [P.getX(i), P.getY(i), P.getZ(i)], T = [0, 1, 2].filter(q => q !== n), h = T.includes(r) ? r : T[1], s = T.find(q => q !== h); U.setXY(i, u0 + x[s] / .6, v0 + x[h] / 1.2); } return g; };
const test = (cs, a, b, m, r) => { const q = new THREE.Mesh(geo(a, b, r), m); q.position.set(...a.map((v, i) => E((v + b[i]) / 2))); q.castShadow = q.receiveShadow = true; cs.add(q); return q; };
const urit = g => { g.traverse(o => o.geometry?.dispose()); g.clear(); };
let kell = true; const frissit = () => { kell = true; };

/* ---------- helyiség ---------- */
const allas = new Map();                                                     // id -> { cs, t, cel, m }
function szoba() {
  urit(G.fal); urit(G.men); const { w: W, h: H } = terv.M, F = 100, S = SZOBA, f = (...p) => test(G.fal, ...p).userData.fal = 1, sik = (w, h, p, ry, n) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(E(w), E(h)), FALA); q.position.set(...p.map(E)); q.rotation.y = ry; q.receiveShadow = true; G.fal.add(q); };
  const pg = new THREE.PlaneGeometry(6, 6), pU = pg.attributes.uv; for (let i = 0; i < pU.count; i++) pU.setXY(i, pU.getX(i) * 6, pU.getY(i) * 6); const pad = new THREE.Mesh(pg, any({ map: padloKep, roughness: .5 })); pad.rotation.x = -Math.PI / 2; pad.position.set(-.35, 0, 2.2); pad.receiveShadow = true; G.fal.add(pad);
  sik(W, H, [W / 2, H / 2, 0], 0); sik(S.bal, H, [0, H / 2, S.bal / 2], Math.PI / 2);
  // falsík ajtónyílásokkal: szakaszok + szemöldök. t: távolság a fal mentén
  const fallal = (hossz, ny, hely, ry) => { let z = 0; const d = (a, b, y0, y1) => sik(b - a, y1 - y0, hely((a + b) / 2, (y0 + y1) / 2), ry); for (const [a, q] of ny) { d(z, a, 0, H); d(a, a + q, S.ajtoMag, H); z = a + q; } d(z, hossz, 0, H); };
  fallal(S.jobb, S.ajtok, (t, y) => [W, y, t], -Math.PI / 2); fallal(S.balVeg, [S.balAjto], (t, y) => [-t, y, S.bal], 0);
  // szegélyléc
  const szl = (a, b) => test(G.fal, a, b, SZEG); szl([W - 12, 0, terv.adat.z1 + 2], [W, 60, 825]); szl([W - 12, 0, 1675], [W, 60, 2465]); szl([W - 12, 0, 3315], [W, 60, S.jobb]); szl([0, 0, terv.adat.z1 + 2], [12, 60, S.bal]); szl([-340, 0, S.bal], [12, 60, S.bal + 12]); szl([-S.balVeg, 0, S.bal], [-1140, 60, S.bal + 12]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), MENNY); m.rotation.x = Math.PI / 2; m.position.set(-.35, E(H), 2.2); G.men.add(m); const [lx, lz] = S.lampa, l = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .06, 40), any({ color: '#fff', emissive: '#ffe9cf', emissiveIntensity: all.lampa ? 1.3 : 0 })); l.name = 'lampa'; l.position.set(E(lx), E(H) - .03, E(lz)); G.men.add(l); lampaFeny.position.set(E(lx), E(H) - .25, E(lz));
  // ajtók: tok a fal síkján, a lap a fal belső oldalán
  const ajto = (hely, sz, ry, id, nev, veg) => { const g = new THREE.Group(); g.position.set(...hely.map(E)); g.rotation.y = ry; G.fal.add(g); const M = S.ajtoMag, t = (...p) => test(g, ...p); t([0, 0, -F], [70, M, 15], TOLGY); t([sz - 70, 0, -F], [sz, M, 15], TOLGY); t([70, M - 70, -F], [sz - 70, M, 15], TOLGY, 0);      // helyi: x a fal mentén, z a közlekedő felé
    const cs = new THREE.Group(), a = allas.get(id); cs.position.set(E(veg ? sz - 70 : 70), 0, E(-F)); g.add(cs); const X = v => veg ? -v : v; const L = (p, q, m, r) => { const a = [Math.min(X(p[0]), X(q[0])), p[1], p[2]], b = [Math.max(X(p[0]), X(q[0])), q[1], q[2]], o = test(cs, a, b, m, r); o.userData.id = id; return o; }; L([2, 6, 0], [sz - 142, M - 73, 40], TOLGY); for (const z of [40, -8]) { L([sz - 235, 1040, z], [sz - 185, 1090, z + 8], KIL); L([sz - 310, 1057, z > 0 ? 78 : -46], [sz - 200, 1073, z > 0 ? 92 : -32], KIL); L([sz - 218, 1057, z > 0 ? 48 : -34], [sz - 202, 1073, z > 0 ? 80 : -8], KIL); }
    if (id) allas.set(id, { cs, t: a?.t || 0, cel: a?.cel || 0, m: { t: 'szobaajto', nev, jel: veg ? -1 : 1 } }); };
  // a jobb oldali falon a helyi x a hátsó faltól a közlekedő vége felé mutat; a fürdőajtó pántja a szekrénytől távolabbi oldalon van
  ajto([W, 0, 825], 850, -Math.PI / 2, 'furdo', 'Fürdőajtó', true); ajto([W, 0, 2465], 850, -Math.PI / 2, 'szoba2', ''); ajto([-1140, 0, S.bal], 800, 0, 'szoba3', '');
  // a fürdő egyszerű belseje, hogy a nyitott ajtó mögött ne üresség legyen
  const x0 = W + F, b = (a, c, m = CSEMPE) => test(G.fal, a, c, m); b([x0, -20, 500], [x0 + 1700, 0, 2300], any({ color: '#b9bdbd', roughness: .5 })); b([x0 + 1700, 0, 500], [x0 + 1720, H, 2300]); b([x0, 0, 480], [x0 + 1700, H, 500]); b([x0, 0, 2300], [x0 + 1700, H, 2320]); b([x0, H, 480], [x0 + 1720, H + 20, 2320], MENNY); b([x0, 0, 500], [x0 + 6, H, 824]); b([x0, 0, 1676], [x0 + 6, H, 2300]); b([x0, S.ajtoMag, 824], [x0 + 6, H, 1676]); belsoFeny.position.set(E(x0 + 850), 2.3, 1.3);
}
/* ---------- gépészet (tájékoztató, a fotó alapján) ---------- */
function gepeszet() {
  urit(G.gep); const g = terv.M.gep, W = terv.M.w, feher = any({ color: '#eef0f1', roughness: .35 }), szurke = any({ color: '#d5d9dc', roughness: .4 }), piros = any({ color: '#b3202a', roughness: .4 }), kek = any({ color: '#2560b8', roughness: .5 }), fek = any({ color: '#26282a', roughness: .5 });
  const hen = (x, z, r, y0, y1, m, kup = .03) => { const h = E(y1 - y0) - 2 * kup, q = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [E(r) * .75, 0], [E(r), kup], [E(r), h + kup], [E(r) * .75, h + 2 * kup], [0, h + 2 * kup]].map(p => new THREE.Vector2(...p)), 48), m); q.position.set(E(x), E(y0), E(z)); q.castShadow = q.receiveShadow = true; G.gep.add(q); };
  const cso = (P, r, m) => { const k = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p.map(E))), false, 'catmullrom', .08), q = new THREE.Mesh(new THREE.TubeGeometry(k, 90, E(r), 12), m); q.castShadow = true; G.gep.add(q); };
  const R = Math.min(225, g / 2 - 10), zt = g - R; hen(40 + R, zt, R, 30, 1250, szurke); hen(230, 160, 115, 1480, 1850, piros); cso([[230, 160, 1480].map((v, i) => [230, 1480, 160][i]), [230, 1360, 180], [250, 1250, zt]], 8, feher);
  hen(660, Math.max(225, g - 240), 215, 1770, 2620, feher); hen(910, g - 140, 135, 1720, 2150, feher); cso([[910, 1720, g - 140], [915, 1500, g - 120], [860, 1420, g - 200], [700, 1400, 200]], 16, kek);
  for (const x of [600, 700]) cso([[x, 1780, 200], [x, 1100, 160], [x, 120, 160]], 20, feher); cso([[500, 1150, 200], [560, 1160, 180], [640, 900, 120], [660, 300, 80], [660, 20, 80]], 24, piros); cso([[440, 1010, g - 60], [980, 1010, g - 60], [980, 700, g - 60]], 16, feher); cso([[450, 470, g - 60], [980, 470, g - 60], [980, 700, g - 60]], 16, feher); test(G.gep, [560, 430, g - 110], [650, 510, g - 10], fek); for (let i = 0; i < 4; i++) cso([[960 + i * 14, 20, 60], [970 + i * 12, 500, 60], [990 + i * 8, 800, 40]], 9, piros);
}
/* ---------- bútor ---------- */
const nyitva = new Set(); let robb = 0;
function anyagok() { for (const k of ['front', 'keret', 'lamella', 'belso', 'hat']) { const s = szin(k); ANY[k].color.set(s.kod); ANY[k].map = s.fa && k !== 'hat' ? faKep : null; ANY[k].needsUpdate = true; } ANY.mely.color.set(szin('keret').kod).multiplyScalar(.35); ANY.mely.map = ANY.keret.map; ANY.mely.needsUpdate = true; frissit(); }   // a lamellák közti rés árnyéka
function butor() {
  urit(G.but); urit(G.disz); for (const q of terv.mozgo) { const a = allas.get(q.id), cs = new THREE.Group(); if (q.forgas) cs.position.set(...q.forgas.map(E)); G.but.add(cs); allas.set(q.id, { cs, t: a?.t || 0, cel: a?.cel || 0, m: q }); }
  for (const p of terv.al) { const cs = p.mozgo ? allas.get(p.mozgo).cs : G.but, o = test(cs, p.a, p.b, ANY[p.nev === 'Hátfal' ? 'mely' : p.anyag], p.r); if (p.mozgo) { const q = allas.get(p.mozgo).m; if (q.forgas) o.position.sub(new THREE.Vector3(...q.forgas.map(E))); } o.userData = { p, id: p.mozgo, alap: o.position.clone() }; if (p.anyag === 'led') o.castShadow = o.receiveShadow = false; }
  const { adat: A, M } = terv; ledek.forEach((l, i) => { l.visible = all.led && i < terv.led.length; if (l.visible) l.position.set(E((A.belso[0] + A.tarto[0]) / 2), E(terv.led[i]) - .06, E(A.z1 - 80)); });
  // dísztárgyak a polcokon
  const T = (x, i, r, h, k, fn) => { const s = terv.sor[i]; if (!s) return; const q = new THREE.Mesh(new THREE.LatheGeometry(fn.map(([a, b]) => new THREE.Vector2(E(a * r), E(b * h))), 32), any({ color: k, roughness: .7, side: THREE.DoubleSide })); q.position.set(E(x), E(s[0]), E(A.z1 - 130)); q.castShadow = q.receiveShadow = true; G.disz.add(q); return q; }, TAL = [[0, 0], [.6, 0], [1, .6], [1, 1], [.9, 1], [.85, .6], [0, .25]], CSE = [[0, 0], [.7, 0], [1, .9], [1, 1], [.9, 1], [.85, .85], [0, .85]];
  T(130, 3, 45, 60, '#6d6154', TAL); T(260, 3, 48, 55, '#c9bda9', TAL); T(395, 3, 48, 70, '#8f8272', TAL); T(120, 2, 40, 75, '#59605a', CSE); T(400, 2, 45, 60, '#c9b69a', TAL); T(130, 1, 55, 80, '#b9976b', [[0, 0], [.8, 0], [1, .4], [.85, .9], [.4, 1], [0, 1]]);
  const s1 = terv.sor[2]; if (s1) for (const [i, k] of ['#e9e4d9', '#a08a70'].entries()) test(G.disz, [190 + i * 6, s1[0] + i * 24, A.z1 - 190], [340 - i * 8, s1[0] + 24 + i * 24, A.z1 - 60], any({ color: k, roughness: .8 }));
  if (terv.sor[1]) { T(390, 1, 42, 75, '#b9bab6', CSE); for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(.007, .085, 6), any({ color: '#5d7a4c', roughness: .7 })), a = i * 2.4, d = .15 + i % 3 * .28; l.position.set(E(390) + Math.sin(a) * d * .05, E(terv.sor[1][0] + 100), E(A.z1 - 130) + Math.cos(a) * d * .05); l.rotation.set(Math.cos(a) * d, 0, -Math.sin(a) * d); l.castShadow = true; G.disz.add(l); } }
  for (const [id] of allas) allit(id); robbant(); lathato();
}
function allit(id) { const a = allas.get(id), s = a.t * a.t * (3 - 2 * a.t); if (a.m.t === 'tolo') a.cs.position.x = E(a.m.ut) * s; else if (a.m.t === 'szobaajto') a.cs.rotation.y = a.m.jel * s * 1.5; else a.cs.rotation.y = a.m.jel * s * (a.m.id === 'also' ? 1.5 : 1.7); frissit(); }
function nyit(id, v) { const a = allas.get(id); if (!a?.m.nev) return; a.cel = v ?? +!a.cel; if (lassu) { a.t = a.cel; allit(id); } nyitokKi(); frissit(); }
const TAV = { K: [0, 0, -.9], A: [0, 0, 1], P: [0, 0, .75], F: [0, .1, .9], T: [0, 0, -.25] };
function robbant(t = robb) { const v = new THREE.Vector3(); G.but.traverse(o => { const { p, alap } = o.userData; if (!p) return; const d = TAV[p.k]; v.set(...d).multiplyScalar(t); if (p.anyag === 'front') v.z += .3 * t; if (p.nev === 'Hátfal' || p.nev.endsWith('átlap')) v.z -= .25 * t; o.position.copy(alap).add(v); }); frissit(); }
function lathato() {
  G.gep.visible = all.gepeszet; G.disz.visible = all.disz && robb < .02; G.fal.visible = all.fal; G.men.visible = all.fal; G.but.traverse(o => { if (o.userData.p?.anyag === 'front' || o.userData.p && o.userData.p.mozgo) o.visible = all.front; });
  ANY.led.emissiveIntensity = all.led ? 2.2 : 0; ledek.forEach((l, i) => { l.intensity = all.led && i < terv.led.length && robb < .02 ? .16 : 0; }); lampaFeny.intensity = all.lampa ? 2.6 : 0; const l = G.men.getObjectByName('lampa'); if (l) l.material.emissiveIntensity = all.lampa ? 1.3 : 0; frissit();
}

/* ---------- nézetek, koppintás ---------- */
let tw = null; const C = () => { const { w, h } = terv.M, a = kam.aspect, k = a < 1 ? Math.min(1.7, 1 / a) : 1; return { persp: [[.3, 1.6, .8 + 4.3 * k], [E(w) * .5, 1.38, .75]], szembol: [[E(w) / 2, E(h) / 2, .8 + 4.2 * Math.max(1, .75 / a)], [E(w) / 2, E(h) / 2, .8]], kozel: [[.42, 1.45, .8 + 1.75 * k], [E(w) * .42, 1.3, .8]], felul: [[E(w) / 2, 6.2 * k, 1.9], [E(w) / 2, 0, 1.6]] }; };
function nezet(n, azonnal) { const [p, t] = C()[n].map(q => new THREE.Vector3(...q)); $$('#nezetek button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nezet === n)); G.men.visible = all.fal && n !== 'felul'; if (azonnal || lassu) { kam.position.copy(p); vez.target.copy(t); vez.update(); tw = null; } else tw = { p0: kam.position.clone(), t0: vez.target.clone(), p, t, k: performance.now() }; frissit(); }
$('#nezetek').onclick = e => e.target.dataset.nezet && nezet(e.target.dataset.nezet);
vez.addEventListener('change', frissit); vez.addEventListener('start', () => { tw = null; $$('#nezetek button').forEach(b => b.setAttribute('aria-pressed', false)); });
const sug = new THREE.Raycaster(); let le = null; vaszon.addEventListener('pointerdown', e => { le = e.isPrimary ? [e.clientX, e.clientY] : null; });
vaszon.addEventListener('pointerup', e => { const l = le; le = null; if (!l || e.button || Math.hypot(e.clientX - l[0], e.clientY - l[1]) > (e.pointerType === 'touch' ? 14 : 6)) return; const r = vaszon.getBoundingClientRect(); sug.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kam); const h = sug.intersectObjects([G.but, G.fal].filter(g => g.visible), true).find(q => q.object.visible)?.object, d = $('#alkatresz'); if (h?.userData.id) nyit(h.userData.id); const p = h?.userData.p; d.hidden = !p; if (p) { const L = p.b.map((v, i) => Math.round(v - p.a[i])).sort((a, b) => b - a); d.textContent = `${EGYSEG[p.k]}: ${p.nev.toLowerCase()}, ${L.join(' × ')} mm`; } });
function meretez() { const w = vaszon.parentElement.clientWidth, h = vaszon.parentElement.clientHeight; if (!w || !h) return; rajz.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); frissit(); }
let elozo = performance.now(); function kor(most) { const dt = Math.min(.05, (most - elozo) / 1000); elozo = most; if (tw) { const k = Math.min(1, (most - tw.k) / 700), s = k * k * (3 - 2 * k); kam.position.lerpVectors(tw.p0, tw.p, s); vez.target.lerpVectors(tw.t0, tw.t, s); if (k >= 1) tw = null; frissit(); } for (const [id, a] of allas) if (a.t !== a.cel) { a.t = a.cel > a.t ? Math.min(a.cel, a.t + dt * .9) : Math.max(a.cel, a.t - dt * .9); allit(id); } vez.update(); if (kell) { kell = false; rajz.render(szinter, kam); } requestAnimationFrame(kor); }

/* ---------- képek a PDF-hez ---------- */
function felvetel(k, w, h) { const m = Math.min(2, 4096 / Math.max(w, h)) >= 1 ? 1 : .5, pr = rajz.getPixelRatio(); rajz.setPixelRatio(1); rajz.setSize(w * m, h * m, false); k.aspect = w / h; k.updateProjectionMatrix(); k.updateMatrixWorld(); rajz.render(szinter, k); const c = document.createElement('canvas'); c.width = w * m; c.height = h * m; c.getContext('2d').drawImage(vaszon, 0, 0); rajz.setPixelRatio(pr); meretez(); return c; }
function atmenet(fn) { const T = [...allas].map(([id, a]) => [id, a.t]), F = all.front, B = szinter.background; try { return fn(); } finally { for (const [id, t] of T) { allas.get(id).t = t; allit(id); } all.front = F; szinter.background = B; G.but.traverse(o => { if (o.userData.p) o.visible = true; }); robbant(); lathato(); } }
const mindAll = t => { for (const [id, a] of allas) if (a.m.t !== 'szobaajto') { a.t = t; allit(id); } else { a.t = 0; allit(id); } };
const kep = (w, h, ny) => atmenet(() => { all.front = true; robbant(0); lathato(); G.disz.visible = all.disz; ledek.forEach((l, i) => { l.intensity = all.led && i < terv.led.length ? .16 : 0; }); mindAll(ny); const k = new THREE.PerspectiveCamera(40, w / h, .05, 40); k.position.set(.3, 1.6, 5.1); k.lookAt(E(terv.M.w) / 2, 1.36, .8); return felvetel(k, w, h); });
const szet = (k, w, h) => atmenet(() => {
  mindAll(0); G.fal.visible = G.men.visible = G.gep.visible = G.disz.visible = false; ledek.forEach(l => { l.intensity = 0; }); szinter.background = new THREE.Color('#fff'); const d = new THREE.Box3(), L = []; G.but.traverse(o => { const p = o.userData.p; if (!p) return; o.visible = p.k === k; if (o.visible) L.push(o); o.position.copy(o.userData.alap); }); G.but.updateMatrixWorld(true); for (const o of L) d.expandByObject(o); const c = d.getCenter(new THREE.Vector3()), v = new THREE.Vector3();
  for (const o of L) { o.getWorldPosition(v).sub(c); const p = o.userData.p; o.position.x += v.x * .5; o.position.y += v.y * .28; o.position.z += v.z * 1.6 + (p.anyag === 'front' && k !== 'T' ? .25 : 0); } G.but.updateMatrixWorld(true); d.makeEmpty(); for (const o of L) d.expandByObject(o); const s = d.getBoundingSphere(new THREE.Sphere()), K = new THREE.PerspectiveCamera(24, w / h, .05, 60); K.position.copy(s.center).add(new THREE.Vector3(.75, .5, 1.1).normalize().multiplyScalar(s.radius / Math.sin(12 * Math.PI / 180) * .98)); K.lookAt(s.center); const kepe = felvetel(K, w, h), hol = new Map(L.map(o => [o.userData.p, o.getWorldPosition(new THREE.Vector3()).project(K)]));
  return { kep: kepe, pont: p => { const q = hol.get(p); return [(q.x + 1) / 2, (1 - q.y) / 2]; } };
});

/* ---------- panelek ---------- */
const NYITOK = [['tolo', 'Tolóajtó'], ['also', 'Alsó ajtó'], ['felso1', 'Bal felső ajtó'], ['felso2', 'Jobb felső ajtó'], ['furdo', 'Fürdőajtó']];
$('#nyitok').innerHTML = NYITOK.map(([id, n]) => `<div class="lift"><span>${n}</span><div class="szeg" role="group" aria-label="${n}"><button data-ny="${id}" data-v="0">Zárva</button><button data-ny="${id}" data-v="1">Nyitva</button></div></div>`).join('');
function nyitokKi() { $$('#nyitok button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === (allas.get(b.dataset.ny)?.cel || 0))); }
$('#nyitok').onclick = e => { const b = e.target.closest('button'); if (b) { if (b.dataset.ny !== 'furdo' && !all.front) { all.front = true; kapcsok(); lathato(); ment(); } nyit(b.dataset.ny, +b.dataset.v); } };
$('#meretek').innerHTML = MEZO.map(([k, n, a, f]) => `<label>${n}<input type="number" inputmode="numeric" data-m="${k}" min="${a}" max="${f}" step="1"></label>`).join('');
const mezokKi = () => $$('#meretek input').forEach(i => { i.value = terv.M[i.dataset.m]; });
$('#meretek').onchange = e => { const i = e.target, k = i.dataset.m, [, , a, f] = MEZO.find(q => q[0] === k), v = Math.round(+i.value); if (!i.value || !Number.isFinite(v)) return mezokKi(); const j = Math.min(f, Math.max(a, v)); if (j === ALAP[k]) delete all.m[k]; else all.m[k] = j; ujra(); };
$('#alapmeret').onclick = () => { all.m = {}; ujra(); };
let rajzV = 'zart'; const RAJZ = { zart: () => elol(terv, true), nyitott: () => elol(terv, false), metszet: () => metszet(terv), felul: () => felul(terv), alap: () => alaprajz(terv) };
function rajzKi() { $$('#rajzval button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === rajzV)); $('#rajzok').innerHTML = RAJZ[rajzV]().s(); } $('#rajzval').onclick = e => { if (e.target.dataset.r) { rajzV = e.target.dataset.r; rajzKi(); } };
const sz = v => String(v).replace('.', ',');
function listak() {
  const A = terv.adat, L = lapok(terv, szin, all.el); $('#gondok').innerHTML = terv.gond.map(s => `<p>${html(s)}</p>`).join('');
  $('#adatok').innerHTML = [['Polcos rész mélysége', `${A.mely} mm`], ['Két polc között', `${A.ps} mm`], ['Szabad nyílás nyitott tolóajtónál', `${A.szabad} mm`], ['A szekrény elejétől a fürdőajtóig', `${825 - terv.M.elo} mm`]].map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('');
  $('#l-lap').innerHTML = `<table class="lista"><thead><tr><th>Jel</th><th>Lap</th><th>Méret és db</th></tr></thead>${L.map(l => `<tr><td class="lap-jel">${l.jel}</td><td>${html(l.nev)}<br><small class="kis">${html(l.hol)} · élzárás: ${elek(l)}</small></td><td>${sz(l.kh)} × ${sz(l.ks)} × ${sz(l.v)}<br>${l.db} db</td></tr>`).join('')}</table>`;
  $('#l-vas').innerHTML = `<table class="lista"><thead><tr><th>Db</th><th>Megnevezés</th></tr></thead>${vasalat(terv).map(([n, d, r]) => `<tr><td class="lap-jel">${d}</td><td style="text-align:left;white-space:normal">${html(n)}<br><small class="kis">${html(r)}</small></td></tr>`).join('')}</table>`;
  $('#egyeztetes').innerHTML = `<p>Ezeket gyártás előtt le kell mérni vagy el kell dönteni.</p><ol>${PONTOK(terv).map(([a, b, c]) => `<li><b>${html(a)}</b>${html(b)}<br><span class="kis">Most a tervben: ${html(c)}</span></li>`).join('')}</ol>`; rajzKi(); $('#pdf-kesz').replaceChildren(); $('#szab-kesz').replaceChildren();
}
function szinPanel() { $('#szinek').innerHTML = Object.entries(RESZ).map(([k, n]) => `<div class="szinsor"><b>${n}: ${SZIN[all.szin[k]][0]}</b><div>${Object.entries(SZIN).map(([s, [nev, kod]]) => `<button data-c="${k}" data-s="${s}" aria-label="${n}: ${nev}" title="${nev}" aria-pressed="${all.szin[k] === s}" style="background:${kod}"></button>`).join('')}</div></div>`).join(''); }
$('#szinek').onclick = e => { const { c, s } = e.target.dataset; if (!c) return; all.szin[c] = s; szinPanel(); anyagok(); listak(); ment(); $(`[data-c=${c}][data-s=${s}]`).focus(); };
$('#k-fogo').innerHTML = Object.entries(FOGOK).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join(''); $('#k-fogo').onchange = e => { all.fogo = e.target.value; ujra(); };
const kapcsok = () => $$('[data-k]').forEach(i => { i.checked = all[i.dataset.k]; }); $$('[data-k]').forEach(i => { i.onchange = () => { all[i.dataset.k] = i.checked; lathato(); ment(); }; });
$('#k-robb').oninput = e => { robb = e.target.value / 100; $('#robb-ki').textContent = `${e.target.value}%`; robbant(); lathato(); };
$('#k-elz').onchange = e => { all.el = +e.target.value; listak(); ment(); }; $('#k-szm').onchange = e => { all.szm = e.target.value; ment(); $('#szab-kesz').replaceChildren(); };
const fajl = (hova, blob, nev) => { const u = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: u, download: nev, textContent: nev, target: '_blank' }), p = document.createElement('p'); p.append('Elkészült: ', a); $(hova).replaceChildren(p); a.click(); };
$('#szabas').onclick = e => { const k = e.target.dataset.sz; if (!k) return; const L = lapok(terv, szin, all.el), b = all.szm === 'brutto', nev = `kozlekedo-szekreny-szabasjegyzek${b ? '-elzaroval' : ''}.${k}`; fajl('#szab-kesz', k === 'csv' ? szabasCsv(L, all.el, b) : szabasXlsx(L, all.el, 'Közlekedő szekrény', b), nev); };
$('#pdfek').innerHTML = `<button class="fo" data-p="">Teljes terv</button>${Object.entries(EGYSEG).map(([k, n]) => `<button data-p="${k}">${n}</button>`).join('')}`;
$('#pdfek').onclick = async e => { const k = e.target.dataset.p; if (k === undefined) return; const B = $$('#pdfek button'); B.forEach(b => { b.disabled = true; }); $('#pdf-kesz').textContent = 'Készül…'; await new Promise(r => setTimeout(r, 30)); try { fajl('#pdf-kesz', await terPdf({ e: terv, szin, el: all.el, fogo: all.fogo, kep, szet, csak: k }), `kozlekedo-szekreny-${k ? EGYSEG[k].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '-') : 'gyartmanyterv'}.pdf`); } catch (h) { console.error(h); $('#pdf-kesz').textContent = 'A PDF nem készült el. Próbáld újra.'; } B.forEach(b => { b.disabled = false; }); };
const ful = b => { $$('#fulek button').forEach(q => { const v = q === b; q.setAttribute('aria-selected', v); q.tabIndex = v ? 0 : -1; $('#' + q.getAttribute('aria-controls')).hidden = !v; }); }; $('#fulek').onclick = e => e.target.id && e.target.role !== 'tablist' && ful(e.target); $('#fulek').onkeydown = e => { const B = $$('#fulek button'), i = B.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = B[(i + d + B.length) % B.length]; ful(b); b.focus(); } };
function ujra() { terv = epit(all.m, all.fogo); szoba(); gepeszet(); butor(); mezokKi(); listak(); nyitokKi(); ment(); }

$('#k-fogo').value = all.fogo; $('#k-elz').value = String(all.el); $('#k-szm').value = all.szm; kapcsok(); szinPanel(); anyagok(); ful($('#f1')); ujra(); new ResizeObserver(meretez).observe($('#ter')); meretez(); nezet('persp', true); $('#betolt').hidden = true; requestAnimationFrame(kor);
