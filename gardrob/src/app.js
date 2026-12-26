import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as M from './model.js';
import feny from './feny.json';
import * as G from './gyartas.js';
import { szabasCsv, szabasXlsx } from '../../kozos/szabas.js';
import { szereles } from './szereles.js';
import { valtozas } from '../../kozos/valtozas.js';
import { ELLENTMONDAS, HIANY } from './egyeztetes.js';
import { oldalsav } from '../../kozos/oldalsav.js';
oldalsav();

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mm = 0.001, v3 = p => new THREE.Vector3(p[0] * mm, p[1] * mm, p[2] * mm);
const szam = v => (Math.round(v * 100) / 100).toLocaleString('hu-HU', { maximumFractionDigits: 2, useGrouping: false });
const lassu = matchMedia('(prefers-reduced-motion:reduce)').matches;
const all = {
  nezet: 'persp', sor: 2, val: null, egyedul: false, spot: true, feny: 55, fal: true, szam: true, meret: true,
  el: true, tamasz: true, halo: true, fuggony: true, ruha: true, akusztika: true, ajto: true, ajtoNyit: 0, lift: { 1: 0, 2: 0 },
  elem: null, szet: 60, elszin: true,                              // gyártási nézet: a szétszedett korpusz vagy fiók
};

/* ---------- beállítások: maguktól megmaradnak ezen az eszközön; a vendég a linkkel kapott beállítással indul, és külön kulcsra ment ---------- */
const olvas = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const kapott = olvas('vendeg')?.b?.gardrob ?? null, vendeg = !!olvas('vendeg'), MENTKULCS = vendeg ? 'gardrob-beallitas-vendeg' : 'gardrob-beallitas';
const mentett = olvas(MENTKULCS) || (vendeg ? kapott : { gyart: olvas('gardrob-gyartas'), panel: olvas('gardrob-panel') }) || {};
const KAPCS = ['spot', 'ruha', 'fal', 'szam', 'meret', 'el', 'tamasz', 'halo', 'fuggony', 'akusztika', 'ajto'];
for (const k of KAPCS) if (typeof mentett.all?.[k] === 'boolean') all[k] = mentett.all[k];
if (Number.isFinite(mentett.all?.feny)) all.feny = Math.max(0, Math.min(100, mentett.all.feny));
let mentKesz = false, torolve = false, utolso = '';
function ment() {
  if (!mentKesz || torolve) return; const s = JSON.stringify({ gyart, panel: panelM, all: Object.fromEntries([...KAPCS, 'feny'].map(k => [k, all[k]])) });
  if (s === utolso) return; try { localStorage.setItem(MENTKULCS, s); utolso = s; } catch { /* privát ablakban csak a bezárásig marad */ }
}

// kézzel beírt vasalattípusok a gyártmánytervhez
const TIPUSOK = { fogantyu: 'Fogantyú', sin: 'Fióksín', lift: 'Ruhalift', lab: 'Láb', spot: 'LED-spot', kotes: 'Összekötő csavar', elzaro: 'Élzáró', megj: 'Megjegyzés' }, TIPKULCS = 'gardrob-vasalat', tipus = {}, tip0 = olvas(TIPKULCS);
for (const k in TIPUSOK) if (typeof tip0?.[k] === 'string') tipus[k] = tip0[k].slice(0, 160);
const htmlJel = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- jelenet ---------- */
const vaszon = $('#vaszon');
let rajz;
try { rajz = new THREE.WebGLRenderer({ canvas: vaszon, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('#betolt').textContent = 'A böngésző nem tud 3D-t megjeleníteni (a WebGL ki van kapcsolva vagy nem támogatott).'; throw e; }
rajz.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
rajz.toneMapping = THREE.NeutralToneMapping;
const szin = new THREE.Scene();
szin.background = new THREE.Color('#ddd8d0');
const pm = new THREE.PMREMGenerator(rajz);
szin.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();

let kell = true; const frissit = () => { kell = true; };

const terkep = nev => {
  const t = new THREE.Texture(); t.flipY = false; t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
  const im = new Image();
  t.userData.kesz = new Promise((jo, rossz) => { im.onload = () => { t.image = im; t.needsUpdate = true; jo(); }; im.onerror = rossz; });
  im.src = feny[nev].kep; return t;
};
const U = { tA: { value: terkep('altalanos') }, tB: { value: terkep('spot') }, gA: { value: new THREE.Color() }, gB: { value: new THREE.Color() } };

// Az előre számolt fényt (általános + spot) használó matt anyag
function sutott(p) {
  const m = new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lm; varying vec2 vLm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLm = lm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLm; uniform sampler2D tA, tB; uniform vec3 gA, gB;')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        float sA = texture2D(tA, vLm).r, sB = texture2D(tB, vLm).r;
        irradiance = gA * sA * sA + gB * sB * sB;
        iblIrradiance = vec3(0.);
        radiance *= clamp(dot(irradiance, vec3(.33)) * .3, 0., 1.);
        reflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular = vec3(0.);`);
  };
  return m;
}

function vaszonKep(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let mag = 7; const vel = () => (mag = (mag * 16807) % 2147483647) / 2147483647;
const padloKep = vaszonKep(2048, 2048, (g, W, H) => {          // 2,4 × 2,4 m világos, szürkés laminált padló (a fotók szerint)
  const s = 12, sz = W / s;
  for (let i = 0; i < s; i++) {
    let y = -vel() * 900;
    while (y < H) {
      const h = 900 + vel() * 500, l = 71 + vel() * 7, a = 26 + vel() * 8;
      g.save(); g.beginPath(); g.rect(i * sz, y, sz, h); g.clip();
      g.fillStyle = `hsl(${a} 14% ${l}%)`; g.fillRect(i * sz, y, sz, h);
      const kx = i * sz + sz * (.2 + vel() * .6), f = vel() * 6;
      for (let k = 0; k < 46; k++) {
        const x = i * sz + vel() * sz; g.strokeStyle = `hsla(${a} 12% ${l - 20}% / ${.05 + vel() * .16})`; g.lineWidth = .6 + vel() * 1.8;
        g.beginPath(); for (let t = 0; t <= 12; t++) { const yy = y + h * t / 12, d = Math.sin(t * .55 + f) * 9 * (1 - Math.abs(x - kx) / sz); t ? g.lineTo(x + d, yy) : g.moveTo(x + d, yy); } g.stroke();
      }
      g.restore(); g.fillStyle = 'rgba(90,82,76,.3)'; g.fillRect(i * sz, y, sz, 1.6); g.fillRect(i * sz, y, 1.6, h); y += h;
    }
  }
});
padloKep.wrapS = padloKep.wrapT = THREE.RepeatWrapping;
// Fehér Gladstone tölgy (Egger H3335 ST28) jellegű dekor: fehérre meszelt alap, halvány szürkésbézs erezet. A tónus a felhasználó ajtófotója szerint: hűvös fehér. Közelítés, nem gyári minta. 1024 × 2110 px = 1024 × 2110 mm.
const faKep = vaszonKep(1024, 2110, (g, W, H) => {
  let x = 0;
  while (x < W) {                                              // egymás melletti lécek alig eltérő tónussal
    const w = 45 + vel() * 80, d = (vel() - .5) * 9;
    g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip();
    g.fillStyle = `rgb(${246 + d * .6},${246 + d * .6},${245 + d * .65})`; g.fillRect(x, 0, w, H);
    for (let i = 0; i < 6; i++) {                              // széles, lágy sávok
      const u = x + vel() * w, s = 6 + vel() * 18, gr = g.createLinearGradient(u - s, 0, u + s, 0), k = vel() > .5 ? '255,255,255' : '226,225,223';
      gr.addColorStop(0, `rgba(${k},0)`); gr.addColorStop(.5, `rgba(${k},${.15 + vel() * .25})`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(u - s, 0, 2 * s, H);
    }
    const f = vel() * 6, am = 1.5 + vel() * 4;
    for (let i = 0; i < w * .6; i++) {                         // hosszú erek
      const u = x + vel() * w; g.strokeStyle = `rgba(178,176,173,${.05 + vel() * .2})`; g.lineWidth = .5 + vel() * 1.1; g.beginPath();
      for (let t = 0; t <= 40; t++) { const y = H * t / 40, q = u + Math.sin(t * .33 + f) * am + Math.sin(t * .9 + f * 2); t ? g.lineTo(q, y) : g.moveTo(q, y); } g.stroke();
    }
    if (w > 65) {                                              // lángos rajzolat: egymásba érő, hullámos csúcsok a léc közepén
      const cx = x + w * (.4 + vel() * .2); let y = -vel() * 160;
      while (y < H) {
        const n = 5 + vel() * 9 | 0, sz = 5 + vel() * 9, ma = 26 + vel() * 60, k = (vel() - .5) * 8;
        for (let i = 0; i < n; i++) {
          const yy = y + i * (9 + vel() * 9), s = sz * (.6 + i / n * .7), h = ma * (.7 + vel() * .5); g.strokeStyle = `rgba(178,175,171,${.12 + vel() * .24})`; g.lineWidth = .7 + vel() * .8;
          g.beginPath(); g.moveTo(cx + k - s, yy + h); g.bezierCurveTo(cx + k - s * .7, yy + h * .3, cx + k - s * .3, yy, cx + k + (vel() - .5) * 3, yy); g.bezierCurveTo(cx + k + s * .3, yy, cx + k + s * .7, yy + h * .3, cx + k + s, yy + h); g.stroke();
        }
        y += n * 13 + 60 + vel() * 320;
      }
    }
    g.restore(); g.fillStyle = 'rgba(180,178,175,.16)'; g.fillRect(x, 0, 1, H); x += w;
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(172,170,167,${.07 + vel() * .18})`; g.fillRect(vel() * W, vel() * H, .8, 4 + vel() * 18); }   // pórusok
});
faKep.wrapS = faKep.wrapT = THREE.RepeatWrapping;
const ANYAG = {
  fa: sutott({ map: faKep, vertexColors: true, roughness: .62 }),
  lap: sutott({ color: '#f3f3f2', roughness: .72 }),
  fiok: sutott({ color: '#f3f3f2', roughness: .72, vertexColors: true }), lab: sutott({ color: '#b9b8b4', roughness: .4, metalness: .25 }),
  fal: sutott({ color: '#eceae7', roughness: .95 }), mennyezet: sutott({ color: '#f1efeb', roughness: .95 }),
  padlo: sutott({ map: padloKep, roughness: .42 }),
  panel: sutott({ vertexColors: true, roughness: .82 }),
};

