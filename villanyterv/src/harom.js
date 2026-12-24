// 3D nézet: minden helyiség falai befelé néző lapok, ezért kívülről belátni a házba.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { falak, nyilasok, falE, pont } from '../geo.js';
let R, sc, ka, ve, fo;
const mm = .001;
export function harom(vaszon, T, kat, { modulok, m0, nev, csovek = [], tart }) {
  if (!R) {
    R = new THREE.WebGLRenderer({ canvas: vaszon, antialias: true }); sc = new THREE.Scene(); sc.background = new THREE.Color('#eceef1'); ka = new THREE.PerspectiveCamera(45, 1, .05, 200); ve = new OrbitControls(ka, vaszon); ve.maxPolarAngle = 1.5;
    sc.add(new THREE.HemisphereLight('#ffffff', '#c9c2b8', 2.6)); const l = new THREE.DirectionalLight('#ffffff', 1.3); l.position.set(-4, 9, 6); sc.add(l); ve.addEventListener('change', rajz);
  }
  if (fo) { fo.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); sc.remove(fo); } fo = new THREE.Group(); sc.add(fo);
  const X = T.szobak.flatMap(s => s.p.map(q => q[0])), Y = T.szobak.flatMap(s => s.p.map(q => q[1])), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2, H = T.B.belmag * 10, meret = Math.max(4000, Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) * mm;
  const fal = new THREE.MeshLambertMaterial({ color: '#f7f5f1' }), el = new THREE.LineBasicMaterial({ color: '#8d877e' }), uveg = new THREE.MeshBasicMaterial({ color: '#a9cbe0', transparent: true, opacity: .55, side: THREE.DoubleSide }), ajto = new THREE.MeshLambertMaterial({ color: '#cbb491', side: THREE.DoubleSide });
  const allit = (m, f) => { m.matrixAutoUpdate = false; m.matrix.makeBasis(new THREE.Vector3(f.dx, 0, f.dy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.nx, 0, f.ny)).setPosition((f.a[0] - cx) * mm, 0, (f.a[1] - cy) * mm); fo.add(m); return m; };
  const felirat = (t, x, y, z, mer) => { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '600 44px system-ui'; c.width = g.measureText(t).width + 28; c.height = 62; g.font = '600 44px system-ui'; g.fillStyle = mer ? '#0c3bd0' : '#26231f'; g.beginPath(); g.roundRect(0, 0, c.width, 62, 12); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 14, 33); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: !!mer && T.szobak.length > 1 })); const k = (mer ? .0036 : .0052) * (T.szobak.length > 1 ? 1 : .55); s.scale.set(c.width * k, 62 * k, 1); s.position.set(x, y, z); s.renderOrder = 5; fo.add(s); };
  for (const s of T.szobak) {
    const P = new THREE.Shape(s.p.map(q => new THREE.Vector2((q[0] - cx) * mm, -(q[1] - cy) * mm))), pg = new THREE.Mesh(new THREE.ShapeGeometry(P), new THREE.MeshLambertMaterial({ color: '#ddd3c5', side: THREE.DoubleSide })); pg.rotation.x = -Math.PI / 2; fo.add(pg);
    felirat(s.nev, (s.p.reduce((a, q) => a + q[0], 0) / s.p.length - cx) * mm, H * mm + .15, (s.p.reduce((a, q) => a + q[1], 0) / s.p.length - cy) * mm);
    for (const f of falak(s)) {
      if (f.nyitott) continue; const Q = new THREE.Shape([[0, 0], [f.L, 0], [f.L, H], [0, H]].map(q => new THREE.Vector2(q[0] * mm, q[1] * mm)));
      for (const n of nyilasok(T, f)) { const a = n.u0 * mm, b = n.u1 * mm, c = Math.max(n.y0, 1) * mm, d = Math.min(n.y1, H - 1) * mm; Q.holes.push(new THREE.Path([[a, c], [b, c], [b, d], [a, d]].map(q => new THREE.Vector2(...q)))); if (n.o.t !== 'nyilas') { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c).translate((a + b) / 2, (c + d) / 2, Math.min(-.02, (n.d) * mm)), n.o.t === 'ablak' ? uveg : ajto); allit(m, f); } }
      const g = new THREE.ShapeGeometry(Q); allit(new THREE.Mesh(g, fal), f); allit(new THREE.LineSegments(new THREE.EdgesGeometry(g).translate(0, 0, .002), el), f);
    }
  }
  const kek = new THREE.MeshLambertMaterial({ color: '#1f49d6' }), feh = new THREE.MeshLambertMaterial({ color: '#ffffff' }), sarga = new THREE.MeshBasicMaterial({ color: '#ffd76a' });
  for (const e of T.elemek) {
    const q = falE(T, e), K = kat[e.t];
    if (!q) { const d = e.t === 'spot' ? .05 : .16, m = new THREE.Mesh(new THREE.CylinderGeometry(d, d, .05, 28), /^venti/.test(e.t) ? kek : sarga); m.position.set((e.x - cx) * mm, H * mm - .03, (e.y - cy) * mm); fo.add(m); continue; }
    const M = modulok(e, q.u); for (const o of M) { const w = (o.d || 82) * mm, a = new THREE.Mesh(new THREE.BoxGeometry(w * 1.25, w * 1.25, .02).translate(o.u * mm, o.m * mm, .01), kek); allit(a, q.f); if (!o.d) allit(new THREE.Mesh(new THREE.BoxGeometry(w * .8, w * .8, .008).translate(o.u * mm, o.m * mm, .023), feh), q.f); }
    const [x, y] = pont(q.f, q.u); felirat(`${nev(e)} · ${Math.round(m0(e))} cm`, (x - cx + q.f.nx * 130) * mm, m0(e) * .01 + .16, (y - cy + q.f.ny * 130) * mm, true);
  }
  for (const o of T.targy || []) {                         // berendezés a falon
    const q = falE(T, o); if (!q) continue; const s = Math.max(20, o.s), g = new THREE.BoxGeometry(o.w * mm, o.m * mm, s * mm).translate(q.u * mm, (o.p + o.m / 2) * mm, s / 2 * mm + .002);
    allit(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#d5dee2' })), q.f); allit(new THREE.LineSegments(new THREE.EdgesGeometry(g), el), q.f);
    const [x, y] = pont(q.f, q.u); felirat(o.nev || 'Tárgy', (x - cx + q.f.nx * (s + 60)) * mm, (o.p + o.m / 2) * mm, (y - cy + q.f.ny * (s + 60)) * mm, true);
  }
  const zold = new THREE.MeshLambertMaterial({ color: '#1c8458' });
  for (const { P, d } of csovek) { const V = P.map(([x, y, m]) => new THREE.Vector3((x - cx) * mm, m * mm, (y - cy) * mm)).filter((v, i, a) => !i || v.distanceTo(a[i - 1]) > .004); if (V.length > 1) fo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V), V.length * 2, d * .65 * mm, 8), zold)); }
  if (tart) return meretez3();
  const r = vaszon.getBoundingClientRect(); ka.aspect = r.width / r.height; const t = meret * Math.max(1.15, 1.1 / Math.min(1, ka.aspect)); if (T.szobak.length === 1) { ka.position.set(t * .5, t * 1.35, t * 1.15); ve.target.set(0, .9, 0); } else { ka.position.set(0, t * 1.15, t * .62); ve.target.set(0, .6, 0); } ve.update(); meretez3();
}
export function meretez3() { if (!R) return; const v = R.domElement, r = v.parentElement.getBoundingClientRect(); if (!r.width) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(r.width, r.height, false); ka.aspect = r.width / r.height; ka.updateProjectionMatrix(); rajz(); }
let ker = false; const rajz = () => { if (ker) return; ker = true; requestAnimationFrame(() => { ker = false; R.render(sc, ka); }); };
