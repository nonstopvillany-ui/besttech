// A terv adatai és a helyiség mértana. Minden méret mm-ben. A helyiség pontjai felülnézetben az óramutató járása szerint: a fal bal végétől indul, ha belülről nézzük.
export const SZIN = { feher: ['Fehér', '#f1f0ec'], tortfeher: ['Törtfehér', '#e9e3d6'], homok: ['Homok', '#d3c6b0'], szurke: ['Szürke', '#a9aaa7'], antracit: ['Antracit', '#3a3e42'], fekete: ['Fekete', '#1f2021'], zold: ['Sötétzöld', '#3f5247'], kek: ['Sötétkék', '#33465a'], terra: ['Terrakotta', '#a9634a'], tolgy: ['Natúr tölgy', '#d9b88b', 1], sotettolgy: ['Sötét tölgy', '#8c6743', 1], dio: ['Dió', '#6d4a33', 1] };
export const FALSZIN = { feher: ['Fehér', '#f6f4ef'], krem: ['Krém', '#efe6d6'], szurke: ['Világosszürke', '#d8d8d5'], homok: ['Homok', '#d9ccb8'], zsalya: ['Zsálya', '#b7c0ac'], kek: ['Púderkék', '#b5c4cf'], terra: ['Terrakotta', '#c08a72'], antracit: ['Antracit', '#4a4e52'] };
export const PADLO = { tolgy: 'Tölgy parketta', dio: 'Sötét parketta', marvany: 'Márványmintás lap', szurke: 'Szürke járólap', beton: 'Beton' };
export const KILINCS = { fekete: ['Fekete', '#1d1d1d'], nikkel: ['Matt nikkel', '#b9b6b0'], rez: ['Sárgaréz', '#b08d4f'], feher: ['Fehér', '#f2f2f0'] };
export const FOGOK = { nincs: ['Nincs, nyomásra nyílik', 0], rud160: ['Rúd, 160 mm', 160], rud320: ['Rúd, 320 mm', 320], gomb: ['Gomb', 30] };
export const NYILAS = { ajto: { n: 'Ajtó', sz: 900, mag: 2100, also: 0 }, ablak: { n: 'Ablak', sz: 1200, mag: 1400, also: 900 }, atjaro: { n: 'Átjáró', sz: 1000, mag: 2200, also: 0 } };
export const LAMPA = { spot: { n: 'Spotlámpa', lm: 400 }, panel: { n: 'Mennyezeti lámpa', lm: 1800 }, fuggo: { n: 'Függőlámpa', lm: 1000 } };
export const DEKOR = { noveny: { n: 'Növény', sz: 500, mely: 500, mag: 1200, y: 0 }, kep: { n: 'Kép a falon', sz: 800, mely: 30, mag: 600, y: 1200, fal: 1 }, tukor: { n: 'Tükör', sz: 600, mely: 25, mag: 1600, y: 300, fal: 1 }, tv: { n: 'TV', sz: 1230, mely: 60, mag: 710, y: 900, fal: 1 }, szonyeg: { n: 'Szőnyeg', sz: 2000, mely: 1400, mag: 12, y: 0 }, asztal: { n: 'Asztal', sz: 1400, mely: 800, mag: 750, y: 0 }, szek: { n: 'Szék', sz: 450, mely: 500, mag: 850, y: 0 }, agy: { n: 'Ágy', sz: 1600, mely: 2050, mag: 900, y: 0, fal: 1 }, kanape: { n: 'Kanapé', sz: 2100, mely: 900, mag: 800, y: 0, fal: 1 }, fuggony: { n: 'Függöny', sz: 1600, mely: 120, mag: 2500, y: 50, fal: 1 } };