ANYAG.front = sutott({ color: '#f3f3f2', roughness: .72, vertexColors: true });
const fogoA = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .35 });
let tolgy = null;                                                  // semleges erezet, a színt az anyag adja; 0,6 × 1,2 m
const tolgyKep = () => tolgy ||= (() => { const t = vaszonKep(1024, 2048, (g, W, H) => {
  let x = 0; while (x < W) {
    const w = 70 + vel() * 110, f = vel() * 6, am = 2 + vel() * 6; g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); g.fillStyle = `hsl(34 9% ${87 + vel() * 11}%)`; g.fillRect(x, 0, w, H);
    for (let i = 0; i < w * .7; i++) { const u = x + vel() * w; g.strokeStyle = `hsla(28 20% ${40 + vel() * 20}% / ${.05 + vel() * .22})`; g.lineWidth = .5 + vel() * 1.6; g.beginPath(); for (let t = 0; t <= 40; t++) { const y = H * t / 40, q = u + Math.sin(t / 40 * Math.PI * 4 + f) * am; t ? g.lineTo(q, y) : g.moveTo(q, y); } g.stroke(); }
    g.restore(); x += w;
  }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `hsla(26 24% 30% / ${.08 + vel() * .2})`; g.fillRect(vel() * W, vel() * H, 1, 5 + vel() * 22); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
// a rost a lap hosszában fut: álló lapon függőlegesen, polcon a hosszabbik irányban; a, b: a lap sarkai mm-ben
const rostUV = (a, b) => { const m = a.map((v, i) => b[i] - v), T = m.indexOf(Math.min(...m)), h = T === 1 ? m[0] >= m[2] ? 0 : 2 : 1; return P => [[0, 1, 2].filter(i => i !== h).reduce((q, i) => q + P[i], 0) / 600, P[h] / 1200]; };
function szinezd(a, k) { a.color.set(G.szinKod(gyart, k)); const m = G.fas(gyart, k) ? tolgyKep() : null; if (a.map !== m) { a.map = m; a.needsUpdate = true; } }
function szinez() { szinezd(ANYAG.lap, 'korpusz'); szinezd(ANYAG.fiok, 'korpusz'); szinezd(ANYAG.front, 'fiok'); szinezd(GY.korpusz, 'korpusz'); szinezd(GY.fiok, 'fiok'); GY.hdf.color.copy(GY.korpusz.color); fogoA.color.set(G.szinKod(gyart, 'fogo')); frissit(); }

/* ---------- statikus testek ---------- */
const T = M.testek(), F = M.feluletek(T); M.atlasz(T, F);
const csop = new Map();
const kulcs = t => t.cab ? `c${t.cab}` : t.elem || t.tipus;
const csoport = k => { if (!csop.has(k)) { const g = new THREE.Group(); g.name = k; csop.set(k, g); szin.add(g); } return csop.get(k); };
{
  const gy = new Map();
  F.forEach(f => {
    const t = T[f.id], k = [kulcs(t), t.tipus, t.tamasz ? 1 : 0].join('|');
    if (!gy.has(k)) gy.set(k, { t, pos: [], nor: [], uv: [], lm: [], ix: [] });
    const g = gy.get(k), n0 = g.pos.length / 3, ruv = t.tipus === 'lap' && rostUV(t.a, t.b);
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const P = [0, 0, 0], N = [0, 0, 0]; P[f.ax] = f.sik; N[f.ax] = f.s; P[f.p] = a ? f.p1 : f.p0; P[f.q] = b ? f.q1 : f.q0;
      g.pos.push(...P.map(v => v * mm)); g.nor.push(...N); g.uv.push(...(ruv ? ruv(P) : [P[0] / 2400, P[2] / 2400]));
      const i = a * (f.nu - 1), j = b * (f.nv - 1);
      g.lm.push((f.x + (f.fordit ? j : i) + .5) / feny.w, (f.y + (f.fordit ? i : j) + .5) / feny.h);
    }
    g.ix.push(...(f.s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + n0));
  });
  for (const [k, g] of gy) {
    const b = new THREE.BufferGeometry(), at = (n, a, s) => b.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    at('position', g.pos, 3); at('normal', g.nor, 3); at('uv', g.uv, 2); at('lm', g.lm, 2); b.setIndex(g.ix);
    const m = new THREE.Mesh(b, ANYAG[g.t.tipus]); m.userData = { cab: g.t.cab, tamasz: g.t.tamasz };
    csoport(k.split('|')[0]).add(m);
  }
}
const elAnyag = new THREE.LineBasicMaterial({ color: '#8d867b', transparent: true, opacity: .55 });
const valAnyag = new THREE.LineBasicMaterial({ color: '#1f49d6' });
const elek = [];
{
  const gy = new Map();
  for (const t of T) {
    if (t.tipus !== 'lap') continue;
    const k = kulcs(t), a = t.a, b = t.b; if (!gy.has(k)) gy.set(k, []);
    const c = [...Array(8).keys()].map(i => [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]].map(v => v * mm));
    for (const [i, j] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) gy.get(k).push(...c[i], ...c[j]);
  }
  for (const [k, p] of gy) {
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), elAnyag);
    l.userData.el = k; elek.push(l); csoport(k).add(l);
  }
}
// falak metszett felső éle és a nyílások mögötti világos felület
{
  const g = csoport('fal'), sot = new THREE.MeshBasicMaterial({ color: '#4a453e', toneMapped: false });
  for (const t of T) if (t.tipus === 'fal') {
    const s = new THREE.Mesh(new THREE.PlaneGeometry((t.b[0] - t.a[0]) * mm, (t.b[2] - t.a[2]) * mm), sot);
    s.rotation.x = -Math.PI / 2; s.position.set((t.a[0] + t.b[0]) / 2 * mm, 2.841, (t.a[2] + t.b[2]) / 2 * mm); g.add(s);
  }
}
// Nyílászárók. Kívülről nézve (a fal mögül) nem takarhatnak, ezért olyankor rejtettek (lásd KINT).
const kilincsA = new THREE.MeshStandardMaterial({ color: '#c4c6c8', roughness: .4, metalness: .3 });   // a fürdőajtó kilincse: piros, ha egy fiók útban van
const nyit = { ablak: csoport('ablak'), erkely: csoport('erkely'), furdo: csoport('furdo'), bejarat: csoport('bejarat') }, fuggonyok = [];
{
  const feher = new THREE.MeshStandardMaterial({ color: '#f1f1ef', roughness: .45, envMapIntensity: 1.6 }), fem = new THREE.MeshStandardMaterial({ color: '#c4c6c8', roughness: .4, metalness: .3 });
  const fekete = new THREE.MeshStandardMaterial({ color: '#1a1a1b', roughness: .5 });
  const glad = new THREE.MeshStandardMaterial({ map: faKep, emissiveMap: faKep, emissive: '#ffffff', emissiveIntensity: .42, roughness: .62, envMapIntensity: 1.5 });   // a falnyílás nincs a fénytérképben, ezért saját derítést kap
  const gladF = new THREE.MeshStandardMaterial({ map: faKep, color: '#dde3ea', roughness: .62, envMapIntensity: 1.05 });   // a fürdő felőli, erősebben megvilágított falhoz
  const kintKep = vaszonKep(128, 512, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, '#e9f1f6'); r.addColorStop(.6, '#f3f5f4'); r.addColorStop(1, '#dfe2dd'); g.fillStyle = r; g.fillRect(0, 0, W, H); });
  const kint = new THREE.MeshBasicMaterial({ toneMapped: false, map: kintKep });
  const matt = new THREE.MeshStandardMaterial({ color: '#59605f', roughness: .32, envMapIntensity: 1.1 });       // savmart sötét üveg
  const tull = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, vertexColors: true });
  // helyi rendszer: u = szélesség, y = magasság, v = a szoba felé; a csoport forgatása teszi a falra
  const fal = (cs, u0, forgas, x, z) => { cs.position.set(x * mm, 0, z * mm); cs.rotation.y = forgas; return {
    lec: (u, w, y, h, v, d, m = feher) => { const t = new THREE.Mesh(new THREE.BoxGeometry(w * mm, h * mm, d * mm), m); t.position.set((u + w / 2) * mm, (y + h / 2) * mm, (v + d / 2) * mm); if (m === glad || m === gladF) { const k = t.geometry.attributes.uv; for (let i = 0; i < k.count; i++) k.setXY(i, k.getX(i) * w / 1024, k.getY(i) * h / 2110); } cs.add(t); return t; },
    lap: (u, w, y, h, v, m) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(w * mm, h * mm), m); t.position.set((u + w / 2) * mm, (y + h / 2) * mm, v * mm); cs.add(t); },
  }; };
  const keret = (f, u, w, y, h, s, v, d, m) => { f.lec(u, s, y, h, v, d, m); f.lec(u + w - s, s, y, h, v, d, m); f.lec(u + s, w - 2 * s, y, s, v, d, m); f.lec(u + s, w - 2 * s, y + h - s, s, v, d, m); };
  const fuggony = (cs, u0, u1, y1, v, sinM) => {               // áttetsző, hullámos függöny sínnel
    const K = Math.round((u1 - u0) / 14), pos = [], col = [], ix = [];
    for (let i = 0; i <= K; i++) { const u = u0 + (u1 - u0) * i / K, f = u / 34, d = Math.sin(f) * 15 + Math.sin(f * .37 + 1) * 5, s = .86 + .14 * Math.cos(f); for (const y of [25, y1]) { pos.push(u * mm, y * mm, (v + d * (y < 100 ? 1.15 : .8)) * mm); col.push(s, s, s); } if (i) { const n = i * 2; ix.push(n - 2, n, n - 1, n - 1, n, n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, tull); m.renderOrder = 3; cs.add(m); fuggonyok.push(m, sinM);
  };
  const szarny = (f, u, w, h, y) => { keret(f, u, w, y, h, 70, -80, 58); f.lap(u + 70, w - 140, y + 70, h - 140, -55, kint); };
  { const A = M.ABLAK, w = A.x1 - A.x0, f = fal(nyit.ablak, 0, 0, A.x0, 0);                     // 880-as ablak az 1. és a 9. szekrény között
    keret(f, 0, w, 0, A.y, 45, -95, 55); szarny(f, 35, w - 70, A.y - 70, 35);
    f.lec(w - 84, 26, 1010, 70, -22, 8, fem); f.lec(w - 78, 14, 930, 125, -14, 22, fem);
    fuggony(nyit.ablak, -130, w + 130, 2775, 38, f.lec(-160, w + 320, 2775, 55, 8, 58)); }      // a szekrények mögötti 70 mm-ben elfér
  { const A = M.ERKELY, w = A.z1 - A.z0, f = fal(nyit.erkely, 0, -Math.PI / 2, M.SZOBA.x, A.z0); // 1800-as kétszárnyú erkélyajtó
    keret(f, 0, w, 0, A.y, 45, -95, 55); szarny(f, 35, w / 2 - 35, A.y - 70, 35); szarny(f, w / 2, w / 2 - 35, A.y - 70, 35);
    f.lec(w / 2 + 22, 26, 1010, 70, -22, 8, fem); f.lec(w / 2 + 28, 14, 930, 125, -14, 22, fem);
    fuggony(nyit.erkely, -150, w + 150, 2775, 75, f.lec(-190, w + 380, 2775, 60, 20, 100)); }
  { const A = M.FURDO, w = A.z1 - A.z0, f = fal(nyit.furdo, 0, Math.PI / 2, 0, A.z1);            // fürdő: savmart üvegajtó, kilincs a tévéfal felől
    f.lec(-20, 65, 0, A.y + 20, -100, 112, gladF); f.lec(w - 45, 65, 0, A.y + 20, -100, 112, gladF); f.lec(45, w - 90, A.y - 45, 65, -100, 112, gladF);
    f.lec(48, w - 96, 8, A.y - 56, -30, 8, matt); const K = M.KILINCS, k0 = K.y - K.v / 2;
    f.lec(K.u0 - 16, 52, K.y - 26, 52, -22, 14, kilincsA); f.lec(K.u0, K.v, k0, K.v, -8, K.ki + 8, kilincsA); f.lec(K.u0, K.u1 - K.u0, k0, K.v, K.ki - K.v, K.v, kilincsA);
    for (const y of [200, 1800]) f.lec(w - 105, 60, y, 60, -22, 12, fem); }
  { const A = M.BEJARAT, w = A.x1 - A.x0, f = fal(nyit.bejarat, 0, Math.PI, A.x1, M.SZOBA.z);     // bejárat: Fehér Gladstone tölgy ajtó, mint a tolóajtó, fekete vasalat, zsanér az erkély felől
    f.lec(-20, 65, 0, A.y + 20, -100, 112, glad); f.lec(w - 45, 65, 0, A.y + 20, -100, 112, glad); f.lec(45, w - 90, A.y - 45, 65, -100, 112, glad);
    f.lec(40, w - 80, 8, A.y - 48, -36, 40, glad); for (const y of [220, 1030, 1800]) f.lec(30, 18, y, 90, 2, 12, fekete);
    f.lec(w - 125, 50, 1010, 50, 4, 9, fekete); f.lec(w - 215, 130, 1027, 16, 28, 16, fekete); f.lec(w - 108, 16, 1027, 16, 10, 34, fekete); f.lec(w - 125, 50, 930, 50, 4, 9, fekete); }
}
const KINT = { ablak: p => p.z < 0, ablakfal: p => p.z < 0, erkely: p => p.x > 5.15, erkelyfal: p => p.x > 5.15, furdo: p => p.x < 0, bejarat: p => p.z > 3 };
// hálószobabútorok a fotók szerint: fekete ágy, két éjjeliszekrény, fali tévé
const halo = new THREE.Group(); szin.add(halo);
{
  const H = M.HALO, faKep2 = vaszonKep(512, 512, (g, W, S) => {   // feketésbarna furnér finom erezettel
    g.fillStyle = '#2b2725'; g.fillRect(0, 0, W, S);
    for (let i = 0; i < 1500; i++) { g.fillStyle = vel() > .5 ? `rgba(92,80,72,${vel() * .16})` : `rgba(8,6,6,${vel() * .25})`; g.fillRect(vel() * W, vel() * S, 30 + vel() * 160, .8 + vel()); }
  });
  faKep2.wrapS = faKep2.wrapT = THREE.RepeatWrapping;
  const fek = new THREE.MeshStandardMaterial({ map: faKep2, roughness: .55, envMapIntensity: 1.2 }), res = new THREE.MeshStandardMaterial({ color: '#0d0b0b', roughness: .9 });
  const doboz = (x0, x1, y0, y1, z0, z1, a = fek) => { const m = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) * mm, (y1 - y0) * mm, (z1 - z0) * mm), a); m.position.set((x0 + x1) / 2 * mm, (y0 + y1) / 2 * mm, (z0 + z1) / 2 * mm); halo.add(m); return m; };
  const arnyek = (w, h, x, y, z, fal, e = .5) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3 * mm, h * 1.3 * mm), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: vaszonKep(256, 256, (g, W, S) => { g.filter = 'blur(14px)'; g.fillStyle = `rgba(30,24,20,${e})`; g.fillRect(W * .115, S * .115, W * .77, S * .77); }) }));
    if (fal) m.rotation.y = Math.PI; else m.rotation.x = -Math.PI / 2; m.position.set(x * mm, y * mm, z * mm); halo.add(m);
  };
  // ágy: fejvég és lábvég a padlóig, köztük oldallap széles peremmel
  const { x0, x1, z1, fej, lab } = H.agy, ko = (x0 + x1) / 2;
  doboz(x0, x1, 0, fej, 5, 50); doboz(x0, x1, 0, lab, z1 - 45, z1);
  for (const [a, b] of [[x0, x0 + 80], [x1 - 80, x1]]) doboz(a, b, lab - 38, lab, 50, z1 - 45);
  for (const [a, b] of [[x0 + 12, x0 + 40], [x1 - 40, x1 - 12]]) doboz(a, b, H.agy.alj, lab - 38, 50, z1 - 45);
  arnyek(x1 - x0, z1, ko, 4, z1 / 2, false, .62);
  // puha testek: lekerekített, enyhén hullámos felület
  const puha = (w, h, d, n, r, hull, seed, a) => {
    const g = new THREE.BoxGeometry(w * mm, h * mm, d * mm, n, 8, n), p = g.attributes.position, W = w / 2 * mm, Q = h / 2 * mm, D = d / 2 * mm;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = Math.abs(x / W), v = Math.abs(z / D), e = Math.min(1, (1 - u) / r[0]), f = Math.min(1, (1 - v) / r[0]);
      const s = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)) * Math.sqrt(Math.max(0, 1 - (1 - f) ** 2)); y *= r[1] + (1 - r[1]) * s;
      const t = Math.abs(p.getY(i) / Q); x *= 1 - r[2] * t * t; z *= 1 - r[2] * t * t;
      y += hull * mm * s * (Math.sin(x * 9 + seed) * Math.sin(z * 7 + seed * 1.7) + .5 * Math.sin(x * 21 + z * 13 + seed)); p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, a); halo.add(m); return m;
  };
  const szov = (sz, kep) => new THREE.MeshStandardMaterial({ color: sz, map: kep || null, roughness: .95, envMapIntensity: .55 });
  const matrac = puha(1600, 210, 1980, 24, [.05, .82, .012], 0, 1, szov('#d9d5dc')); matrac.position.set(ko * mm, .385, 1.047);
  const csik = vaszonKep(1024, 1024, (g, W, S) => {
    g.fillStyle = '#f1eee8'; g.fillRect(0, 0, W, S);
    for (const [y, h, sz] of [[90, 80, '#b3a892'], [185, 34, '#d5dcda'], [330, 60, '#d5dcda'], [415, 96, '#b3a892'], [560, 22, '#6b6a66'], [660, 70, '#d5dcda'], [760, 90, '#b3a892'], [880, 40, '#d5dcda']]) { g.fillStyle = sz; g.fillRect(0, y, W, h); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,80,70,${vel() * .05})`; g.fillRect(vel() * W, vel() * S, 1 + vel() * 3, 1); }
  });
  const pap = puha(1720, 130, 1420, 60, [.12, .3, .02], 7, 2.3, szov('#ffffff', csik)); pap.position.set(ko * mm, .52, 1.32);
  for (const [i, dx] of [-400, 400].entries()) { const p = puha(690, 170, 480, 26, [.55, .16, .04], 5, i * 2 + 1, szov('#e4dccf')); p.position.set((ko + dx) * mm, .572, .33); p.rotation.x = .2; p.rotation.y = i ? -.03 : .04; }
  // éjjeliszekrények: vastag fedlap, két fogantyú nélküli fiók
  for (const [a, b] of H.szekrenyek) {
    const { m, y } = H.sz;
    doboz(a, b, y - 32, y, 5, m); doboz(a + 8, a + 26, 0, y - 32, 5, m - 20); doboz(b - 26, b - 8, 0, y - 32, 5, m - 20); doboz(a + 26, b - 26, 40, y - 32, 5, m - 26, res);
    doboz(a + 8, b - 8, 292, y - 58, m - 20, m - 2); doboz(a + 8, b - 8, 48, 276, m - 20, m - 2);
    arnyek(b - a, m, (a + b) / 2, 5, m / 2, false, .55);
  }
  // vászonkép pipacsokkal (saját rajz)
  const pip = vaszonKep(1180, 780, (g, W, S) => {
    const r = g.createLinearGradient(0, 0, 0, S); r.addColorStop(0, '#a9cfdc'); r.addColorStop(.55, '#c8d9d6'); r.addColorStop(1, '#d98a86'); g.fillStyle = r; g.fillRect(0, 0, W, S);
    const virag = (x, y, m, el, a) => { g.save(); g.globalAlpha = a; g.filter = el ? `blur(${el}px)` : 'none'; g.strokeStyle = '#3d3a2c'; g.lineWidth = m * .035; g.beginPath(); g.moveTo(x, y + m * .3); g.quadraticCurveTo(x - m * .12, y + m, x - m * .22, S + 20); g.stroke();
      for (const [dx, dy, rx, ry, f, sz] of [[-.24, .02, .34, .42, -.35, '#b51f2b'], [.26, .03, .34, .4, .4, '#c22a34'], [0, .1, .42, .36, 0, '#d8434a'], [-.1, -.12, .3, .26, .2, '#e2585c'], [.17, -.08, .26, .24, -.3, '#cf333d']]) { const q = g.createRadialGradient(x + dx * m, y + (dy + .15) * m, m * .04, x + dx * m, y + dy * m, m * .5); q.addColorStop(0, '#8d1420'); q.addColorStop(.35, sz); q.addColorStop(1, '#e8666a'); g.fillStyle = q; g.beginPath(); g.ellipse(x + dx * m, y + dy * m, rx * m, ry * m, f, 0, 7); g.fill(); }
      g.restore(); };
    for (let i = 0; i < 16; i++) virag(vel() * W, S * (.45 + vel() * .5), 90 + vel() * 130, 16, .6);
    virag(250, 210, 330, 0, 1); virag(690, 120, 260, 0, 1); virag(960, 400, 280, 0, 1); virag(520, 560, 170, 5, .9);
  });
  const K = H.kep, vaszonM = new THREE.MeshStandardMaterial({ map: pip, roughness: .8, envMapIntensity: .8 });
  doboz(ko - K.w / 2, ko + K.w / 2, K.y - K.h / 2, K.y + K.h / 2, 3, 28, vaszonM);
  // tévé a bejárat melletti falon, az ággyal szemben
  const t = H.tv, Z = M.SZOBA.z - t.res, kav = new THREE.MeshStandardMaterial({ color: '#131314', roughness: .4 });
  doboz(t.x - t.w / 2, t.x + t.w / 2, t.y - t.h / 2, t.y + t.h / 2, Z - t.v + 25, Z - t.v + 45, kav); doboz(t.x - t.w * .36, t.x + t.w * .36, t.y - t.h * .4, t.y + t.h * .2, Z - t.v + 45, Z, kav); doboz(t.x - 100, t.x + 100, t.y - 100, t.y + 100, Z, M.SZOBA.z, kav);
  const kepe = new THREE.Mesh(new THREE.PlaneGeometry((t.w - 14) * mm, (t.h - 18) * mm), new THREE.MeshBasicMaterial({ toneMapped: false, map: vaszonKep(960, 540, (g, W, S) => { const r = g.createLinearGradient(0, 0, W, S); r.addColorStop(0, '#2d3238'); r.addColorStop(.45, '#17191c'); r.addColorStop(1, '#0c0d0f'); g.fillStyle = r; g.fillRect(0, 0, W, S); }) }));
  kepe.rotation.y = Math.PI; kepe.position.set(t.x * mm, (t.y + 2) * mm, (Z - t.v + 24) * mm); halo.add(kepe);
  arnyek(t.w, t.h, t.x, t.y - 25, M.SZOBA.z - 2, true, .4);
}

/* ---------- akusztikus falpanel (külön burkolati réteg) ---------- */
const panelM = { ...M.PANEL };
try { const t = mentett.panel; for (const k in panelM) if (Number.isFinite(t?.[k])) panelM[k] = Math.min(M.PANEL_HAT[k][1], Math.max(M.PANEL_HAT[k][0], t[k])); } catch { /* nincs mentett érték */ }
if (panelM.filc > panelM.vastag - 1) Object.assign(panelM, M.PANEL);
const panelHalo = new THREE.Mesh(new THREE.BufferGeometry(), ANYAG.panel); csoport('akusztika').add(panelHalo);
let panelAdat;
{ // a panel a mögötte lévő lap előre számolt fényét kapja
  const lapja = jo => F.filter(f => jo(T[f.id], f) && f.ax === 0 && f.s > 0 && f.sik === M.ATJARO.x1).sort((a, b) => (b.p1 - b.p0) * (b.q1 - b.q0) - (a.p1 - a.p0) * (a.q1 - a.q0))[0];
  const L = { hatfal: lapja(t => t.elem === 'hatfal'), athidalo: lapja(t => t.elem === 'athidalo'), also5: lapja((t, f) => t.cab === 5 && f.p1 < 1404), felso5: lapja((t, f) => t.cab === 5 && f.p0 > 1404) }, fog = (v, a, b) => Math.min(b, Math.max(a, v));
  const fenyUV = (f, y, z) => {
    const i = (fog(y, f.p0, f.p1) - f.p0) / (f.p1 - f.p0) * (f.nu - 1), j = (fog(z, f.q0, f.q1) - f.q0) / (f.q1 - f.q0) * (f.nv - 1);
    return [(f.x + (f.fordit ? j : i) + .5) / feny.w, (f.y + (f.fordit ? i : j) + .5) / feny.h];
  };
  panelHalo.userData.epit = () => {
    panelAdat = M.panel(panelM);
    const pos = [], nor = [], lm = [], col = [], ix = [], xf = M.ATJARO.x1 + panelM.filc;
    // az 5. szekrény oldalán két korpusz fénye van: ott két darabból áll a felület, látható illesztés nélkül
    const reszek = panelAdat.elemek.flatMap(e => e.a[2] < M.ATJARO.z1 - .01 ? [{ ...e, f: e.a[1] ? L.athidalo : L.hatfal }]
      : [{ ...e, b: [e.b[0], 1404, e.b[2]], f: L.also5 }, { ...e, a: [e.a[0], 1404, e.a[2]], f: L.felso5 }]);
    for (const e of reszek) for (const [ax, s] of [[0, 1], [2, 1], [2, -1], [1, 1], [1, -1]]) {
      const p = (ax + 1) % 3, q = (ax + 2) % 3, n0 = pos.length / 3;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const P = [0, 0, 0], N = [0, 0, 0]; P[ax] = s > 0 ? e.b[ax] : e.a[ax]; N[ax] = s; P[p] = a ? e.b[p] : e.a[p]; P[q] = b ? e.b[q] : e.a[q];
        pos.push(...P.map(v => v * mm)); nor.push(...N); lm.push(...fenyUV(e.f, P[1], P[2]));
        const v = e.tipus === 'filc' ? .012 : ax === 0 ? .9 : P[0] > xf + .01 ? .5 : .12;   // a lamellák oldala a filc felé sötétedik
        col.push(v, v, v);
      }
      ix.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + n0));
    }
    const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('lm', lm, 2); at('uv', lm, 2); g.setIndex(ix);
    panelHalo.geometry.dispose(); panelHalo.geometry = g; csoport('ajto').position.x = (M.ATJARO.x1 + panelM.vastag) * mm; frissit();
  };
  panelHalo.userData.feny = (y, z) => fenyUV(L.hatfal, y, z);
  panelHalo.userData.epit();
}

/* ---------- tolóajtó (külön réteg a panel előtt) ---------- */
const AJ = M.ajto(), szarnyak = [], ajtoCs = csoport('ajto');
{
  // dobozok egy hálóba; a faerezet a hosszabbik irányban fut
  const faHalo = (dobozok, eltol) => {
    const pos = [], nor = [], uv = [], lm = [], col = [], ix = [], vonal = [];
    dobozok.forEach((e, n) => {
      const fekvo = e.b[2] - e.a[2] > e.b[1] - e.a[1], o = eltol + n * 137;
      for (const ax of [0, 1, 2]) for (const s of [1, -1]) {
        const p = (ax + 1) % 3, q = (ax + 2) % 3, n0 = pos.length / 3;
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const P = [0, 0, 0], N = [0, 0, 0]; P[ax] = s > 0 ? e.b[ax] : e.a[ax]; N[ax] = s; P[p] = a ? e.b[p] : e.a[p]; P[q] = b ? e.b[q] : e.a[q];
          const hossz = fekvo ? P[2] : P[1], ker = (fekvo ? P[1] : P[2]) + P[0];
          pos.push(...P.map(v => v * mm)); nor.push(...N); uv.push((ker + o) / 1024, hossz / 2110); lm.push(...panelHalo.userData.feny(P[1], Math.min(P[2], 1700)));
          const v = ax === 0 ? 1 : ax === 1 ? (s > 0 ? 1.05 : .5) : .78; col.push(v, v, v);
        }
        ix.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + n0));
      }
      const c = [...Array(8).keys()].map(i => [i & 1 ? e.b[0] : e.a[0], i & 2 ? e.b[1] : e.a[1], i & 4 ? e.b[2] : e.a[2]].map(v => v * mm));
      for (const [i, j] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) vonal.push(...c[i], ...c[j]);
    });
    const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    at('position', pos, 3); at('normal', nor, 3); at('uv', uv, 2); at('lm', lm, 2); at('color', col, 3); g.setIndex(ix);
    const m = new THREE.Mesh(g, ANYAG.fa), l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(vonal, 3)), elAnyag);
    l.userData.el = 'ajto'; elek.push(l); m.add(l); m.userData.ajto = true; return m;
  };
  const doboz = (e, a) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...e.b.map((v, i) => (v - e.a[i]) * mm)), a); m.position.set(...e.b.map((v, i) => (v + e.a[i]) / 2 * mm)); return m; };
  const fem = new THREE.MeshStandardMaterial({ color: '#b9b8b6', roughness: .5, metalness: .1 }), mely = new THREE.MeshStandardMaterial({ color: '#77767a', roughness: .7, metalness: .1 }), fekete = new THREE.MeshBasicMaterial({ color: '#15130f' });
  const arnyA = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: vaszonKep(8, 128, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(30,20,10,.42)'); g.addColorStop(.35, 'rgba(30,20,10,.14)'); g.addColorStop(1, 'rgba(30,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }) });
  const arny = (x, z0, z1, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry((z1 - z0) * mm, h * mm), arnyA); m.rotation.y = Math.PI / 2; m.position.set(x * mm, (M.AJTO.doboz.y0 - h / 2) * mm, (z0 + z1) / 2 * mm); return m; };
  const ovalis = (w, h) => { const r = w / 2 * mm, k = (h - w) / 2 * mm, s = new THREE.Shape(); s.absarc(0, k, r, 0, Math.PI); s.absarc(0, -k, r, Math.PI, Math.PI * 2); s.closePath(); return new THREE.ShapeGeometry(s, 24); };
  const fg = M.AJTO.fogo;
  AJ.szarnyak.forEach((e, i) => {
    const m = faHalo([e], 60 + i * 470), z = AJ.kozep + e.ir * fg.szel;
    for (const s of [1, -1]) for (const [w, h, a, d] of [[fg.w, fg.h, fem, 1.2], [fg.w - 16, fg.h - 16, mely, 1.8]]) {   // süllyesztett ovális fogantyú mindkét oldalon
      const f = new THREE.Mesh(ovalis(w, h), a); f.rotation.y = s * Math.PI / 2; f.position.set((s > 0 ? AJ.x1 + d : AJ.x0 - d) * mm, fg.y * mm, z * mm); m.add(f);
    }
    if (!i) m.add(doboz({ a: [AJ.x0 - .6, e.a[1], AJ.kozep - 3], b: [AJ.x1 + .6, e.b[1], AJ.kozep + .5] }, fekete));      // tömítés a két szárny között
    m.add(arny(AJ.x1 + .8, e.a[2], e.b[2], 130)); ajtoCs.add(m); szarnyak.push({ m, ir: e.ir });
  });
  ajtoCs.add(faHalo(AJ.fix, 300), doboz(AJ.sin, mely), arny(1, AJ.doboz[0], M.ATJARO.z0 - M.AJTO.keret, 220), arny(1, M.ATJARO.z1 + M.AJTO.keret, AJ.doboz[1], 220));
}
let ajtoT = 0, ajtoMozgas = null;
function ajtoAllas(t) { ajtoT = t; for (const s of szarnyak) s.m.position.z = s.ir * AJ.ut * t * mm; frissit(); }

/* ---------- spotlámpák ---------- */
const lencse = new THREE.MeshBasicMaterial({ toneMapped: false }), feny2 = [];
{
  const keret = new THREE.MeshStandardMaterial({ color: '#d8d6d2', roughness: .35, metalness: .6 });
  const hk = vaszonKep(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,214,.9)'); g.addColorStop(.25, 'rgba(255,236,205,.28)'); g.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const ha = new THREE.SpriteMaterial({ map: hk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, toneMapped: false });
  const gy = new THREE.RingGeometry(.025, .033, 40), le = new THREE.CircleGeometry(.025, 32);
  for (const c of M.SZEKRENYEK) for (const s of M.spotok(c)) {
    const g = csoport('c' + c.n), p = v3(s);
    const k = new THREE.Mesh(gy, keret), l = new THREE.Mesh(le, lencse), h = new THREE.Sprite(ha);
    for (const m of [k, l]) { m.rotation.x = Math.PI / 2; m.position.copy(p); m.position.y -= .0015; g.add(m); }
    h.position.copy(p); h.position.y -= .012; h.scale.setScalar(.22); g.add(h); feny2.push(h);
  }
}

/* ---------- ruhalift ---------- */
const felgomb = new THREE.HemisphereLight('#ffffff', '#b9a68c', 1); szin.add(felgomb);
const liftFeny = [], lift = {};
const acel = new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: .28, metalness: .95 });
const sotet = new THREE.MeshStandardMaterial({ color: '#6d7276', roughness: .5, metalness: .4 });
const rud = (r, h, a) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), a);
function ruhaGeo(hossz, fel, seed) {                          // vállfán lógó ruha, mm -> m
  const R = 44, K = 56, pos = [], ix = [];
  for (let j = 0; j <= R; j++) {
    const t = j / R, y = -92 - t * (hossz - 92), vall = Math.min(1, t * hossz / 95);
    const w = 42 + (fel - 42) * Math.sin(vall * Math.PI / 2) - 14 * Math.max(0, t - .12) + 10 * t, d = 15 + 9 * Math.sin(Math.min(1, t * 6) * Math.PI / 2) + 5 * t;
    for (let i = 0; i <= K; i++) {
      const a = i / K * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), red = Math.min(1, t * 2.4);
      const f = Math.sin(c * 11 + seed) * 5 * red + Math.sin(c * 23 + seed * 2.3 + t * 3) * 2.4 * red;
      pos.push((Math.sign(s) * Math.abs(s) ** .7 * d + f * (Math.abs(s) > .05 ? 1 : .6)) * mm, y * mm, Math.sign(c) * Math.abs(c) ** .85 * w * mm);
    }
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + K + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const SZINEK = ['#e9e4da', '#39465c', '#b79f7e', '#8b9294', '#5c5147', '#c9beb0', '#6f7c6c', '#2f2f33'];
for (const c of M.SZEKRENYEK.filter(c => c.lift)) {
  const g = new THREE.Group(), L = M.LIFT;                      // helyi: x = szélesség, y = magasság, z = mélység hátulról
  if (c.dir === '+x') { g.rotation.y = Math.PI / 2; g.position.set(c.hat * mm, 0, (c.kezd + c.w) * mm); }
  else { g.rotation.y = Math.PI; g.position.set((c.kezd + c.w) * mm, 0, c.hat * mm); }
  const karok = [];
  for (const o of [0, 1]) {
    const haz = new THREE.Mesh(new THREE.BoxGeometry(.034, .1185, .0508), sotet);
    haz.position.set((o ? c.w - 35 : 35) * mm, L.forgasY * mm, L.forgas * mm); g.add(haz);
    const kar = new THREE.Group(); kar.position.set((o ? c.w - 60 : 60) * mm, L.forgasY * mm, L.forgas * mm);
    const ko = rud(.0095, .56, acel); ko.position.y = .28;
    const be = rud(.0065, .5, acel), cs = rud(.012, .03, sotet); cs.rotation.z = Math.PI / 2;
    kar.add(ko, be, cs); kar.userData.be = be; g.add(kar); karok.push(kar);
  }
  const vegG = new THREE.Group(); g.add(vegG);
  const fr = rud(.0125, (c.w - 112) * mm, acel); fr.rotation.z = Math.PI / 2; fr.position.x = c.w / 2 * mm; vegG.add(fr);
  const ruhak = new THREE.Group(); vegG.add(ruhak);
  SZINEK.forEach((sz, i) => {
    const r = new THREE.Group(); r.position.x = (150 + i * 100 + (vel() - .5) * 24) * mm;
    const hossz = [780, 1000, 760, 980, 1000, 740, 860, 1000][(i + c.n * 3) % 8];
    r.add(new THREE.Mesh(ruhaGeo(hossz, 186, i * 1.7 + c.n), new THREE.MeshStandardMaterial({ color: SZINEK[(i + c.n * 3) % 8], roughness: .92, side: THREE.DoubleSide, envMapIntensity: .35 })));
    const ho = new THREE.Mesh(new THREE.TorusGeometry(.0155, .0016, 8, 24, Math.PI * 1.35), acel); ho.rotation.set(0, Math.PI / 2, 0); ho.rotation.z = -.35; r.add(ho);
    const nyak = rud(.0016, .062, acel); nyak.position.y = -.046; r.add(nyak);
    const va = new THREE.Mesh(new THREE.CapsuleGeometry(.007, .36, 6, 12), new THREE.MeshStandardMaterial({ color: '#b98f5f', roughness: .6 })); va.rotation.x = Math.PI / 2; va.position.y = -.1; va.scale.set(1, .8, 1); r.add(va);
    ruhak.add(r);
  });
  const arny = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .75), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: vaszonKep(256, 160, (x, W, H) => { x.filter = 'blur(20px)'; x.fillStyle = 'rgba(35,25,15,.6)'; x.fillRect(48, 50, W - 96, H - 100); }) }));
  arny.rotation.x = -Math.PI / 2; arny.position.set(c.w / 2 * mm, .003, (c.d + 410) * mm); g.add(arny);
  for (const t of [.25, .75]) {
    const s = new THREE.SpotLight('#ffe3bd', 0, 5, 1.1, .8, 2), p = v3(M.hely(c, c.w * t, c.d + 75, 2720));
    s.position.copy(p); s.target.position.set(p.x, 0, p.z); szin.add(s, s.target); liftFeny.push(s);
  }
  csoport('c' + c.n).add(g);
  lift[c.n] = { c, karok, vegG, ruhak, arny, t: 0 };
}
function liftAllas(l, t) {
  const L = M.LIFT, dz = l.c.d + L.nyitottKi - L.forgas, dy = L.nyitottY - L.forgasY;
  const veg = Math.atan2(dy, dz), h1 = Math.hypot(dz, dy);
  const s = t * t * (3 - 2 * t), al = Math.PI / 2 + (veg - Math.PI / 2) * t, h = L.zartHossz + (h1 - L.zartHossz) * s;
  for (const k of l.karok) { k.rotation.x = Math.PI / 2 - al; k.userData.be.position.y = (h - 250) * mm; }
  l.vegG.position.set(0, (L.forgasY + h * Math.sin(al)) * mm, (L.forgas + h * Math.cos(al)) * mm);
  l.arny.material.opacity = t; l.arny.visible = t > .02 && all.ruha && !all.lathato && !all.egyedul; l.t = t; frissit();
}
Object.values(lift).forEach(l => liftAllas(l, 0));

/* ---------- gyártási beállítások és fiókok ---------- */
const FIOKV = 2;                                                     // a fiókkiosztás változata: a korábbi mentésben még a 2. szekrényben voltak a fiókok, azt az új alapkiosztás váltja
const gyart = { fv: FIOKV, el: G.ALAP.el, fiok: structuredClone(G.ALAP.fiok), fogo: 'nincs', szin: { korpusz: 'fehér', fiok: 'korpusz', fogo: 'fekete' } };
try {
  const m = mentett.gyart; if ([.4, 1, 2].includes(m?.el)) gyart.el = m.el;
  if (m?.fiok && m.fv === FIOKV) { gyart.fiok = {}; for (const c of M.SZEKRENYEK) if (Array.isArray(m.fiok[c.n])) gyart.fiok[c.n] = Array.from({ length: G.rekesz(c) }, (_, i) => m.fiok[c.n][i] ? 1 : 0); }
  if (Object.hasOwn(G.FOGOK, m?.fogo ?? '')) gyart.fogo = m.fogo;
  for (const k in gyart.szin) { const v = m?.szin?.[k]; if (typeof v === 'string' && (/^#[0-9a-f]{6}$/i.test(v) || Object.hasOwn(G.SZIN[k], v) || k === 'fiok' && v === 'korpusz')) gyart.szin[k] = v; }
} catch { /* hibás mentésnél az alapérték marad */ }
function rostra(g) {                                               // dobozgeometria rost szerinti UV-je
  g.computeBoundingBox(); const { min, max } = g.boundingBox, f = rostUV(min.toArray().map(v => v / mm), max.toArray().map(v => v / mm)), p = g.attributes.position, L = [];
  for (let i = 0; i < p.count; i++) L.push(...f([p.getX(i) / mm, p.getY(i) / mm, p.getZ(i) / mm])); g.setAttribute('uv', new THREE.Float32BufferAttribute(L, 2)); return g;
}
// a választott fogantyú, a közepe az előlap síkjában lévő nullpontban, kifelé a +z
function fogantyu() {
  const f = G.FOGOK[gyart.fogo]; if (!f.h) return null; const g = new THREE.Group(), ad = (geo, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, fogoA); m.position.set(x * mm, y * mm, z * mm); m.rotation.set(rx, 0, rz); g.add(m); };
  if (gyart.fogo === 'gomb') { ad(new THREE.CylinderGeometry(.006, .006, f.ki * mm, 16), 0, 0, f.ki / 2, Math.PI / 2); ad(new THREE.CylinderGeometry(f.h / 2 * mm, f.h / 2 * mm, .01, 32), 0, 0, f.ki - 5, Math.PI / 2); }
  else if (gyart.fogo === 'szeles') { ad(new THREE.BoxGeometry(f.h * mm, f.sz * mm, .005), 0, 0, f.ki - 2.5); for (const o of [-1, 1]) ad(new THREE.BoxGeometry(.008, f.sz * mm, f.ki * mm), o * (f.h / 2 - 4), 0, f.ki / 2); }
  else { ad(new THREE.CylinderGeometry(f.sz / 2 * mm, f.sz / 2 * mm, f.h * mm, 20), 0, 0, f.ki - f.sz / 2, 0, Math.PI / 2); for (const o of [-1, 1]) ad(new THREE.CylinderGeometry(.0035, .0035, f.ki * mm, 12), o * (f.h / 2 - 16), 0, f.ki / 2 - 1, Math.PI / 2); }
  return g;
}
// A fiókok nincsenek a testek() között, ezért a fénytérkép marad: az előlap a mellette álló oldallapél sütött fényét kapja.
let fiok = []; const fiokCs = new Map(), fiokMozgas = new Map();
function fiokEpit(c) {
  const V = M.V, regi = new Map(fiok.filter(f => f.n === c.n).map(f => [f.kod, f.cel])); let cs = fiokCs.get(c.n);
  if (cs) { cs.traverse(o => { o.geometry?.dispose(); const i = elek.indexOf(o); if (i >= 0) elek.splice(i, 1); }); cs.clear(); }
  else {
    cs = new THREE.Group(); fiokCs.set(c.n, cs); csoport('c' + c.n).add(cs);                      // helyi: x szélesség, y magasság, z mélység hátulról
    if (c.dir === '+x') { cs.rotation.y = Math.PI / 2; cs.position.set(c.hat * mm, 0, (c.kezd + c.w) * mm); }
    else if (c.dir === '-x') { cs.rotation.y = -Math.PI / 2; cs.position.set(c.hat * mm, 0, c.kezd * mm); }
    else { cs.rotation.y = Math.PI; cs.position.set((c.kezd + c.w) * mm, 0, c.hat * mm); }
  }
  fiok = fiok.filter(f => f.n !== c.n); for (const k of fiokMozgas.keys()) if (k.n === c.n) fiokMozgas.delete(k);
  const el = M.elore(c), ax = el[0] ? 0 : 2, U = u => c.dir === '-x' ? u : c.w - u;
  const fel = [0, c.w - V].map(u => F.filter(f => { const t = T[f.id]; return t.cab === c.n && t.nev === 'Alsó korpusz oldallap' && Math.abs(t.a[2 - ax] - c.kezd - u) < .5 && f.ax === ax && f.s === el[ax]; }).sort((a, b) => (b.p1 - b.p0) * (b.q1 - b.q0) - (a.p1 - a.p0) * (a.q1 - a.q0))[0]);
  const fenyt = (g, f, y0) => {
    const p = g.attributes.position, L = [], yp = f.p === 1, n = yp ? f.nu : f.nv, h = yp ? [f.p0, f.p1] : [f.q0, f.q1];
    for (let i = 0; i < p.count; i++) { const j = Math.min(1, Math.max(0, (y0 + p.getY(i) / mm - h[0]) / (h[1] - h[0]))) * (n - 1), k = ((yp ? f.nv : f.nu) - 1) / 2, [a, b] = yp ? [j, k] : [k, j]; L.push((f.x + (f.fordit ? b : a) + .5) / feny.w, (f.y + (f.fordit ? a : b) + .5) / feny.h); }
    g.setAttribute('lm', new THREE.Float32BufferAttribute(L, 2)); return g;
  };
  // A fióknak nincs saját sütött fénye: lapirány, mélység és sarokközelség szerint árnyaljuk, hogy az oldala és a belseje elváljon
  const arnyal = (g, m, D) => {
    const p = g.attributes.position, n = g.attributes.normal, L = [], sm = (v, h) => { v = Math.min(1, Math.max(0, v / h)); return v * v * (3 - 2 * v); };
    const u0 = Math.min(U(D.u0), U(D.u0 + D.w)), m1 = D.m0 + D.hossz;
    for (let i = 0; i < p.count; i++) {
      const x = (p.getX(i) + m.x) / mm - u0, y = (p.getY(i) + m.y) / mm - D.y0, z = (p.getZ(i) + m.z) / mm, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), h = y / D.h; let t = 1;
      if (ny > .5) t = y > 20 ? 1 : .46 + .2 * sm(Math.min(x, D.w - x, z - D.m0, m1 - z), 130);                                  // felső él, illetve a fiók feneke
      else if (ny < -.5) t = .45;
      else if (Math.abs(nx) > .5) t = nx * (x - D.w / 2) > 0 ? .6 + .1 * h + .08 * sm(m1 - z, 120) : .5 + .2 * h;                  // kívül, illetve belül
      else if (nz * (z - (D.m0 + m1) / 2) < 0) t = .56 + .2 * h; else if (nz < 0) t = .6;
      t **= 1.8; L.push(t, t * .985, t * .96);                  // a képernyőre alakítás a világos tónusokat összenyomja, ezért erősebb
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(L, 3));
  };
  for (const f of G.fiokok(c, gyart)) {
    const g = new THREE.Group(), { elo: E, doboz: D } = f, kod = f.sor * 2 + f.o, adat = { n: c.n, kod, g, t: 0, cel: regi.get(kod) || 0, ut: (D.hossz - 30) * mm }; cs.add(g);
    const lap = (u0, u1, y0, y1, m0, m1, anyag = ANYAG.fiok) => {
      const m = new THREE.Mesh(fenyt(new THREE.BoxGeometry((u1 - u0) * mm, (y1 - y0) * mm, (m1 - m0) * mm, 6, 4, 8), fel[f.o], (y0 + y1) / 2), anyag);
      m.position.set((U(u0) + U(u1)) / 2 * mm, (y0 + y1) / 2 * mm, (m0 + m1) / 2 * mm); m.userData = { cab: c.n, fiok: adat }; arnyal(m.geometry, m.position, D); rostra(m.geometry); g.add(m);
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), elAnyag); l.position.copy(m.position); l.userData.el = 'c' + c.n; elek.push(l); g.add(l);
    };
    lap(E.u0, E.u0 + E.w, E.y0, E.y1, c.d - V, c.d, ANYAG.front); { const h = fogantyu(); if (h) { h.position.set(U(E.u0 + E.w / 2) * mm, (E.y1 - G.FOGO_Y) * mm, c.d * mm); h.traverse(o => { o.userData = { cab: c.n, fiok: adat }; }); g.add(h); } } const u1 = D.u0 + D.w, y1 = D.y0 + D.h, m1 = D.m0 + D.hossz;
    lap(D.u0, D.u0 + V, D.y0, y1, D.m0, m1); lap(u1 - V, u1, D.y0, y1, D.m0, m1); lap(D.u0 + V, u1 - V, D.y0, y1, D.m0, D.m0 + V); lap(D.u0 + V, u1 - V, D.y0, D.y0 + V, D.m0 + V, m1);
    for (const u of [D.u0 - 6, u1 + 6]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.01, .045, D.hossz * mm), acel); s.position.set(U(u) * mm, (f.polc + G.FIOK.sinY) * mm, (D.m0 + D.hossz / 2) * mm); g.add(s); }
    fiok.push(adat); fiokAllas(adat, adat.cel);
  }
  if (c.n === 2) { const rossz = G.kilincsUt(gyart).utkozik.length; kilincsA.color.set(rossz ? '#e01b1b' : '#c4c6c8'); kilincsA.emissive.set(rossz ? '#8a0000' : '#000000'); kilincsA.metalness = rossz ? 0 : .3; }
}
function fiokAllas(f, t) { f.t = t; f.g.position.z = t * f.ut; frissit(); }
function fiokra(L, v) {
  for (const f of L) { f.cel = v ?? +!f.cel; if (lassu) fiokAllas(f, f.cel); else fiokMozgas.set(f, { a: f.t, b: f.cel, k: performance.now() }); }
  $$('#fiok-allas button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === +fiok.some(f => f.cel))); frissit(); adatlap();
}
M.SZEKRENYEK.forEach(fiokEpit);

/* ---------- gyártási nézet: egy korpusz vagy fiók szétszedve, saját jelenetben (a sütött fénytől független) ---------- */
const gySz = new THREE.Scene(), gyG = new THREE.Group(); gySz.background = new THREE.Color('#ddd8d0'); gySz.environment = szin.environment; gySz.environmentIntensity = .38; gySz.add(gyG, new THREE.HemisphereLight('#ffffff', '#cfc6b8', 1.15));
{ const l = new THREE.DirectionalLight('#fffaf2', 1.5); l.position.set(-2.5, 4, 5); gySz.add(l); }
const GY = Object.fromEntries(['korpusz', 'fiok', 'hdf', 'fem'].map(k => [k, new THREE.MeshStandardMaterial({ roughness: .7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })])); GY.fem.color.set('#a9acae'); GY.fem.metalness = .4; GY.fogo = fogoA;
const elZart = new THREE.MeshBasicMaterial({ color: '#1f49d6', toneMapped: false }), elNyers = new THREE.MeshBasicMaterial({ color: '#d95f02', toneMapped: false }), gyVonal = new THREE.LineBasicMaterial({ color: '#5d574e' }), gyKi = new THREE.LineBasicMaterial({ color: '#1f49d6' });
let gyE = null, gyKijelolt = '';
const gyDoboz = E => [0, 1, 2].map(i => [Math.min(...E.al.map(p => p.a[i])), Math.max(...E.al.map(p => p.b[i]))]);
function gyEpit(E) {
  gyG.traverse(o => o.geometry?.dispose()); gyG.clear(); gyE = E; if (!E) return;
  for (const p of E.al) {
    const m = p.a.map((v, i) => p.b[i] - v), T = m.indexOf(Math.min(...m)), g = rostra(new THREE.BoxGeometry(...m.map(v => v * mm))); let t;
    if (p.nev === 'Fogantyú') { t = fogantyu(); t.userData.hatul = m[2] / 2; }
    else {
      const a = GY[p.anyag], van = (L, i) => L?.some(([q, s]) => q === i >> 1 && (s > 0) === !(i & 1));
      t = new THREE.Mesh(g, [0, 1, 2, 3, 4, 5].map(i => !all.elszin || !p.l || p.anyag === 'hdf' || i >> 1 === T || van(p.ures, i) ? a : van(p.el, i) ? elZart : elNyers));
      t.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), p.jel && p.jel === gyKijelolt ? gyKi : gyVonal));
    }
    t.traverse(o => { o.userData.p = p; }); gyG.add(t);
  }
  gyRak(all.szet);
}
// szétszedve: minden lap a saját oldala felé mozdul, a fiók alja lefelé, az eleje előre
function gyEltol(p, szet) {
  const s = szet / 100, B = gyDoboz(gyE), fi = !!gyE.f, k = fi ? [.8, .5, .8] : [.7, .35, .6], q = p.kp || p, d = q.a.map((v, i) => ((v + q.b[i]) / 2 - (B[i][0] + B[i][1]) / 2) * k[i] * s);
  if (p.nev === 'Fiók alja') d[1] -= 130 * s; if (p.nev === 'Fiók eleje' || p.nev === 'Fogantyú') d[2] = 230 * s; return d;
}
const gyKozep = (p, szet) => { const d = gyEltol(p, szet), B = gyDoboz(gyE); return new THREE.Vector3(...p.a.map((v, i) => ((v + p.b[i]) / 2 + d[i] - (B[i][0] + B[i][1]) / 2) * mm)); };
function gyRak(szet) { for (const t of gyG.children) { t.position.copy(gyKozep(t.userData.p, szet)); if (t.userData.hatul) t.position.z -= t.userData.hatul * mm; } frissit(); }
const gyTav = (E, a) => Math.hypot(...gyDoboz(E).map(([p, q]) => (q - p) * mm)) * (E.f ? 2 : 1.72) * Math.max(1, 1.12 / a);
const gyIrany = E => new THREE.Vector3(-.6, E.f ? .75 : .42, .95).normalize();
function elemBe(kod) {
  all.elem = kod; gyKijelolt = ''; gyEpit(kod ? G.elemek(gyart, all.val).find(E => E.kod === kod) || null : null); if (!gyE) all.elem = null;
}
const gyLapok = E => { const m = new Map(); for (const p of E.al) if (p.l && !p.folyt) { const q = m.get(p.jel); if (q) q.db++; else m.set(p.jel, { l: p.l, p, db: 1 }); } return [...m.values()]; };
function elemMeret() { return []; }
function elemCimkek() {                                             // szétszedve a lapok jele, összerakva a külső méret
  const ir = (hely, sz) => { const s = document.createElement('span'); s.textContent = sz; $('#feliratok').append(s); cimkek.push([hely, s]); };
  if (!all.szet) { const m = gyDoboz(gyE).map(([a, b]) => b - a); ir(new THREE.Vector3(0, -m[1] / 2 * mm - .06, m[2] / 2 * mm), `${G.sz(m[0])} mm`); ir(new THREE.Vector3(-m[0] / 2 * mm - .08, 0, m[2] / 2 * mm), `${G.sz(m[1])} mm`); ir(new THREE.Vector3(m[0] / 2 * mm + .06, -m[1] / 2 * mm, 0), `${G.sz(m[2])} mm`); return; }
  for (const { l, p } of gyLapok(gyE)) ir(gyKozep(p, all.szet), l.jel === gyKijelolt ? `${l.jel} ${l.nev.replace(/, (alsó|felső) korpusz/, '')}: ${G.sz(l.h)} × ${G.sz(l.s)}` : l.jel);
}
function elemNezet(kod) {
  elemBe(kod); if (!all.elem) return; all.egyedul = false; const p = gyIrany(gyE).multiplyScalar(gyTav(gyE, vaszon.clientWidth / vaszon.clientHeight));
  nezet('persp', { elem: 1, cel: { p, t: new THREE.Vector3() } }); $('#sugo').textContent = 'Húzás: forgatás · Görgő: nagyítás · Kattintás: a lap neve és mérete'; adatlap(); $('[role=tabpanel]:not([hidden])').scrollTop = 0;
}
function elemPanel() {
  const E = gyE, B = gyDoboz(E).map(([a, b]) => G.sz(b - a)), L = gyLapok(E), kesz = $('#adat-kesz')?.dataset.n === String(all.val) ? $('#adat-kesz') : null;
  $('#adatlap').innerHTML = `<div class="gombok"><button data-elem="">Vissza a szekrényhez</button><button data-gyt="${E.kod}" class="fo">Gyártmányterv PDF</button></div><div id="adat-kesz" role="status"></div>
  <h3>${all.val}. szekrény, ${E.nev.toLowerCase()}</h3><p>${E.db} db készül belőle. ${B[0]} × ${B[2]} × ${B[1]} mm, szélesség × mélység × magasság${E.f ? ', sínnel együtt' : ', lábbal együtt'}.</p>
  <label class="csu"><span>Szétszedve <output>${all.szet}%</output></span><input type="range" id="k-szet" min="0" max="100" value="${all.szet}"></label>
  <label class="kap"><span>Élzárás színnel jelölve</span><input type="checkbox" id="k-elszin"${all.elszin ? ' checked' : ''}></label><p class="elj"><span>Élzárt él</span><span>Nem élzárt él</span></p>
  <h2>Lapok${E.db > 1 ? ' egy fiókhoz' : ''}</h2><p class="kis">Szabásméretek mm-ben. Koppints egy sorra vagy a modellben egy lapra.</p>
  <table class="lapok">${L.map(({ l, db }) => `<tr data-lap="${l.jel}" class="${l.jel === gyKijelolt ? 'ki' : ''}"><th><b>${l.jel}</b> ${l.nev.replace(/, (alsó|felső) korpusz/, '')}, ${db} db<small>${l.anyag} mm · Élzárt: ${G.elSz(l)}</small></th><td>${G.sz(l.h)} × ${G.sz(l.s)}</td></tr>`).join('')}</table>
  <h2>Vasalat</h2><table>${(E.f ? G.fiokVasalat(E.c, { ...gyart, tipus }).map(([a, b, u]) => [a, `${b / fiok.filter(f => f.n === all.val).length} ${u}`]) : G.vasalat({ ...gyart, tipus }, all.val, E.kod)).map(([a, b]) => `<tr><th>${htmlJel(a)}</th><td>${b}</td></tr>`).join('')}</table>`;
  if (kesz) $('#adat-kesz').replaceWith(kesz);
  $('#k-szet').oninput = e => { all.szet = +e.target.value; e.target.previousElementSibling.querySelector('output').textContent = all.szet + '%'; gyRak(all.szet); allapot(); };
  $('#k-elszin').onchange = e => { all.elszin = e.target.checked; gyEpit(gyE); allapot(); };
}
function lapra(jel) { gyKijelolt = gyKijelolt === jel ? '' : jel; gyEpit(gyE); allapot(); $$('.lapok tr').forEach(t => t.classList.toggle('ki', t.dataset.lap === gyKijelolt)); $('.lapok .ki')?.scrollIntoView({ block: 'nearest' }); }
function elemKattint(e) {
  const g = e.target.closest('[data-elem]'), t = e.target.closest('[data-lap]');
  if (t) { lapra(t.dataset.lap); return true; } if (!g) return false;
  if (g.dataset.elem) elemNezet(g.dataset.elem); else { const n = all.val; nezet('persp', { cel: PERSP }); all.val = n; adatlap(); allapot(); } return true;
}
function elemKoppint(x, y) { sug.setFromCamera(new THREE.Vector2(x, y), kam); const h = sug.intersectObjects(gyG.children, true).find(q => !q.object.isLine)?.object.userData.p; if (h?.jel) lapra(h.jel); }

/* ---------- képek a PDF-be ---------- */
const kepTar = new Map();
function rajzolj(sz, k, w, h) { rajz.setPixelRatio(1); rajz.setSize(w, h, false); rajz.render(sz, k); return vaszon.toDataURL('image/jpeg', .9); }
const rajzVissza = () => { rajz.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); meretez(); };
function allapotKep(valt, kamera, w, h) {                           // [zárva, nyitva] kép ugyanabból a nézetből, utána minden visszaáll
  const regi = { ...all }, rn = all.nezet, F = fiok.map(f => [f, f.t]), Lf = Object.values(lift).map(l => [l, l.t]), kv = kam, mk = mentKesz, hat = szin.background.clone(); mentKesz = false;
  Object.assign(all, { elem: null, egyedul: false, lathato: null, val: null, meret: false, szam: false, spot: true, el: true, nezet: 'persp' }, valt); const all2 = t => { F.forEach(([f]) => fiokAllas(f, t)); Lf.forEach(([l]) => liftAllas(l, !valt.lathato && l.c.n === 1 ? 0 : t)); allapot(); if (valt.lathato) csoport('hatfal').visible = false; szin.background.set('#e6e3de'); szin.updateMatrixWorld(true); }, ki = [];
  const mozog = valt.lathato ? F.some(([f]) => f.n === valt.lathato[0]) || !!lift[valt.lathato[0]] : true, fiokos = valt.lathato ? F.some(([f]) => f.n === valt.lathato[0]) : true, liftes = valt.lathato ? !!lift[valt.lathato[0]] : true;
  for (const t of mozog ? [0, 1] : [0, 2]) { all2(t === 1 ? 1 : 0); const k = kamera(t); for (const n in KINT) { const g = csoport(n); g.visible = !!g.userData.kell && !KINT[n](k.position); } ki.push([rajzolj(szin, k, w, h), t === 2 ? 'Szemből' : !mozog ? 'Oldalról' : t ? ['Nyitva', fiokos && 'kihúzott fiókokkal', liftes && 'lehúzott ruhalifttel'].filter(Boolean).join(', ').replace(', lehúzott', fiokos ? ' és lehúzott' : ', lehúzott') : 'Zárva']); }
  F.forEach(([f, t]) => fiokAllas(f, t)); Lf.forEach(([l, t]) => liftAllas(l, t)); Object.assign(all, regi); all.nezet = rn; kam = kv; szin.background.copy(hat); allapot(); mentKesz = mk; rajzVissza(); return ki;
}
const KEP = {
  szoba(w, h) { const k = new THREE.PerspectiveCamera(w > h ? 62 : 74, w / h, .03, 60); k.position.copy(PERSP_P); k.lookAt(PERSP_T); k.updateMatrixWorld(); return allapotKep({ fal: true }, () => k, w, h); },
  szekreny(n, w, h) {
    const kulcs = [n, w, h].join(); if (kepTar.has(kulcs)) return kepTar.get(kulcs);
    const c = M.SZEKRENYEK[n - 1], f = new THREE.Vector3(...M.elore(c)), o = new THREE.Vector3(f.z, 0, -f.x), van = fiok.some(q => q.n === n), ki = c.d + (lift[n] ? 480 : van ? 340 : 160), P = [0, 1, 2, 3, 4, 5, 6, 7].map(i => v3(M.hely(c, i & 1 ? c.w : 0, i & 2 ? ki : 0, i & 4 ? 2845 : 0))), koz = P.reduce((q, p) => q.add(p), new THREE.Vector3()).multiplyScalar(1 / 8);
    const kamera = t => { const ir = t === 2 ? f.clone().add(new THREE.Vector3(0, .02, 0)) : f.clone().multiplyScalar(.95).addScaledVector(o, .62).add(new THREE.Vector3(0, .3, 0)); ir.normalize(); const k = new THREE.PerspectiveCamera(26, w / h, .03, 80); let a = .5, z = 60; for (let i = 0; i < 24; i++) { const q = (a + z) / 2; k.position.copy(koz).addScaledVector(ir, q); k.lookAt(koz); k.updateMatrixWorld(); if (P.every(p => { const v = p.clone().project(k); return v.z < 1 && Math.abs(v.x) < .96 && Math.abs(v.y) < .96; })) z = q; else a = q; } k.position.copy(koz).addScaledVector(ir, z); k.lookAt(koz); k.updateMatrixWorld(); return k; };
    const L = allapotKep({ lathato: [n], sor: 0, feny: 60 }, kamera, w, h); kepTar.set(kulcs, L); return L;
  },
  elem(E, w, h) {                                                   // szétszedett kép és a lapok valóban látszó pontjai a jelekhez
    const volt = [gyE, all.elszin, gyKijelolt], hat = gySz.background.clone(); all.elszin = true; gyKijelolt = ''; gySz.background.set('#ffffff'); gyEpit(E); gyRak(60);
    const D = new THREE.Box3().setFromObject(gyG), c = D.getCenter(new THREE.Vector3()), k = new THREE.PerspectiveCamera(30, w / h, .03, 60), ir = gyIrany(E), P = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? D.max.x : D.min.x, i & 2 ? D.max.y : D.min.y, i & 4 ? D.max.z : D.min.z)); let a = .3, z = 40;
    for (let i = 0; i < 24; i++) { const q = (a + z) / 2; k.position.copy(c).addScaledVector(ir, q); k.lookAt(c); k.updateMatrixWorld(); if (P.every(p => { const v = p.clone().project(k); return v.z < 1 && Math.abs(v.x) < .97 && Math.abs(v.y) < .97; })) z = q; else a = q; } k.position.copy(c).addScaledVector(ir, z); k.lookAt(c); k.updateMatrixWorld(); gyG.updateMatrixWorld(true);
    const kep = rajzolj(gySz, k, w, h), ray = new THREE.Raycaster(), R = [.5, .35, .65, .2, .8, .08, .92], pont = new Map(), test = gyG.children.filter(t => t.isMesh);
    for (const t of test) { const p = t.userData.p; if (!p.l) continue; const m = p.a.map((v, i) => p.b[i] - v), T = m.indexOf(Math.min(...m)), [A, C] = [0, 1, 2].filter(i => i !== T), L = []; for (const u of R) for (const v of R) L.push([u, v]); L.sort((q, s) => Math.abs(q[0] - .5) + Math.abs(q[1] - .5) - Math.abs(s[0] - .5) - Math.abs(s[1] - .5)); for (const u of R) L.push([u, .003], [u, .997], [.003, u], [.997, u]);
      const ki = pont.get(p.jel) || []; pont.set(p.jel, ki); for (const [u, v] of L) { const q = [0, 0, 0]; q[A] = (u - .5) * m[A] * mm; q[C] = (v - .5) * m[C] * mm; const s = new THREE.Vector3(...q).add(t.position).project(k); ray.setFromCamera(new THREE.Vector2(s.x, s.y), k); if (ray.intersectObjects(test, false)[0]?.object === t) ki.push([(s.x + 1) / 2, (1 - s.y) / 2]); } }
    [, all.elszin, gyKijelolt] = volt; gySz.background.copy(hat); gyEpit(volt[0]); rajzVissza(); return { url: kep, pont };
  },
};

/* ---------- sorszámok ---------- */
const szamok = [];
for (const c of M.SZEKRENYEK) {
  const t = vaszonKep(256, 256, x => { x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fillStyle = '#26231f'; x.fill(); x.fillStyle = '#fff'; x.font = '600 150px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.n, 128, 138); });
  const a = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
  const g = csoport('c' + c.n), el = new THREE.Mesh(new THREE.CircleGeometry(.055, 40), a), fe = new THREE.Mesh(new THREE.CircleGeometry(.082, 40), a);
  el.position.copy(v3(M.hely(c, c.w / 2, c.d + 4, 1404)));
  el.rotation.y = { '+x': Math.PI / 2, '-x': -Math.PI / 2, '-z': Math.PI }[c.dir];
  fe.rotation.x = -Math.PI / 2; fe.position.copy(v3(M.hely(c, c.w / 2, c.teto / 2, 2744)));
  g.add(el, fe); szamok.push(el, fe);
}

/* ---------- méretvonalak ---------- */
const meretG = new THREE.Group(); szin.add(meretG);
const mVonal = new THREE.LineBasicMaterial({ color: '#1f49d6', depthTest: false, transparent: true, toneMapped: false });
let cimkek = [];
function meretek(lista) {                                        // [a, b, felirat, tick-irány]
  meretG.clear(); $('#feliratok').replaceChildren(); cimkek = [];
  const p = [];
  for (const [a, b, sz, k] of lista) {
    const A = v3(a), B = v3(b), t = new THREE.Vector3(...k).multiplyScalar(.022);
    for (const q of [A, B, A.clone().add(t), A.clone().sub(t), B.clone().add(t), B.clone().sub(t)]) p.push(q.x, q.y, q.z);
    const s = document.createElement('span'); s.textContent = sz; $('#feliratok').append(s); cimkek.push([A.add(B).multiplyScalar(.5), s]);
  }
  if (!p.length) return;
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), mVonal);
  l.renderOrder = 10; l.frustumCulled = false; meretG.add(l);
}
function szekrenyMeretek(c, sik) {
  const L = [], w = c.w, el = c.d + 6, h = (u, m, y) => M.hely(c, u, m, y);
  const su = c.dir === '-z' ? [1, 0, 0] : [0, 0, 1], sy = [0, 1, 0];
  L.push([h(0, el, 40), h(w, el, 40), szam(w), sy]);
  const o = w + 45; let y = 0;
  for (const m of [100, 1304, 1336, 100]) { L.push([h(o, el, y), h(o, el, y + m), szam(m), su]); y += m; }
  const fk = (y0, F2) => { let yy = y0; for (const f of F2) { L.push([h(w * .3, el, yy), h(w * .3, el, yy + f), szam(f), su]); yy += f + M.V; } };
  fk(118, M.ALSO_FAKK); fk(1422, c.lift ? [1300] : M.FELSO_FAKK);
  if (c.lift) { L.push([h(18, el, 160), h(491, el, 160), '473', sy], [h(509, el, 160), h(982, el, 160), '473', sy]); }
  else L.push([h(18, el, 160), h(w - 18, el, 160), szam(w - 36), sy]);
  if (!sik) {
    L.push([h(0, 0, 2752), h(0, c.teto, 2752), `tetőlap ${c.teto}`, su], [h(w, 0, 100), h(w, c.d, 100), `korpusz ${c.d}`, sy]);
    if (c.lift && all.lift[c.n]) {
      const v = c.d + 410, b = -30;
      L.push([h(b, c.d, M.LIFT.nyitottY), h(b, v, M.LIFT.nyitottY), '≈410', sy], [h(b, v, 0), h(b, v, M.LIFT.nyitottY), `≈${Math.round(M.LIFT.nyitottY / 10) * 10}`, su]);
    }
  }
  return L;
}
function szobaMeretek() {
  const Y = 2860, L = [], q = vaszon.clientWidth < 600 ? 1.7 : 1, lanc = (tengely, fix, pontok) => pontok.slice(1).forEach((b, i) => {
    const a = pontok[i], p = t => tengely === 'x' ? [t, Y, fix] : [fix, Y, t];
    L.push([p(a), p(b), szam(b - a), tengely === 'x' ? [0, 0, 1] : [1, 0, 0]]);
  });
  const H = 1250 / 3;
  lanc('x', -260 * q, [0, 650, 1650, 2068]); lanc('x', -480 * q, [0, 2068]); lanc('x', 3000 + 260 * q, [18, 1018, 1368, 1718, 2068]); lanc('x', 3000 + 480 * q, [0, 5150]);
  lanc('z', -260 * q, [0, 70, 1070, 2030, 3000]); lanc('z', -540 * q, [0, 3000]);
  lanc('z', 2300, [0, 70, 1820, 2600, 3000]); lanc('z', 1330, [70, 570, 570 + H, 570 + 2 * H, 1820]);
  lanc('x', 900, [0, 800]); lanc('z', 850, [2200, 3000]); if (q === 1) lanc('z', 1718, [2450, 3000]); lanc('x', 1765, [1500, 2050]);
  return L;
}

/* ---------- kamerák és nézetek ---------- */
const kp = new THREE.PerspectiveCamera(46, 1, .03, 60), ko = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 30);
let kam = kp;
const vez = new OrbitControls(kp, vaszon);
Object.assign(vez, { enableDamping: !lassu, dampingFactor: .12, minDistance: .4, maxDistance: 14, screenSpacePanning: true });
vez.addEventListener('change', frissit);
const kozep = c => v3(M.hely(c, c.w / 2, c.d / 2, 1370));
const PERSP = { p: new THREE.Vector3(1.2, 1.78, -.72), t: new THREE.Vector3(1.1, 1.42, 1.5) };
const PERSP_P = PERSP.p.clone(), PERSP_T = PERSP.t.clone(); let keret = null, tw = null;
function ortoKeret() {
  if (!keret) return; const a = vaszon.clientWidth / vaszon.clientHeight, h = Math.max(keret.h, keret.w / a) / 2;
  Object.assign(ko, { left: -h * a, right: h * a, top: h, bottom: -h }); ko.updateProjectionMatrix();
}
function repul(p, t) {
  if (lassu) { kp.position.copy(p); vez.target.copy(t); vez.update(); frissit(); return; }
  tw = { p0: kp.position.clone(), t0: vez.target.clone(), p, t, k: performance.now() };
}
const AGY = { p: new THREE.Vector3(5.95, 1.6, 2.15), t: new THREE.Vector3(2.07, 1.36, 1.42) };
const HALOV = { p: new THREE.Vector3(2.32, 1.72, 2.82), t: new THREE.Vector3(3.75, .98, 1.05) };
const SOR = { 1: [1], 2: [2, 3, 4, 5], 6: [6, 7, 8, 9] };
const jar = { yaw: 0, pitch: 0, gomb: new Set() };
function nezet(n, ut = {}) {
  const elozo = all.nezet; if (all.elem && !ut.elem) elemBe(null); all.nezet = n; tw = null;
  $$('#nezetek button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nezet === (ut.gomb || n)));
  $('#alnezet').hidden = n !== 'elol'; $('#iranyok').hidden = n !== 'seta'; jar.gomb.clear();
  vez.enabled = n !== 'seta'; vez.enableRotate = n === 'persp'; ko.zoom = 1;
  vez.mouseButtons.LEFT = n === 'persp' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN; vez.touches.ONE = n === 'persp' ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
  kam = n === 'felul' || n === 'elol' ? ko : kp; vez.object = kam;
  if (n === 'persp') {
    const cel = ut.cel || PERSP;
    if (elozo !== 'persp') { kp.position.copy(cel.p); vez.target.copy(cel.t); }
    kp.fov = ut.fov || (ut.cel ? 46 : 62); repul(cel.p.clone(), cel.t.clone());
  } else if (n === 'felul') {
    keret = vaszon.clientWidth < 600 ? { w: 4.3, h: 4.9 } : { w: 3.35, h: 4.35 }; vez.target.set(.98, 0, 1.5); ko.position.set(.98, 12, 1.5001); ortoKeret();
  } else if (n === 'elol') {
    if (ut.cab) all.sor = 0; else if (ut.sor) all.sor = ut.sor; else if (!all.sor) all.sor = 2;
    const L = ut.cab ? [M.SZEKRENYEK[ut.cab - 1]] : SOR[all.sor].map(i => M.SZEKRENYEK[i - 1]), d = L[0].dir;
    let k0 = Math.min(...L.map(c => c.kezd)), k1 = Math.max(...L.map(c => c.kezd + c.w)); if (all.sor === 6) k1 = 2600;
    const k = (k0 + k1) / 2 * mm; keret = { w: (k1 - k0) * mm + .5, h: 3.1 };
    const t = d === '-z' ? new THREE.Vector3(k, 1.42, 2.6) : new THREE.Vector3(d === '+x' ? .4 : 1.8, 1.42, k), e = M.elore(M.SZEKRENYEK[L[0].n - 1]);
    vez.target.copy(t); ko.position.set(t.x + e[0] * 8, t.y, t.z + e[2] * 8); ortoKeret();
    all.lathato = ut.cab ? [ut.cab] : SOR[all.sor];
    $$('#alnezet button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sor === all.sor));
  } else {
    kp.position.set(3.45, 1.62, 2.5); jar.yaw = Math.PI / 2; jar.pitch = -.06; kp.fov = innerWidth < 820 ? 74 : 66; vaszon.focus({ preventScroll: true }); if (elozo !== 'seta') ajtora(1);
  }
  if (n !== 'elol') all.lathato = null;
  kp.updateProjectionMatrix();
  if (n !== 'seta') vez.update();
  $('#sugo').textContent = { persp: 'Húzás: forgatás · Görgő: nagyítás · Jobb gomb: eltolás · Kattintás: szekrény, fiók vagy tolóajtó', felul: 'Húzás: eltolás · Görgő: nagyítás', elol: 'Húzás: eltolás · Görgő: nagyítás', seta: 'W A S D vagy nyilak: séta · Húzás: körülnézés' }[n];
  allapot();
}

/* ---------- állapot -> látvány ---------- */
function allapot() {
  const alt = (all.feny / 100) ** 1.5 * 4.8 + .02, m = f => feny[f].max;
  U.gA.value.set('#fffdfa').multiplyScalar(alt * m('altalanos') * .62); U.gB.value.set('#fff3e4').multiplyScalar(all.spot ? m('spot') * 1.9 : 0);
  felgomb.intensity = alt * .85 + (all.spot ? .35 : 0); szin.environmentIntensity = Math.min(1, alt * .16 + (all.spot ? .2 : .03));
  liftFeny.forEach(s => { s.intensity = all.spot ? 6.5 : 0; });
  lencse.color.set(all.spot ? '#fff4df' : '#a9a69f'); feny2.forEach(h => { h.visible = all.spot; });
  szin.background.set('#ddd8d0');
  const lat = all.lathato || (all.egyedul && all.val ? [all.val] : null), csak = !!all.lathato || !!lat;
  for (const c of M.SZEKRENYEK) csoport('c' + c.n).visible = !lat || lat.includes(c.n);
  const hat = !lat || all.sor === 6 && all.nezet === 'elol';
  csoport('athidalo').visible = hat; csoport('hatfal').visible = hat || lat.some(n => n >= 6); csoport('akusztika').visible = hat && all.akusztika; ajtoCs.visible = hat && all.ajto; csoport('takaro').visible = !lat || lat.includes(2) && lat.length > 1;
  csoport('fal').visible = csoport('mennyezet').visible = all.fal && !csak; csoport('padlo').visible = !csak;
  halo.visible = all.halo && !csak; for (const n in KINT) csoport(n).userData.kell = all.fal && !csak; fuggonyok.forEach(m => { m.visible = all.fuggony; });
  szamok.forEach(s => { s.visible = all.szam; });
  for (const l of elek) { const v = l.userData.el === 'c' + all.val; l.visible = v || all.el; l.material = v ? valAnyag : elAnyag; }
  szin.traverse(o => { if (o.userData.tamasz) o.visible = all.tamasz; });
  Object.values(lift).forEach(l => { l.ruhak.visible = all.ruha; l.arny.visible = all.ruha && l.t > .02 && !csak; });
  let L = [];
  if (all.elem) L = elemMeret(); else if (all.meret && all.nezet !== 'seta') {
    if (all.nezet === 'felul') L = szobaMeretek();
    else if (all.val && (!lat || lat.includes(all.val))) L = szekrenyMeretek(M.SZEKRENYEK[all.val - 1], all.nezet === 'elol');
  }
  meretek(L); $('#feny-ki').textContent = all.feny + '%'; if (all.elem) elemCimkek(); frissit(); ment();
}

/* ---------- panel ---------- */
$('#valaszto').innerHTML = M.SZEKRENYEK.map(c => `<button data-n="${c.n}" aria-pressed="false" aria-label="${c.n}. szekrény">${c.n}</button>`).join('');
const helyek = { 1: 'A fürdő felőli fal mellett', 2: 'Az alsó fal bal sarkában', 3: 'Az alsó fal mentén', 4: 'Az alsó fal mentén', 5: 'Az alsó fal mentén, az átjáró mellett', 6: 'A hálószoba felőli sorban, az átjárónál', 7: 'A hálószoba felőli sorban', 8: 'A hálószoba felőli sorban', 9: 'A hálószoba felőli sor falsarkánál' };
const lapjegyzek = n => G.lapok(gyart).filter(l => l.cab === n).map(l => `<tr><th>${l.db} db ${l.nev.toLowerCase().replace('hdf', 'HDF')}</th><td>${G.sz(l.h)} × ${G.sz(l.s)}</td></tr>`).join('');
function kilincsSor() {
  const vanFiok = G.vanFiok(gyart, M.SZEKRENYEK[1]), k = G.kilincsUt(gyart), K = M.KILINCS, hely = [[k.folul, 'fölötte'], [k.alul, 'alatta']].filter(([v]) => isFinite(v)).map(([v, h]) => `${h} ${v} mm`).join(', ');
  return `<p><b>Fürdőajtó kilincse</b> (${K.y / 10} cm magasan, ${K.ki / 10} cm-re áll ki): ${!vanFiok ? 'itt csak polcok vannak, ezért nincs mivel ütköznie.' : k.utkozik.length ? `<b style="color:#c01818">útban van, alulról a ${k.utkozik.join('. és a ')}. fióknak.</b>` : hely ? `a fiókok között elfér, a hely ${hely}, ${K.v} mm vastag karral számolva.` : 'nincs a fiókok útjában.'}</p>${vanFiok ? '<div class="gombok"><button data-m="kilincs">Kilincs és fiókok közelről</button></div>' : ''}`;
}
function adatlap() {
  $$('#valaszto button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === all.val));
  const c = M.SZEKRENYEK[all.val - 1];
  if (!c) { $('#adatlap').innerHTML = '<h3>Válassz szekrényt</h3><p>Kattints egy szekrényre a modellben, vagy válassz sorszámot. Itt jelennek meg a méretei és a lapjegyzéke.</p>'; return; }
  if (all.elem) return elemPanel();
  const sajat = fiok.filter(f => f.n === c.n), osz = c.lift ? 2 : 1, sorDb = M.ALSO_FAKK.length, tuk = c.dir !== '-x', kesz = $('#adat-kesz')?.dataset.n === String(c.n) ? $('#adat-kesz') : null;
  const rek = Array.from({ length: sorDb * osz }, (_, i) => { const sor = sorDb - 1 - Math.floor(i / osz), o = tuk ? osz - 1 - i % osz : i % osz, r = sor * osz + o, van = gyart.fiok[c.n]?.[r]; return `<button data-r="${r}" aria-pressed="${!!van}">${van ? 'Fiók' : 'Polc'}</button>`; }).join('');
  const s = (a, b, k = '') => `<tr class="${k}"><th>${a}</th><td>${b}</td></tr>`;
  $('#adatlap').innerHTML = `<h3>${c.n}. szekrény</h3><p>${helyek[c.n]}</p>
  <div class="gombok"><button data-m="elol">Elölnézet</button><button data-m="kozel">Közelítés</button><button data-m="egyedul" aria-pressed="${all.egyedul}">Csak ez látszik</button>${c.lift ? `<button data-m="lift">${all.lift[c.n] ? 'Lift zárása' : 'Lift nyitása'}</button>` : ''}${sajat.length ? `<button data-m="fiok">${sajat.some(f => f.cel) ? 'Fiókok betolása' : 'Fiókok kihúzása'}</button>` : ''}</div>
  <h2>Gyártási nézet, szétszedve</h2><div class="gombok">${G.elemek(gyart, c.n).map(E => `<button data-elem="${E.kod}">${E.nev}${E.db > 1 ? `, ${E.db} db` : ''}</button>`).join('')}</div>
  <h2>Gyártmányterv PDF-ben</h2><div class="gombok"><button data-gyt="" class="fo">Teljes szekrény</button><button data-gyt="also">Alsó korpusz</button><button data-gyt="felso">Felső korpusz</button>${sajat.length ? '<button data-gyt="fiok">Fiókok</button>' : ''}</div><div class="gombok"><button data-szer="1">Szerelési útmutató PDF-ben</button></div><div id="adat-kesz" role="status"></div>
  <h2>Fiókok az alsó részben</h2><p class="kis">Koppints arra a rekeszre, ahová fiókot szeretnél.</p><div id="rekeszek" style="grid-template-columns:repeat(${osz},1fr)">${rek}</div>${c.n === 2 ? kilincsSor() : ''}
  <h2>Méretek</h2>
  <table>${s('Szélesség', szam(c.w) + ' mm')}${s('Korpuszmélység', c.d + ' mm')}${s('Legfelső tetőlap mélysége', c.teto + ' mm', 'uj')}${s('Magasság a tetőlapig', '2740 mm')}
  ${s('Lábazat / felső hézag', '100 / 100 mm')}${s('Alsó korpusz', '1304 mm')}${s('Felső korpusz', '1336 mm')}
  ${s('Belső szélesség', c.lift ? 'lent 2 × 473, fent 964 mm' : szam(c.w - 36) + ' mm')}${s('Alsó fakkok alulról', M.ALSO_FAKK.join(' · ') + ' mm')}${s('Felső fakkok', c.lift ? '1300 mm' : M.FELSO_FAKK.join(' · ') + ' mm')}${s('LED-spot', M.spotok(c).length + ' db')}
  ${c.lift ? s('Lift forgáspontja', `${M.LIFT.forgas} mm hátulról, ${M.LIFT.forgasY} mm magasan`) + s('Nyitott lift rúdja', `≈410 mm kinyúlás, ≈${Math.round(M.LIFT.nyitottY / 10) * 10} mm magasan`) : ''}${sajat.length ? s('Fiókok', `${sajat.length} db, fölöttük 50 mm rés`, 'uj') : ''}${s('Hátlap', M.hatlap(c) ? '3 mm HDF' : '18 mm-es hátfal')}</table>
  <h2>Lapjegyzék</h2><table>${lapjegyzek(c.n)}</table>
  <p class="kis">Szabásméretek mm-ben, az élzáró rájuk kerül. A fiók előlapjánál le van vonva.</p>`;
  if (kesz) $('#adat-kesz').replaceWith(kesz);
}
function valaszt(n) {
  if (all.elem) { all.val = n; nezet('persp', { gomb: 'persp' }); adatlap(); return; }
  all.val = n; if (!n) all.egyedul = false;
  if (all.lathato && n && !all.lathato.includes(n)) nezet('elol', { cab: n });
  adatlap(); allapot();
}
function ful(b) { $$('#fulek button').forEach(x => { const v = x === b; x.setAttribute('aria-selected', v); $('#' + x.getAttribute('aria-controls')).hidden = !v; }); }
const pont = ([a, b, c]) => `<li><b>${a}</b>${b} <span style="color:#1f49d6">A modellben: ${c}</span></li>`;
$('#egyeztetes').innerHTML = `<p>Ezeket gyártás előtt tisztázni kell. A rajzok többi méretlánca hibátlanul összeadódik.</p><h2>Ellentmondások a rajzokon</h2><ol>${ELLENTMONDAS.map(pont).join('')}</ol><h2>Hiányzó adatok</h2><ol>${HIANY.map(pont).join('')}</ol>`;

/* ---------- gyártás ---------- */
let frissKi = null;                                                      // a lapszabászati frissítőgomb újrarajzolása
function gyartas() {
  const L = G.lapok(gyart), o = G.osszeg(L), s = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`;
  $$('[data-gy]').forEach(b => b.setAttribute('aria-pressed', String(gyart[b.dataset.gy]) === b.dataset.v));
  $('#gy-ossz').innerHTML = G.anyagok(o).map(([a, b]) => s(a, b)).join('') + s('Élzáró, 10% ráhagyással', Math.ceil(o.el * 1.1) + ' m') + s('Levágandó darab', o.db + ' db');
  $('#gy-vas').innerHTML = G.vasalat({ ...gyart, tipus }).map(([a, b]) => s(htmlJel(a), b)).join(''); frissKi?.();
}
$('#gy-be').onclick = e => { const { gy, v } = e.target.dataset; if (!gy) return; gyart[gy] = +v; ment(); $('#gy-kesz').replaceChildren(); gyartas(); adatlap(); };
function kiad(f, hova) {                                              // a kész fájl letöltése vagy továbbküldése
  const gomb = (n, fn) => { const b = document.createElement('button'); b.textContent = n; b.onclick = fn; return b; }, p = document.createElement('p'), d = document.createElement('div'); d.className = 'gombok'; p.textContent = 'Kész: ' + f.name;
  d.append(gomb('Letöltés', () => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }));
  if (navigator.canShare?.({ files: [f] })) d.append(gomb('Mentés vagy küldés', () => navigator.share({ files: [f] }).catch(() => {})));
  hova.replaceChildren(p, d); hova.scrollIntoView({ block: 'nearest' });
}
let gyartFut = false;
async function gyartPdf(hova, n = 0, resz = '') {
  if (gyartFut) return; gyartFut = true; hova.textContent = 'A PDF készül…'; await new Promise(r => setTimeout(r, 30)); kepTar.clear();
  const nev = n === 'front' ? 'Gardrób frontok gyártmányterve' : !n ? 'Gardrób gyártmányterv' : n === 'hatfal' ? 'Gyártmányterv, hátfal' : `Gyártmányterv, ${n}. szekrény${{ also: ', alsó korpusz', felso: ', felső korpusz', fiok: ' fiókjai' }[resz] || (resz ? ' fiókja' : '')}`;
  try { kiad(new File([await G.pdf(G.rajzlapok({ ...gyart, tipus: { ...tipus } }, n, resz, KEP), (i, db) => { hova.textContent = `A PDF készül… ${i} / ${db}`; })], nev + '.pdf', { type: 'application/pdf' }), hova); }
  catch (x) { console.error(x); hova.textContent = 'A PDF nem készült el. Próbáld újra.'; }
  gyartFut = false; kepTar.clear();
}
async function szerPdf(hova, n = 0) {                                  // szerelési útmutató: minden szekrény vagy egy
  if (gyartFut) return; gyartFut = true; hova.textContent = 'Az útmutató készül…'; await new Promise(r => setTimeout(r, 30)); kepTar.clear();
  try { const [[url]] = n ? KEP.szekreny(n, 960, 1300) : KEP.szoba(960, 1300), kep = await new Promise((j, x) => { const i = new Image(); i.onload = () => j(i); i.onerror = x; i.src = url; });
    kiad(new File([await szereles({ be: { ...gyart, tipus: { ...tipus } }, n, kep, halad: (i, db) => { hova.textContent = `Az útmutató készül… ${i} / ${db}`; } })], `Szerelési útmutató, ${n ? `gardrób ${n}. szekrény` : 'gardrób'}.pdf`, { type: 'application/pdf' }), hova); }
  catch (x) { console.error(x); hova.textContent = 'Az útmutató nem készült el. Próbáld újra.'; }
  gyartFut = false; kepTar.clear();
}
$('#gy-szer').onclick = () => szerPdf($('#szer-kesz'));
$('#fiok-allas').onclick = e => e.target.dataset.v && fiokra(fiok, +e.target.dataset.v);
$('#gy-front').onclick = () => gyartPdf($('#gy-kesz'), 'front');
$('#gy-hatfal').onclick = () => gyartPdf($('#gy-kesz'), 'hatfal');
$('#gy-pdf').onclick = () => gyartPdf($('#gy-kesz'));
let szm = 'szabas'; try { if (localStorage.getItem('szabas-meret') === 'brutto') szm = 'brutto'; } catch { /* marad a szabásméret */ }
$('#k-szm').value = szm; $('#k-szm').onchange = e => { szm = e.target.value; $('#gy-kesz').replaceChildren(); try { localStorage.setItem('szabas-meret', szm); } catch { /* privát ablakban csak a bezárásig marad */ } };
const szabLista = (be = gyart) => G.lapok(be).map(l => ({ ...l, anyag: l.anyag.replace(/ \d+$/, ''), fas: G.fas(gyart, l.nev === 'Fiók eleje' ? 'fiok' : 'korpusz') && l.v >= M.V }));
$('#gy-csv').onclick = () => kiad(new File([szabasCsv(szabLista(), gyart.el, szm === 'brutto')], 'Gardrób szabásjegyzék.csv', { type: 'text/csv' }), $('#gy-kesz'));
$('#gy-xlsx').onclick = () => { const b = szabasXlsx(szabLista(), gyart.el, 'Gardróbszoba, szabásjegyzék', szm === 'brutto'); kiad(new File([b], 'Gardrób szabásjegyzék.xlsx', { type: b.type }), $('#gy-kesz')); };
// az első frissítésnél a fiókok áthelyezése előtti kiosztás az alap, mert a korábban kiadott PDF-ek azzal készültek
frissKi = valtozas({ hely: '#gy-frissit', kulcs: vendeg ? 'gardrob-szabas-vendeg' : 'gardrob-szabas', cim: 'Gardróbszoba', lista: () => szabLista(), el: () => gyart.el, alap: () => ({ nev: 'a korábbi terv, a 2. szekrényben 8 fiókkal', L: szabLista({ ...gyart, fiok: { 2: Array(8).fill(1) } }) }), kesz: (b, nev) => kiad(new File([b], nev, { type: b.type }), $('#gy-kesz')) });
/* ---------- színek, fogantyú, kézzel írt vasalattípusok ---------- */
const SORSZIN = [['korpusz', 'Korpusz és hátfal'], ['fiok', 'Fiókelőlapok'], ['fogo', 'Fogantyú']];
function szinPanel() {
  $('#szinek').innerHTML = SORSZIN.filter(([k]) => k !== 'fogo' || G.FOGOK[gyart.fogo].h).map(([k, n]) => { const v = gyart.szin[k], mint = k === 'fiok' ? `<button class="mint" data-c="fiok" data-s="korpusz" aria-pressed="${v === 'korpusz'}">Mint a korpusz</button>` : ''; return `<div class="szinsor"><b>${n}: ${G.szinNev(gyart, k)}</b><div>${mint}${Object.entries(G.SZIN[k]).map(([s, c]) => `<button data-c="${k}" data-s="${s}" style="background:${c}" aria-label="${n}: ${s}" title="${s}" aria-pressed="${v === s}"></button>`).join('')}<label>Egyedi <input type="color" data-c="${k}" value="${G.szinKod(gyart, k)}"></label></div></div>`; }).join('');
}
function valtozott() { $('#gy-kesz').replaceChildren(); $('#adat-kesz')?.replaceChildren(); if (all.elem) elemBe(all.elem); gyartas(); adatlap(); allapot(); }
const ujSzin = (k, v) => { gyart.szin[k] = v; szinez(); szinPanel(); valtozott(); };
$('#szinek').onclick = e => { const { c, s } = e.target.dataset; if (s) { ujSzin(c, s); $(`#szinek [data-c="${c}"][data-s="${s}"]`).focus(); } };
$('#szinek').onchange = e => { if (e.target.type === 'color') ujSzin(e.target.dataset.c, e.target.value); };
$('#k-fogo').innerHTML = Object.entries(G.FOGOK).map(([k, f]) => `<option value="${k}"${k === gyart.fogo ? ' selected' : ''}>${f.n}</option>`).join('');
$('#k-fogo').onchange = e => { gyart.fogo = e.target.value; M.SZEKRENYEK.forEach(fiokEpit); szinPanel(); valtozott(); };
$('#eredeti').onclick = () => { torolve = true; try { for (const k of vendeg ? [MENTKULCS] : [MENTKULCS, 'gardrob-gyartas', 'gardrob-panel']) localStorage.removeItem(k); } catch { /* nincs mit törölni */ } location.reload(); };
function tipusPanel() {
  $('#tipushely').innerHTML = `<details id="tipusok"><summary>Vasalatok típusa, kézzel átírható</summary><p class="kis">Amit ide írsz, az kerül a gyártmánytervbe. Ezen az eszközön megmarad.</p>${Object.entries(TIPUSOK).map(([k, n]) => `<label>${n}<input type="text" data-tipus="${k}" maxlength="${k === 'megj' ? 160 : 60}" value="${htmlJel(tipus[k] || '')}" placeholder="${{ sin: 'Strong StrongBall S5', kotes: 'Konfirmát csavar 7 × 50', megj: '', fogantyu: 'a Megjelenítés fülön választott' }[k] ?? 'nincs megadva'}"></label>`).join('')}</details>`;
}
$('#tipushely').addEventListener('input', e => { const k = e.target.dataset.tipus; if (!k) return; const s = e.target.value.trim(); if (s) tipus[k] = s; else delete tipus[k]; try { localStorage.setItem(TIPKULCS, JSON.stringify(tipus)); } catch { /* privát ablakban csak a bezárásig marad */ } $('#gy-kesz').replaceChildren(); $('#adat-kesz')?.replaceChildren(); gyartas(); });
szinPanel(); tipusPanel(); szinez();
for (const k of KAPCS) $('#k-' + k).checked = all[k]; $('#k-feny').value = all.feny;
gyartas();

function ajtora(v) {
  all.ajtoNyit = v; if (lassu) ajtoAllas(v); else ajtoMozgas = { a: ajtoT, b: v, k: performance.now() };
  $$('#ajto-allas button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); frissit();
}
$('#ajto-allas').onclick = e => e.target.dataset.v && ajtora(+e.target.dataset.v);
$('#ajto-info').textContent = `Két szárny, egyenként ${M.AJTO.lap} × ${M.AJTO.y1 - M.AJTO.y0} × ${M.AJTO.vastag} mm. Nyitva a teljes ${M.ATJARO.z1 - M.ATJARO.z0} mm-es átjáró szabad.`;
const liftMozgas = {};
function liftre(n, v) {
  all.lift[n] = v; liftMozgas[n] = { a: lift[n].t, b: v, k: performance.now() }; if (lassu) { liftAllas(lift[n], v); delete liftMozgas[n]; }
  $$(`[data-lift="${n}"] button`).forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); adatlap(); allapot();
}
$('#nezetek').onclick = e => { const n = e.target.dataset.nezet; if (n === 'agy') { all.egyedul = false; nezet('persp', { cel: AGY, gomb: 'agy' }); adatlap(); } else if (n === 'halo') { all.egyedul = false; nezet('persp', { cel: HALOV, gomb: 'halo', fov: 68 }); adatlap(); } else if (n) { if (n !== 'persp') all.egyedul = false; nezet(n, n === 'elol' && all.sor === 0 ? { sor: 2 } : {}); adatlap(); } };
$('#alnezet').onclick = e => { const s = +e.target.dataset.sor; if (s) nezet('elol', { sor: s }); };
$('#valaszto').onclick = e => { const n = +e.target.dataset.n; if (n) valaszt(all.val === n ? null : n); };
$('#fulek').onclick = e => e.target.role === 'tab' && ful(e.target);
$('#fulek').onkeydown = e => { const L = $$('#fulek button'), i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); ful(b); } };
$$('[data-lift]').forEach(d => { d.onclick = e => e.target.dataset.v && liftre(+d.dataset.lift, +e.target.dataset.v); });
$('#adatlap').onclick = e => {
  const m = e.target.dataset.m, r = e.target.dataset.r, c = M.SZEKRENYEK[all.val - 1];
  if (r) {                                                       // polc helyett fiók vagy vissza
    const L = gyart.fiok[c.n] ||= Array(G.rekesz(c)).fill(0); L[r] = L[r] ? 0 : 1; ment(); $('#adat-kesz').replaceChildren(); $('#gy-kesz').replaceChildren(); fiokEpit(c); adatlap(); allapot(); gyartas(); $(`[data-r="${r}"]`)?.focus(); return;
  }
  if (elemKattint(e)) return;
  if (e.target.dataset.szer) { const d = $('#adat-kesz'); d.dataset.n = c.n; szerPdf(d, c.n); return; }
  if (e.target.dataset.gyt !== undefined) { const d = $('#adat-kesz'); d.dataset.n = c.n; gyartPdf(d, c.n, e.target.dataset.gyt); return; }
  if (!m) return;
  if (m === 'elol') nezet('elol', { cab: c.n });
  if (m === 'kilincs') { all.egyedul = false; fiokra(fiok.filter(f => f.n === 2 && f.kod % 2 === 0), 1); nezet('persp', { gomb: '', cel: { p: v3([640, 1065, 1230]), t: v3([170, 1055, 1850]) } }); return; }
  if (m === 'lift') liftre(c.n, +!all.lift[c.n]);
  if (m === 'fiok') { const L = fiok.filter(f => f.n === c.n); fiokra(L, +!L.some(f => f.cel)); }
  if (m === 'egyedul' || m === 'kozel') {
    if (m === 'egyedul') all.egyedul = !all.egyedul;
    if (m === 'kozel' || all.egyedul) {
      const t = kozep(c), f = new THREE.Vector3(...M.elore(c)), o = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(c.dir === '-z' ? -1 : 1);
      const r = Math.max(3.6, 3.9 / Math.min(1.1, vaszon.clientWidth / vaszon.clientHeight));
      if (m === 'kozel' && !all.egyedul && c.n !== 2 && c.dir !== '-z') f.y = .42; else f.y = .28;
      nezet('persp', { cel: { t, p: t.clone().addScaledVector(f, r).addScaledVector(o, r * .5) } });
    } else allapot();
    adatlap();
  }
};
for (const [id, k] of [['spot', 'spot'], ['ruha', 'ruha'], ['fal', 'fal'], ['szam', 'szam'], ['meret', 'meret'], ['el', 'el'], ['tamasz', 'tamasz'], ['halo', 'halo'], ['fuggony', 'fuggony'], ['akusztika', 'akusztika'], ['ajto', 'ajto']]) $('#k-' + id).onchange = e => { all[k] = e.target.checked; allapot(); };
function panelInfo() {
  const p = panelAdat, r = [`${p.db} lamella, a tényleges köz ${szam(p.koz)} mm.`];
  if (p.vagott.length) r.push(`A falnál vágott lamella: ${p.vagott.map(w => szam(Math.round(w))).join(' és ')} mm széles.`);
  $('#panel-info').textContent = r.join(' ');
}
$$('[data-panel]').forEach(i => {
  const k = i.dataset.panel; [i.min, i.max] = M.PANEL_HAT[k]; i.value = panelM[k];
  i.onchange = () => {
    const [a, b] = M.PANEL_HAT[k], v = i.value === '' ? panelM[k] : Math.min(b, Math.max(a, +i.value));
    panelM[k] = v; if (panelM.filc > panelM.vastag - 1) { if (k === 'filc') panelM.vastag = v + 1; else panelM.filc = Math.max(2, v - 1); }
    panelRajz();
  };
});
function panelRajz() {
  $$('[data-panel]').forEach(i => { i.value = panelM[i.dataset.panel]; }); panelHalo.userData.epit(); panelInfo(); ment();
}
$('#panel-alap').onclick = () => { Object.assign(panelM, M.PANEL); panelRajz(); };
panelInfo();
$('#k-feny').oninput = e => { all.feny = +e.target.value; allapot(); };