let n = 0; export const ujId = () => Date.now().toString(36) + (n++).toString(36);
export const masol = o => JSON.parse(JSON.stringify(o));
const teglalap = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]];
export const alak = { teglalap: () => teglalap(4000, 3200), l: () => [[0, 0], [4800, 0], [4800, 2000], [2800, 2000], [2800, 3800], [0, 3800]] };
export const ujTerv = nev => ({ v: 1, nev, szoba: { p: alak.teglalap(), mag: 2700, fal: 'feher', falak: {}, padlo: 'tolgy' }, nyil: [], lampa: [], butor: [], dekor: [], alap: { korpusz: 'feher', front: 'antracit', el: 1, fogo: 'rud160', res: 2, sin: 13, hatul: 10, megj: '' } });

const K = (v, a, f) => Math.min(f, Math.max(a, v));
export const falak = t => { const P = t.szoba.p; return P.map((a, i) => { const b = P[(i + 1) % P.length], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / h, (b[1] - a[1]) / h]; return { i, a, b, h, d, n: [-d[1], d[0]] }; }); };
export const terulet = P => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const metsz = (a, b, c, d) => { const k = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0; };
// jó-e a helyiség alakja: nem metszi önmagát, és nincs túl rövid fala
export function joAlak(P) { if (P.length < 3 || terulet(P) < 5e5) return false; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 50) return false; for (let j = i + 2; j < P.length; j++) if (!(i === 0 && j === P.length - 1) && metsz(a, b, P[j], P[(j + 1) % P.length])) return false; } return true; }
export const benn = (P, [x, z]) => { let b = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, c] = P[i], [d, e] = P[j]; if (c > z !== e > z && x < (d - a) * (z - c) / (e - c) + a) b = !b; } return b; };
// fal hossza: a fal végpontja és a következő sarok együtt mozdul, így a derékszögek megmaradnak
export function falHossz(t, i, h) { const f = falak(t)[i], P = masol(t.szoba.p), q = h - f.h, k = P.length; for (const j of k > 3 ? [i + 1, i + 2] : [i + 1]) { P[j % k][0] += f.d[0] * q; P[j % k][1] += f.d[1] * q; } return P.map(p => p.map(v => Math.round(v * 10) / 10)); }
export function falTores(t, i) { const f = falak(t)[i], P = masol(t.szoba.p), q = (u, v) => [f.a[0] + f.d[0] * u + f.n[0] * v, f.a[1] + f.d[1] * u + f.n[1] * v].map(Math.round); P.splice(i + 1, 0, q(f.h / 2, 0), q(f.h / 2, 300)); P[(i + 3) % P.length] = q(f.h, 300); return P; }

// egy tárgy helye: a hátsó bal sarka (belülről nézve), iránya és a befelé mutató merőleges
export function helyzet(t, o) {
  if (o.fal >= 0) { const F = falak(t), f = F[Math.min(o.fal, F.length - 1)]; return { o: [f.a[0] + f.d[0] * o.hely, f.a[1] + f.d[1] * o.hely], d: f.d, n: f.n }; }
  const s = (o.fok || 0) * Math.PI / 180, d = [Math.cos(s), Math.sin(s)], q = [-d[1], d[0]]; return { o: [o.x - d[0] * o.sz / 2 - q[0] * o.mely / 2, o.z - d[1] * o.sz / 2 - q[1] * o.mely / 2], d, n: q };
}
export const kozep = (t, o) => { const h = helyzet(t, o); return [h.o[0] + h.d[0] * o.sz / 2 + h.n[0] * o.mely / 2, h.o[1] + h.d[1] * o.sz / 2 + h.n[1] * o.mely / 2]; };
const negy = (h, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [h.o[0] + h.d[0] * u + h.n[0] * v, h.o[1] + h.d[1] * u + h.n[1] * v]);
const metszik = (A, B) => { for (const S of [A, B]) for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4], n = [a[1] - b[1], b[0] - a[0]], v = X => X.map(p => p[0] * n[0] + p[1] * n[1]), p = v(A), q = v(B); if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false; } return true; };