/* ---------- kattintás, séta ---------- */
const sug = new THREE.Raycaster(); let le = null;
vaszon.addEventListener('pointerdown', e => { le = { x: e.clientX, y: e.clientY, id: e.pointerId, u: 0, lx: e.clientX, ly: e.clientY }; if (all.nezet === 'seta') vaszon.setPointerCapture(e.pointerId); });
vaszon.addEventListener('pointermove', e => {
  if (!le || le.id !== e.pointerId) return;
  const dx = e.clientX - le.lx, dy = e.clientY - le.ly; le.lx = e.clientX; le.ly = e.clientY; le.u += Math.abs(dx) + Math.abs(dy);
  if (all.nezet === 'seta') { jar.yaw += dx * .0042; jar.pitch = Math.max(-1.35, Math.min(1.35, jar.pitch + dy * .0042)); frissit(); }
});
vaszon.addEventListener('pointercancel', () => { le = null; });
vaszon.addEventListener('pointerup', e => {
  const l = le; le = null; if (!l || l.id !== e.pointerId || l.u > (e.pointerType === 'touch' ? 14 : 6) || e.button) return;
  const r = vaszon.getBoundingClientRect();
  if (all.elem) { elemKoppint((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); return; }
  sug.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kam);
  const cel = [...csop].filter(([k, g]) => g.visible).flatMap(([, g]) => g.children.filter(m => m.isMesh && m.visible && Object.values(ANYAG).includes(m.material))).concat(fiok.filter(f => csoport('c' + f.n).visible).flatMap(f => f.g.children.filter(m => m.userData.cab)));
  const h = sug.intersectObjects(cel, true).find(q => !q.object.isLine), n = h?.object.userData.cab ?? null;
  if (h?.object.userData.ajto || h?.object.parent.userData.ajto) { ajtora(+!all.ajtoNyit); return; }
  if (h?.object.userData.fiok) { fiokra([h.object.userData.fiok]); if (all.val === n) return; }
  valaszt(n); if (n) ful($('#f1'));
});
const akadaly = [...M.SZEKRENYEK.map(c => { const a = M.hely(c, 0, 0, 0), b = M.hely(c, c.w, c.d, 0); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])]; }), [2050, 2068, 0, 1820]].map(r => r.map(v => v * mm));
const szabad = (x, z) => { const r = .17; return x > r && x < 5.15 - r && z > r && z < 3 - r && ![...akadaly, ...(all.ajto && ajtoT < .7 ? [AJTOFAL] : []), ...(all.halo ? HALOFAL : [])].some(a => x > a[0] - r && x < a[1] + r && z > a[2] - r && z < a[3] + r); };
const AJTOFAL = [2.1, 2.15, 1.81, 2.61], HALOFAL = [[M.HALO.agy.x0, M.HALO.agy.x1, 0, M.HALO.agy.z1], ...M.HALO.szekrenyek.map(([a, b]) => [a, b, 0, M.HALO.sz.m])].map(q => q.map(v => v * mm));
const BILL = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', KeyD: 'd', ArrowLeft: 'q', ArrowRight: 'e', KeyQ: 'q', KeyE: 'e' };
addEventListener('keydown', e => { const k = BILL[e.code]; if (all.nezet !== 'seta' || !k || e.target.closest('aside') || e.ctrlKey || e.metaKey) return; jar.gomb.add(k); e.preventDefault(); });
addEventListener('keyup', e => jar.gomb.delete(BILL[e.code])); addEventListener('blur', () => jar.gomb.clear());
$$('#iranyok button').forEach(b => { const k = b.dataset.ir; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); jar.gomb.add(k); }; b.onpointerup = b.onpointercancel = () => jar.gomb.delete(k);
  b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') jar.gomb.add(k); }; b.onkeyup = b.onblur = () => jar.gomb.delete(k); });