// legközelebbi fal és hely rajta egy ponthoz
export function legkozelebb(t, [x, z]) { let j = null; for (const f of falak(t)) { const u = K((x - f.a[0]) * f.d[0] + (z - f.a[1]) * f.d[1], 0, f.h), v = (x - f.a[0]) * f.n[0] + (z - f.a[1]) * f.n[1], q = Math.hypot(x - f.a[0] - f.d[0] * u, z - f.a[1] - f.d[1] * u); if (!j || q < j.tav) j = { i: f.i, u, v, tav: q }; } return j; }
const osszeer = (a, b) => (a.y || 0) < (b.y || 0) + b.mag && (b.y || 0) < (a.y || 0) + a.mag;
// falra igazítás: a falvégekhez és a szomszéd bútorokhoz tapad
export function tapad(t, o, i, hely, tur = 60) {
  const f = falak(t)[i], H = [0, f.h - o.sz]; for (const b of [...t.butor, ...t.dekor]) if (b !== o && b.id !== o.id && b.fal === i) H.push(b.hely + b.sz, b.hely - o.sz, b.hely);
  const j = H.reduce((s, q) => Math.abs(q - hely) < Math.abs(s - hely) ? q : s, 1e9); return Math.round(K(Math.abs(j - hely) < tur ? j : Math.round(hely / 10) * 10, 0, Math.max(0, f.h - o.sz)));
}
const nyilRect = (t, q, mely) => negy(helyzet(t, { fal: q.fal, hely: q.hely }), 1, q.sz - 1, 0, mely);
const nyilBaj = (t, o) => t.nyil.find(q => q.t === 'ablak' ? (o.y || 0) + o.mag > q.also + 5 && (o.y || 0) < q.also + q.mag && metszik(nyilRect(t, q, 60), negy(helyzet(t, o), 1, o.sz - 1, 0, o.mely)) : metszik(nyilRect(t, q, q.t === 'ajto' ? q.sz : 300), negy(helyzet(t, o), 1, o.sz - 1, 1, o.mely - 1)));
export const kilog = (t, o) => { const R = negy(helyzet(t, o), 2, o.sz - 2, 2, o.mely - 2); return R.some(p => !benn(t.szoba.p, p)) || t.szoba.p.some(p => benn(R, p)); };
const utkoz = (t, o, L) => L.find(b => b.id !== o.id && osszeer(o, b) && metszik(negy(helyzet(t, o), 1, o.sz - 1, 1, o.mely - 1), negy(helyzet(t, b), 1, b.sz - 1, 1, b.mely - 1)));
// az első szabad hely a falakon; ha nincs, a helyiség közepén áll meg
export function szabadHely(t, o, elso = 0) {
  const F = falak(t); for (let k = 0; k < F.length; k++) { const f = F[(elso + k) % F.length]; for (const h of [...new Set([0, ...t.butor.filter(b => b.fal === f.i).map(b => b.hely + b.sz), ...t.nyil.filter(b => b.fal === f.i).map(b => b.hely + b.sz), ...Array.from({ length: Math.ceil(f.h / 100) }, (_, i) => i * 100)])].sort((a, b) => a - b)) { const q = { ...o, fal: f.i, hely: h }; if (h + o.sz <= f.h + .5 && !kilog(t, q) && !utkoz(t, q, t.butor) && !nyilBaj(t, q)) return { fal: f.i, hely: h }; } }
  const X = t.szoba.p.map(p => p[0]), Z = t.szoba.p.map(p => p[1]); return { fal: -1, x: (Math.min(...X) + Math.max(...X)) / 2, z: (Math.min(...Z) + Math.max(...Z)) / 2, fok: 0 };
}
export const nevek = L => L.map(b => b.nev);
// figyelmeztetések a helyiség és a bútorok helye szerint: [azonosító, szöveg]
export function helyGond(t) {
  const G = [], F = falak(t);
  for (const q of t.nyil) { const n = NYILAS[q.t].n; if (q.hely < 0 || q.hely + q.sz > F[q.fal].h + .5) G.push([q.id, `${n}: nem fér el a falon.`]); if (q.also + q.mag > t.szoba.mag) G.push([q.id, `${n}: magasabb, mint a helyiség.`]); for (const r of t.nyil) if (r !== q && r.id > q.id && r.fal === q.fal && r.hely < q.hely + q.sz && q.hely < r.hely + r.sz && r.also < q.also + q.mag && q.also < r.also + r.mag) G.push([q.id, `${n} és ${NYILAS[r.t].n.toLowerCase()}: egymásba ér.`]); }
  for (const b of t.butor) {
    if ((b.y || 0) + b.mag > t.szoba.mag) G.push([b.id, `${b.nev}: ${Math.round((b.y || 0) + b.mag - t.szoba.mag)} mm-rel magasabb, mint a helyiség.`]); else if (!b.y && Math.hypot(b.mag, b.mely) > t.szoba.mag && b.mag > 2000) G.push([b.id, `${b.nev}: fektetve összeszerelve nem állítható fel, helyben állva kell összerakni.`]);
    if (kilog(t, b)) G.push([b.id, `${b.nev}: kilóg a helyiségből.`]);
    const u = t.butor.filter(q => q.id > b.id).find(q => utkoz(t, b, [q])); if (u) G.push([b.id, `${b.nev} és ${u.nev}: egymásba ér.`]);
    const d = utkoz(t, b, t.dekor.filter(q => q.t !== 'szonyeg')); if (d) G.push([b.id, `${b.nev}: útban van neki ez: ${DEKOR[d.t].n.toLowerCase()}.`]);
    const q = nyilBaj(t, b); if (q) G.push([b.id, `${b.nev}: ${q.t === 'ablak' ? 'eltakarja az ablakot' : q.t === 'ajto' ? 'az ajtó útjában áll' : 'az átjáró előtt áll'}.`]);
    const el = { ...b, id: b.id }, R = negy(helyzet(t, el), 5, b.sz - 5, b.mely + 5, b.mely + 450); if (vanFront(b.b) && (R.some(p => !benn(t.szoba.p, p)) || t.butor.some(q => q !== b && osszeer(b, q) && metszik(R, negy(helyzet(t, q), 1, q.sz - 1, 1, q.mely - 1))))) G.push([b.id, `${b.nev}: 450 mm-nél kevesebb a hely előtte, az ajtók és fiókok nem nyílnak ki rendesen.`]);
  }
  return G;
}
export const vanFront = n => !!n && (!!n.ajto || n.t === 'fiok' || (n.gy || []).some(vanFront));

// beolvasott terv ellenőrzése: csak a várt alakú adat mehet tovább
export function rendben(q) {
  try {
    const a = ujTerv(''), sz = (v, d, al = 0, fe = 20000) => Number.isFinite(+v) && v !== null && v !== '' ? K(+v, al, fe) : d, st = (v, d, h = 80) => typeof v === 'string' ? v.slice(0, h) : d, bol = (v, o, d) => typeof v === 'string' && Object.hasOwn(o, v) ? v : d, L = v => Array.isArray(v) ? v.slice(0, 300) : [];
    const P = L(q.szoba.p).map(p => [sz(p[0], 0, -1e5, 1e5), sz(p[1], 0, -1e5, 1e5)]); if (!joAlak(P)) return null; const id = o => st(o.id, ujId(), 30).replace(/[^\w-]/g, '') || ujId(), hol = o => { const f = Number.isInteger(o.fal) && o.fal >= 0 && o.fal < P.length ? o.fal : -1; return f < 0 ? { fal: -1, x: sz(o.x, 0, -1e5, 1e5), z: sz(o.z, 0, -1e5, 1e5), fok: sz(o.fok, 0, -360, 360) } : { fal: f, hely: sz(o.hely, 0) }; };
    const fa = (o, m = 0) => { if (!o || typeof o !== 'object' || m > 6) return { t: 'ures' }; const k = { ...(['bal', 'jobb', 'dupla', 'fel'].includes(o.ajto) ? { ajto: o.ajto } : {}) }; if ((o.o === 'v' || o.o === 'h') && L(o.gy).length > 1) { const gy = L(o.gy).slice(0, 12).map(c => fa(c, m + 1)); return { ...k, o: o.o, gy, a: gy.map((_, i) => o.a?.[i] > 0 ? sz(o.a[i], null, 20, 4000) : null) }; } const t = ['ures', 'polc', 'fiok', 'rud'].includes(o.t) ? o.t : 'ures'; return { ...k, t, ...(t === 'polc' || t === 'fiok' ? { db: Math.round(sz(o.db, 1, 1, 12)) } : {}), ...(t === 'fiok' && o.fm ? { fm: st(o.fm, '', 60) } : {}) }; };
    const t = { v: 1, nev: st(q.nev, 'Terv'), szoba: { p: P, mag: sz(q.szoba.mag, 2700, 1500, 6000), fal: bol(q.szoba.fal, FALSZIN, 'feher'), falak: Object.fromEntries(Object.entries(q.szoba.falak || {}).filter(([i, s]) => +i >= 0 && +i < P.length && Object.hasOwn(FALSZIN, s))), padlo: bol(q.szoba.padlo, PADLO, 'tolgy') } };
    t.nyil = L(q.nyil).filter(o => Object.hasOwn(NYILAS, o.t) && o.fal >= 0 && o.fal < P.length).map(o => ({ id: id(o), t: o.t, fal: +o.fal, hely: sz(o.hely, 0), sz: sz(o.sz, 900, 100, 8000), mag: sz(o.mag, 2100, 100, 5000), also: sz(o.also, 0, 0, 4000), nyit: ['bal', 'jobb', 'tolo'].includes(o.nyit) ? o.nyit : 'bal', szin: bol(o.szin, SZIN, 'feher'), kil: bol(o.kil, KILINCS, 'fekete') }));
    t.lampa = L(q.lampa).filter(o => Object.hasOwn(LAMPA, o.t)).map(o => ({ id: id(o), t: o.t, x: sz(o.x, 0, -1e5, 1e5), z: sz(o.z, 0, -1e5, 1e5), lm: sz(o.lm, 400, 0, 10000), k: sz(o.k, 3000, 2000, 6500), log: sz(o.log, 900, 100, 3000) }));
    t.butor = L(q.butor).map(o => ({ id: id(o), nev: st(o.nev, 'Szekrény'), ...hol(o), y: sz(o.y, 0, 0, 4000), sz: sz(o.sz, 800, 150, 6000), mag: sz(o.mag, 800, 150, 4000), mely: sz(o.mely, 560, 100, 1500), lab: sz(o.lab, 0, 0, 300), munka: [28, 38].includes(o.munka) ? o.munka : 0, hat: o.hat !== false, led: !!o.led, korpusz: bol(o.korpusz, SZIN, ''), front: bol(o.front, SZIN, ''), b: fa(o.b) }));
    t.dekor = L(q.dekor).filter(o => Object.hasOwn(DEKOR, o.t)).map(o => ({ id: id(o), t: o.t, ...hol(o), y: sz(o.y, 0, 0, 4000), sz: sz(o.sz, 500, 20, 6000), mely: sz(o.mely, 500, 5, 6000), mag: sz(o.mag, 500, 5, 4000), szin: bol(o.szin, SZIN, '') }));
    const A = q.alap || {}; t.alap = { korpusz: bol(A.korpusz, SZIN, 'feher'), front: bol(A.front, SZIN, 'antracit'), el: [.4, 1, 2].includes(A.el) ? A.el : 1, fogo: bol(A.fogo, FOGOK, 'rud160'), res: sz(A.res, 2, 1, 5), sin: sz(A.sin, 13, 5, 30), hatul: sz(A.hatul, 10, 0, 100), megj: st(A.megj, '', 1000) };
    const volt = new Set(); for (const o of [...t.nyil, ...t.lampa, ...t.butor, ...t.dekor]) { if (volt.has(o.id)) o.id = ujId(); volt.add(o.id); } return t;
  } catch { return null; }
}