vaszon.addEventListener('wheel', e => { if (all.nezet === 'seta') { e.preventDefault(); lep(-Math.sign(e.deltaY) * .12, 0); } }, { passive: false });
function lep(el, ol) {
  const s = Math.sin(jar.yaw), c = Math.cos(jar.yaw), p = kp.position, nx = p.x - s * el + c * ol, nz = p.z - c * el - s * ol;
  if (szabad(nx, p.z)) p.x = nx; if (szabad(p.x, nz)) p.z = nz; frissit();
}

/* ---------- ciklus ---------- */
let elozo = performance.now(); const seg = new THREE.Vector3();
function meretez() {
  const w = vaszon.parentElement.clientWidth, h = vaszon.parentElement.clientHeight; if (!w || !h) return;
  rajz.setSize(w, h, false); kp.aspect = w / h; kp.updateProjectionMatrix(); ortoKeret(); frissit();
}
new ResizeObserver(meretez).observe($('#ter'));
function kor(most) {
  const dt = Math.min(.05, (most - elozo) / 1000); elozo = most;
  if (tw) { const k = Math.min(1, (most - tw.k) / 700), s = k * k * (3 - 2 * k); kp.position.lerpVectors(tw.p0, tw.p, s); vez.target.lerpVectors(tw.t0, tw.t, s); if (k >= 1) tw = null; frissit(); }
  for (const n in liftMozgas) { const m = liftMozgas[n], k = Math.min(1, (most - m.k) / 1500), s = k * k * (3 - 2 * k); liftAllas(lift[n], m.a + (m.b - m.a) * s); if (k >= 1) delete liftMozgas[n]; }
  for (const [i, m] of fiokMozgas) { const k = Math.min(1, (most - m.k) / 900); fiokAllas(i, m.a + (m.b - m.a) * k * k * (3 - 2 * k)); if (k >= 1) fiokMozgas.delete(i); }
  if (ajtoMozgas) { const m = ajtoMozgas, k = Math.min(1, (most - m.k) / 1300), s = k * k * (3 - 2 * k); ajtoAllas(m.a + (m.b - m.a) * s); if (k >= 1) ajtoMozgas = null; }
  if (all.nezet === 'seta') {
    const g = jar.gomb;
    if (g.size) { const v = 1.25 * dt; jar.yaw += ((g.has('q') ? 1 : 0) - (g.has('e') ? 1 : 0)) * 1.7 * dt; lep(((g.has('w') ? 1 : 0) - (g.has('s') ? 1 : 0)) * v, ((g.has('d') ? 1 : 0) - (g.has('a') ? 1 : 0)) * v); }
    kp.rotation.set(jar.pitch, jar.yaw, 0, 'YXZ');
  } else vez.update();
  if (kell) {
    kell = false; for (const n in KINT) { const g = csoport(n); g.visible = !!g.userData.kell && !KINT[n](kam.position); }
    rajz.render(all.elem ? gySz : szin, kam);
    const w = vaszon.clientWidth, h = vaszon.clientHeight;
    for (const [p, s] of cimkek) { seg.copy(p).project(kam); const jo = Math.abs(seg.z) < 1; s.style.visibility = jo ? '' : 'hidden'; s.style.transform = `translate(${((seg.x + 1) / 2 * w).toFixed(1)}px,${((1 - seg.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; }
  }
  requestAnimationFrame(kor);
}
Promise.all([U.tA.value.userData.kesz, U.tB.value.userData.kesz]).then(() => {
  meretez(); adatlap(); kp.position.copy(AGY.p); vez.target.copy(AGY.t);
  if (vaszon.clientWidth / vaszon.clientHeight < 1.15) PERSP.p.sub(PERSP.t).multiplyScalar(1.3).add(PERSP.t), AGY.p.sub(AGY.t).multiplyScalar(1.45).add(AGY.t), kp.position.copy(AGY.p);
  nezet('persp', { cel: AGY, gomb: 'agy' }); $('#betolt').hidden = true; mentKesz = true; ment(); requestAnimationFrame(kor);
}, () => { $('#betolt').textContent = 'A fénytérkép nem töltődött be. Frissítsd az oldalt.'; });
