// A V13 terv szerkezeti modellje: minden lap külön alkatrész. Kizárólag az adatok.js méreteiből épül.
import { A, SOR, MODULOK, LIFT, TALCA, ULOKE, POLCSOR, PANEL, HELYISEG, FOGOK } from './adatok.js';
import { pantKoz, pantHely } from '../../kozos/pant.js';
export * from './adatok.js';
// Ahol a korpusz oldala kívülről látszik, ott dupla: belül a korpusz csavarozott oldallapja, kívül a színes takarólap. A takaró belülről kap rövid csavart, így kívül nincs csavarfej.
// A vastagsága a belső szélességből megy le, a külső méret és a front nem változik: az ajtó a takaró külsejéig fut.
export const TAKARO = 'Külső takarólap';
const V = A.lap, F = A.front, H = A.hatlap, G = A.frontHezag, Y0 = A.lab, Y1 = A.lab + A.also, Y2 = Y1 + A.felso;

export const felsoAlja = (be = {}) => POLCSOR.y0 - (be.aljlap === false ? 0 : V);      // a felső szekrénysor alja, a burkolólappal együtt

/* alkatrész: { id, k: korpusz kulcsa, tipus, nev, a, b: két átellenes sarok [x,y,z], anyag, mozgo?: mozgó egység kulcsa, reteg?: összeépített lapok száma }
   mozgó egység: { id, k, fajta: 'ajto'|'fiok'|'lift', ... } */
const LH = 40;                                                        // a lábazat hátrahúzása
const labazat = (L, u0, w, cd, veg, q0) => {
  L('Lábazat', 'Lábazati takaróléc', u0, veg ? w - LH : w, 5, A.lab - 2, cd - LH, cd - LH + V, 'front');
  if (veg) L('Lábazat', 'Lábazati takaróléc, oldalt', w - LH - V, w - LH, 5, A.lab - 2, q0, cd - LH, 'front');
};
// a felső takaróléc a korpusz síkjában áll, a frontok mögött, így belülről, a tetőlapon át felcsavarozható
const felsolec = (L, w, d, veg, q0) => {
  L('Takaróléc', 'Felső takaróléc', 0, w, Y2, A.belmagassag, d - F - V, d - F, 'front');
  if (veg) L('Takaróléc', 'Felső takaróléc, oldalt', w - V, w, Y2, A.belmagassag, q0, d - F - V, 'front');
};

export function epit(be = {}) {
  const al = [], mozgo = [], korpusz = [], fg = FOGOK[be.fogo] || FOGOK.rud160, fh = H => H < 500 ? Math.min(fg.h, 160) : fg.h;
  const uj = (k, tipus, nev, a, b, anyag, x = {}) => { al.push({ id: `${k}-${String(al.filter(q => q.k === k).length + 1).padStart(2, '0')}`, k, tipus, nev, a: a.map((v, i) => Math.min(v, b[i])), b: a.map((v, i) => Math.max(v, b[i])), anyag, ...x }); return al.at(-1); };
  const korp = (id, modul, nev, resz, a, b) => { korpusz.push({ id, modul, nev, resz, a, b }); return id; };

  for (const m of MODULOK) {
    const cd = m.d - F, X = q => SOR.hat - q, Z = u => m.z0 + u, w = m.w;                         // q: mélység hátulról, u: szélesség balról (a közlekedőből nézve)
    const doboz = k => (tipus, nev, u0, u1, y0, y1, q0, q1, anyag = 'korpusz', x) => uj(k, tipus, nev, [X(q1), y0, Z(u0)], [X(q0), y1, Z(u1)], anyag, x);
    const elozo = MODULOK[MODULOK.indexOf(m) - 1], kov = MODULOK[MODULOK.indexOf(m) + 1];
    // lábazat: elöl végig, a szabad végeknél oldalt is befordul; a sík mindenhol 40 mm-rel a korpusz mögött van, a beugró modulé a lépcsőig ér
    const labak = L => {
      for (const u of [45, w - (m.latszoJobb ? 105 : 85)]) for (const q of [45, cd - 85]) L('Lábazat', 'Állítható láb', u, u + 40, 0, A.lab, q, q + 40, 'lab');
      if (be.labazat) labazat(L, elozo?.latszoJobb ? -LH : 0, w, cd, m.latszoJobb, kov ? kov.d - F - LH : 0);
    };
    // felső takaróléc a szekrény teteje és a mennyezet között, a frontok síkjában
    const felso = L => { if (be.felsolec !== false) felsolec(L, w, m.d, m.latszoJobb, kov ? kov.d - F : 0); };
    // ajtó: névleges osztás u0..u1, y0..y1; a kész front minden oldalon 2 mm-rel kisebb
    const ajto = (k, u0, u1, y0, y1, pant, nev = 'Ajtólap') => {
      const id = `${k}/a${mozgo.filter(q => q.k === k && q.fajta === 'ajto').length + 1}`, L = doboz(k), bal = pant === 'bal';
      mozgo.push({ id, k, fajta: 'ajto', nev, forgas: [X(m.d), 0, Z(bal ? u0 + G : u1 - G)], jel: bal ? -1 : 1, osztas: [u1 - u0, y1 - y0] });
      L('Ajtólap', nev, u0 + G, u1 - G, y0 + G, y1 - G, cd, m.d, 'front', { mozgo: id, osztas: [u1 - u0, y1 - y0] });
      if (!fg.h) return; const h = fh(y1 - y0), yk = y0 >= 1400 && y1 - y0 > 500 ? y0 + 60 : y1 - y0 > 500 ? y1 - 60 - h : (y0 + y1 - h) / 2, uk = (bal ? u1 - 38 : u0 + 38) - fg.sz / 2;
      L('Vasalat', 'Fogantyú', uk, uk + fg.sz, yk, yk + h, m.d, m.d + fg.ki, 'fogo', { mozgo: id });
    };
    const ajtok = (k, y0, y1, mod) => mod === 'ket' ? (ajto(k, 0, w / 2, y0, y1, 'bal'), ajto(k, w / 2, w, y0, y1, 'jobb')) : ajto(k, 0, w, y0, y1, mod);
    const o = m.latszoJobb ? V : 0, b = w - o,                 // o: a látszó oldal takarólapja, b: a csavarozott korpusz szélessége
      KA = `${m.jel}-alsó`, KF = `${m.jel}-felső`;
    korp(KA, m.jel, `${m.jel} alsó korpusz`, 'also', [X(m.d), 0, Z(0)], [X(0), Y1, Z(w)]); korp(KF, m.jel, `${m.jel} felső korpusz`, 'felso', [X(m.d), Y1, Z(0)], [X(0), Y2, Z(w)]);

    if (m.sarok) {
      const L = doboz(KA), P = m.polc.alja, T = m.polc.teteje - V, ny = be.nyitott || 'mind', del = ny !== 'uloke';      // a sarokpolc a közlekedő felől mindig nyitott; mind: az előtér és az ülőke felől is
      labak(L);
      L('Fenéklap', 'Fenéklap', 0, w - V, Y0, Y0 + V, H, cd);
      L('Oldallap', 'Bal oldallap', 0, V, Y0 + V, P - V, H, cd);
      L('Oldallap', 'Jobb oldallap', b - V, b, Y0 + V, P - V, H, cd); L('Oldaltakaró', TAKARO, b, w, Y0, P - V, 0, cd, 'polc');
      L('Hátlap', 'Hátlap', 0, b, Y0, P - V, 0, H, 'hat');
      L('Tetőlap', 'Alsó szekrény tetőlapja', V, b - V, P - 2 * V, P - V, H, cd);      // fehér, hogy belülről ne a polc famintás alja látszódjon
      if (ny === 'eloter') L('Hátlap', 'Sarokpolc hátlapja', V, w, P, T, 0, V, 'polc');
      // a nyitott polc oldala egyetlen lap: a zárt rész tetején áll és a felső korpuszt tartja, a színe a korpusztól független
      L('Oldallap', 'Sarokpolc oldallapja', 0, V, P, T, 0, m.d, 'polc');
      if (!del) L('Oldallap', 'Sarokpolc jobb oldallapja', w - V, w, P, T, 0, m.d, 'polc');
      L('Fedőlap', 'Sarokpolc alja', 0, w, P - V, P, 0, m.d, 'polc');
      for (const y of m.alsoPolc) L('Polc', 'Polc', V, b - V, y, y + V, H, cd);
      L('Fedőlap', 'Sarokpolc fedőlapja', 0, w, T, m.polc.teteje, 0, m.d, 'polc');
      if (m.talca) [Y0, ...m.alsoPolc].forEach((y, i) => talca(KA, L, [V, b - V], y + V + TALCA.alul, cd, i));
      ajto(KA, 0, w, Y0, P - V, m.ajto);
      const K = doboz(KF); felso(K);
      // az ülőke felőli oldal famintás takarólapja a falpaneltől az élig; ha a sarokpolc arra nyílik, a nyílás szabadon marad
      const tu = HELYISEG.eloter.z0 + PANEL.vastag - m.z0, tt = felsoAlja(be), tak = (R, y0, y1) => R('Takarólap', 'Ülőke felőli takarólap', tu, w, y0, y1, -V, 0, 'polc');
      if (ny === 'eloter') tak(L, ULOKE.h, tt); else { tak(L, ULOKE.h, P); tak(K, T, tt); }
      K('Fenéklap', 'Fenéklap', 0, w - V, Y1, Y1 + V, H, cd); K('Tetőlap', 'Tetőlap', 0, w - V, Y2 - V, Y2, H, cd);
      K('Oldallap', 'Bal oldallap', 0, V, Y1 + V, Y2 - V, H, cd); K('Oldallap', 'Jobb oldallap', b - V, b, Y1 + V, Y2 - V, H, cd); K('Oldaltakaró', TAKARO, b, w, Y1, Y2, 0, cd, 'polc');
      K('Hátlap', 'Hátlap', 0, b, Y1, Y2, 0, H, 'hat');
      K('Polc', 'Kulcstároló teteje', V, b - V, m.kulcs - V / 2, m.kulcs + V / 2, H, cd);
      // kihúzható fiókok az ajtók mögött, három egyforma, 373 mm magas rekeszben, mindenhol azonos közzel: alul a kulcsoknak, a fölötte lévő két rekeszben az iratoknak
      let fi = 0; const rekesz = (y0, y1, db, aj, nev) => { const g = (y1 - y0 - db * TALCA.mag) / (db + 1); for (let i = 0; i < db; i++) talca(KF, K, [V, b - V], y0 + g + i * (TALCA.mag + g), cd, fi++, aj, nev, i + 1); };
      rekesz(Y1 + V, m.kulcs - V / 2, m.kulcsFiok, 1, 'Kulcsos fiók');
      rekesz(m.kulcs + V / 2, m.felsoPolc[0], m.iratFiok, 2, 'Alsó iratfiók'); rekesz(m.felsoPolc[0] + V, m.felsoPolc[1], m.iratFiok, 2, 'Felső iratfiók');
      for (const y of m.felsoPolc) K('Polc', 'Polc', V, b - V, y, y + V, H, cd);
      ajto(KF, 0, w, Y1, m.kulcs, m.ajto, 'Kulcstároló ajtaja'); ajto(KF, 0, w, m.kulcs, Y2, m.ajto);
      continue;
    }
    for (const [k, r, y0, y1] of [[KA, m.also, Y0, Y1], [KF, m.felso, Y1, Y2]]) {
      const L = doboz(k); if (r === m.also) labak(L); else felso(L);
      L('Fenéklap', 'Fenéklap', 0, w - o, y0, y0 + V, H, cd); L('Tetőlap', 'Tetőlap', 0, w - o, y1 - V, y1, H, cd);
      L('Oldallap', 'Bal oldallap', 0, V, y0 + V, y1 - V, H, cd); L('Oldallap', 'Jobb oldallap', b - V, b, y0 + V, y1 - V, H, cd); if (o) L('Oldaltakaró', TAKARO, b, w, y0, y1, 0, cd, 'front');
      L('Hátlap', 'Hátlap', 0, b, y0, y1, 0, H, 'hat');
      const kk = r.oszto ? [[V, w / 2 - V / 2], [w / 2 + V / 2, w - V]] : [[V, b - V]];
      if (r.oszto) L('Középosztó', 'Középosztó', w / 2 - V / 2, w / 2 + V / 2, y0 + V, y1 - V, H, cd);
      if (r.fakk) { let y = y0 + V; r.fakk.forEach((f, i) => {
        const n = r.talca === true ? r.fakk.length : r.talca || 0, s = i - r.fakk.length + n;      // s: hányadik tálcás sor alulról
        if (s >= 0) kk.forEach((q, j) => talca(k, L, q, y + TALCA.alul, cd, j * n + s, j + 1));
        y += f; if (i < r.fakk.length - 1) for (const [a, b] of kk) L('Polc', 'Polc', a, b, y, y + V, H, cd); y += V;
      }); }
      if (r.rud) L('Vasalat', 'Fix ruhafogasrúd', V, b - V, r.rud - 12, r.rud + 12, cd / 2 - 12, cd / 2 + 12, 'rud');
      if (r.lift) mozgo.push({ id: `${k}/lift`, k, fajta: 'lift', nev: 'Ruhalift', x: X(LIFT.hatul), z: [Z(V), Z(w - V)], y: LIFT.forgas });
      ajtok(k, y0, y1, r.ajto);
    }
    function talca(k, L, [u0, u1], y, mely, i, aj = 1, nev = 'Cipőtálca', sorsz = i + 1) {       // a tálca a szekrény teljes belső mélységét kitölti
      const id = `${k}/f${i + 1}`, a = u0 + TALCA.sin, b = u1 - TALCA.sin, q1 = mely, q0 = H + TALCA.hatul, M = { mozgo: id }, y1 = y + TALCA.mag, n = nev === 'Cipőtálca' ? 'Tálca' : /irat/.test(nev) ? 'Iratfiók' : nev;
      mozgo.push({ id, k, fajta: 'fiok', nev: `${nev} ${sorsz}`, ir: [-1, 0, 0], ut: q1 - q0 - TALCA.marad, ajto: `${k}/a${aj}` });
      L('Fióktest', `${n} oldala`, a, a + V, y, y1, q0, q1 - V, 'fa', M); L('Fióktest', `${n} oldala`, b - V, b, y, y1, q0, q1 - V, 'fa', M);
      L('Fióktest', `${n} eleje`, a, b, y, y1, q1 - V, q1, 'fa', M); L('Fióktest', `${n} hátulja`, a + V, b - V, y, y1, q0, q0 + V, 'fa', M);
      L('Fióktest', `${n} alja`, a + V, b - V, y, y + V, q0 + V, q1 - V, 'fa', M);
      for (const [p, q] of [[u0, a], [b, u1]]) L('Vasalat', 'Tálcasín', p + 1, q - 1, y + 5, y + 40, q0, q1 - V, 'fem', { sin: id });
    }
  }

  // Ülőke: öt önálló, 400 mm-es korpusz, fölöttük egyetlen 36 mm-es fedőlap
  const U = ULOKE, top = U.h - A.dupla, cd = U.d - F, fk = U.fiok;
  for (let i = 0; i < U.db; i++) {
    const k = korp(`Ü${i + 1}`, 'Ü', `Ülőke ${i + 1}. korpusz`, 'uloke', [U.x0 + i * U.osztas, 0, U.z0], [U.x0 + (i + 1) * U.osztas, top, U.z0 + U.d]), x0 = U.x0 + i * U.osztas, w = U.osztas;
    const L = (tipus, nev, u0, u1, y0, y1, q0, q1, anyag = 'korpusz', x) => uj(k, tipus, nev, [x0 + u0, y0, U.z0 + q0], [x0 + u1, y1, U.z0 + q1], anyag, x);
    const o = i === U.db - 1 ? V : 0, bw = w - o;
    for (const u of [45, w - (o ? 105 : 85)]) for (const q of [45, cd - 85]) L('Lábazat', 'Állítható láb', u, u + 40, 0, A.lab, q, q + 40, 'lab');
    if (be.labazat) labazat(L, 0, w, cd, !!o, 0);
    L('Fenéklap', 'Fenéklap', 0, w - o, Y0, Y0 + V, H, cd);
    L('Oldallap', 'Bal oldallap', 0, V, Y0 + V, top, H, cd); L('Oldallap', 'Jobb oldallap', bw - V, bw, Y0 + V, top, H, cd); if (o) L('Oldaltakaró', TAKARO, bw, w, Y0, top, 0, cd, 'front');
    L('Hátlap', 'Hátlap', 0, bw, Y0, top, 0, H, 'hat');
    L('Kötőlap', 'Kötőlap, elöl', V, bw - V, top - V, top, cd - 80, cd); L('Kötőlap', 'Kötőlap, hátul', V, bw - V, top - V, top, H, H + 80);
    const id = `${k}/f1`, M = { mozgo: id }, a = V + fk.sin, b = bw - V - fk.sin, y = Y0 + V + fk.alul, y1 = y + fk.mag, q0 = H + fk.hatul;
    mozgo.push({ id, k, fajta: 'fiok', nev: `Cipőfiók ${i + 1}`, ir: [0, 0, 1], ut: cd - q0 - fk.marad });
    L('Fiókfront', 'Fiókfront', G, w - G, Y0 + G, top - G, cd, U.d, 'front', { ...M, osztas: [w, top - Y0] });
    L('Fióktest', 'Fiók oldala', a, a + V, y, y1, q0, cd - V, 'fa', M); L('Fióktest', 'Fiók oldala', b - V, b, y, y1, q0, cd - V, 'fa', M);
    L('Fióktest', 'Fiók belső eleje', a, b, y, y1, cd - V, cd, 'fa', M); L('Fióktest', 'Fiók hátulja', a + V, b - V, y, y1, q0, q0 + V, 'fa', M);
    L('Fióktest', 'Fiók alja', a + V, b - V, y, y + V, q0 + V, cd - V, 'fa', M);
    if (fg.h) L('Vasalat', 'Fogantyú', w / 2 - fh(0) / 2, w / 2 + fh(0) / 2, top - 44 - fg.sz / 2, top - 44 + fg.sz / 2, U.d, U.d + fg.ki, 'fogo', M);
    for (const [p, q] of [[V, a], [b, bw - V]]) L('Vasalat', 'Fióksín', p + 1, q - 1, y + 20, y + 65, q0, cd - V, 'fem', { sin: id });
  }
  korp('Ü-tető', 'Ü', 'Ülőke fedőlapja', 'uloke', [U.x0, top, U.z0], [U.x0 + U.w, U.h, U.z0 + U.d]);
  uj('Ü-tető', 'Fedőlap', 'Ülőke fedőlapja', [U.x0, top, U.z0], [U.x0 + U.w, U.h, U.z0 + U.d], 'fa', { reteg: 2 });

  // Felső szekrénysor: egyetlen, falra rögzített korpusz öt ajtóval; a front a teljes mélységen belül van
  const R = POLCSOR, r1 = R.y0 + R.h, zf = R.z0 + R.d, k = korp('P', 'P', R.nev, 'felso', [R.x0, felsoAlja(be), R.z0], [R.x0 + R.w, r1, zf]);
  const P = (tipus, nev, u0, u1, y0, y1, z0, z1, anyag = 'korpusz', x) => uj(k, tipus, nev, [R.x0 + u0, y0, z0], [R.x0 + u1, y1, z1], anyag, x), zk = zf - F;
  P('Fenéklap', 'Fenéklap', 0, R.w - V, R.y0, R.y0 + V, R.z0 + H, zk); P('Tetőlap', 'Tetőlap', 0, R.w - V, r1 - V, r1, R.z0 + H, zk);
  P('Oldallap', 'Bal oldallap', 0, V, R.y0 + V, r1 - V, R.z0 + H, zk); P('Oldallap', 'Jobb oldallap', R.w - 2 * V, R.w - V, R.y0 + V, r1 - V, R.z0 + H, zk); P('Oldaltakaró', TAKARO, R.w - V, R.w, R.y0, r1, R.z0, zk, 'front');
  P('Hátlap', 'Hátlap', 0, R.w - V, R.y0, r1, R.z0, R.z0 + H, 'hat');
  if (be.aljlap !== false) P('Burkolólap', 'Alsó burkolólap', 0, R.w, R.y0 - V, R.y0, R.z0, zf, 'alj');
  if (be.felsolec !== false) felsolec((tipus, nev, u0, u1, y0, y1, q0, q1, anyag) => P(tipus, nev, u0, u1, y0, y1, R.z0 + q0, R.z0 + q1, anyag), R.w, R.d, true, 0);
  for (let u = R.osztas; u < R.w; u += R.osztas) P('Középosztó', 'Középosztó', u - V / 2, u + V / 2, R.y0 + V, r1 - V, R.z0 + H, zk);
  R.pant.forEach((pant, i) => {
    const id = `P/a${i + 1}`, u0 = i * R.osztas, u1 = u0 + R.osztas, bal = pant === 'bal', uk = (bal ? u1 - 38 : u0 + 38) - (fg.sz || 0) / 2;
    mozgo.push({ id, k, fajta: 'ajto', nev: `Felső ajtó ${i + 1}`, forgas: [R.x0 + (bal ? u0 + G : u1 - G), 0, zf], jel: bal ? -1 : 1, osztas: [R.osztas, R.h] });
    P('Ajtólap', 'Felső ajtó', u0 + G, u1 - G, R.y0 + G, r1 - G, zk, zf, 'front', { mozgo: id, osztas: [R.osztas, R.h] });
    if (fg.h) P('Vasalat', 'Fogantyú', uk, uk + fg.sz, R.y0 + 40, R.y0 + 40 + fh(0), zf, zf + fg.ki, 'fogo', { mozgo: id });
  });

  // pántok az ajtók tetejétől: kikerülik a polcokat és ahol lehet, a fiókokat; az egyforma ajtók lehetőleg egyforma furatot kapnak
  const cs = new Map(); for (const m of mozgo) if (m.fajta === 'ajto') {
    const p = al.find(q => q.mozgo === m.id && q.tipus === 'Ajtólap'), t = p.b[1], h = t - p.a[1], sav = L => L.filter(q => q.b[1] > p.a[1] && q.a[1] < t).map(q => [t - q.b[1], t - q.a[1]]), sajat = al.filter(q => q.k === m.k), kk = h, v = { p, h, tilt: sav(sajat.filter(q => ['Polc', 'Fenéklap', 'Tetőlap', 'Fedőlap'].includes(q.tipus))), lagy: sav(sajat.filter(q => q.tipus === 'Fióktest')) };
    if (cs.has(kk)) cs.get(kk).push(v); else cs.set(kk, [v]);
  }
  for (const L of cs.values()) { const koz = pantKoz(L); for (const v of L) { const egyedi = koz || pantKoz([v]); v.p.pantok = egyedi || pantKoz([v], false) || pantHely(v.h); v.p.pantSzuk = !egyedi; } }
  elzar(al); return { al, mozgo, korpusz };
}

/* ---------- lamellás falpanel ---------- */
// Felületenként: háttérlap és lamellák, a bejárat falától (x = 4310) kiosztva. A felső szekrénysor alatt ér véget, mellette a mennyezetig fut.
export function panel(be = {}) {
  const P = PANEL, E = HELYISEG.eloter, B = A.belmagassag, p = P.lamella + P.koz, ki = [], S = MODULOK.at(-1), U = ULOKE, alja = felsoAlja(be);
  const osztas = (a, b, veg) => { const L = []; for (let k = veg - P.lamella; k >= a - .01; k -= p) if (k + P.lamella <= b + .01) L.push(k); return L; };
  const t = (hely, tipus, a, b) => ki.push({ hely, tipus, a, b });
  // az ülőke mögött a fedőlap tetejétől, a szabad falszakaszon a padlótól
  for (const [x0, x1, y0, y1] of [[U.x0, U.x0 + U.w, U.h, alja], [U.x0 + U.w, E.x1, 0, B]]) {
    t('fal', 'hatter', [x0, y0, E.z0], [x1, y1, E.z0 + P.hatter]);
  }
  for (const k of osztas(U.x0, E.x1, E.x1)) { const jobb = k >= U.x0 + U.w, ut = !jobb && k + P.lamella > U.x0 + U.w; if (!ut) t('fal', 'lamella', [k, jobb ? 0 : U.h, E.z0 + P.hatter], [k + P.lamella, jobb ? B : alja, E.z0 + P.vastag]); }
  const x = SOR.hat, z1 = S.z0 + S.w;
  if (be.panelElol) for (const [y0, y1] of be.nyitott === 'uloke' ? [[A.lab, Y2]] : [[A.lab, S.polc.alja], [S.polc.teteje, Y2]]) {
    t('elol', 'hatter', [x - S.d, y0, z1], [x, y1, z1 + P.hatter]);
    for (const k of osztas(x - S.d, x, x)) t('elol', 'lamella', [k, y0, z1 + P.hatter], [k + P.lamella, y1, z1 + P.vastag]);
  }
  return ki;
}
export function fogasok() {
  const f = PANEL.fogas, n = f.db - 1;
  return Array.from({ length: f.db }, (_, i) => [f.x[0] + (f.x[1] - f.x[0]) * i / n, f.y[i % 2], HELYISEG.eloter.z0 + PANEL.vastag]);
}

/* ---------- élzárás ---------- */
// p.el: a lap élzárt élei [tengely, irány] alakban. Az az él kap élzárót, amelyik kész állapotban vagy nyitott ajtónál látszik:
// nem kap a másik laphoz vagy falhoz érő, a hátrafelé és a lefelé néző él, a szekrény teteje, a hátlap; a front körben kap.
function elzar(al) {
  const L = al.filter(p => ANYAGNEV[p.anyag] !== 'Vasalat'), falnal = (i, s, v) => i === 0 && s > 0 && v > SOR.hat - 1 && v < SOR.hat + 1 || i === 2 && s < 0 && (v < 1031 || v > 3019 && v < 3045);
  for (const p of L) {
    p.el = []; if (p.anyag === 'hat') continue; const m = p.a.map((v, i) => p.b[i] - v), t = m.indexOf(Math.min(...m)), oldalt = /^[ÜP]/.test(p.k);
    for (const i of [0, 1, 2]) if (i !== t) for (const s of [1, -1]) {
      if (p.osztas) { p.el.push([i, s]); continue; }
      const v = s > 0 ? p.b[i] : p.a[i], hatra = oldalt ? i === 2 && s < 0 : i === 0 && s > 0;
      if (hatra || i === 1 && (s < 0 || v > 2700) || falnal(i, s, v) || p.nev === 'Kötőlap, hátul') continue;
      const o = [0, 1, 2].filter(q => q !== i), T = o.reduce((x, q) => x * m[q], 1); let fed = 0;
      for (const r of L) if (r !== p && r.mozgo === p.mozgo && Math.abs((s > 0 ? r.a[i] : r.b[i]) - v) < .01) fed += o.reduce((x, q) => x * Math.max(0, Math.min(p.b[q], r.b[q]) - Math.max(p.a[q], r.a[q])), 1);
      if (fed < T * .5) p.el.push([i, s]);
    }
  }
}
const elHossz = p => { const m = p.a.map((v, i) => p.b[i] - v), t = m.indexOf(Math.min(...m)); return (p.el || []).map(([i]) => m[[0, 1, 2].find(q => q !== i && q !== t)]); };
export const elzaras = p => { const [h] = meret(p), L = elHossz(p), n = L.filter(x => Math.abs(x - h) < .1).length, r = L.length - n; return !L.length ? 'nincs' : L.length === 4 ? 'körben' : Math.abs(h - meret(p)[1]) < .1 ? `${L.length} oldal` : n && r ? `${n} hosszú, ${r} rövid` : n ? `${n} hosszú` : `${r} rövid`; };
export const elMeter = al => al.reduce((s, p) => s + elHossz(p).reduce((a, b) => a + b, 0) / 1000, 0);

/* ---------- gyártási elemek ---------- */
// Egy bútor külön megnézhető elemei: a korpuszok és a fióktípusok. Az azonos alkatrészekből állók egy sorba kerülnek.
export function elemek(D, jel) {
  const K = D.korpusz.filter(k => k.modul === jel), m = new Map(), be = (fajta, id, k, nev, al) => {
    const kulcs = fajta + al.map(p => [p.nev, ...meret(p)].join('|')).sort().join(); if (m.has(kulcs)) { m.get(kulcs).db++; m.get(kulcs).ids.push(id); } else m.set(kulcs, { fajta, id, ids: [id], k: k.id, nev, db: 1, al }); };
  for (const k of K) be('korpusz', k.id, k, jel === 'Ü' && k.id !== 'Ü-tető' ? 'Ülőke korpusza' : k.nev, D.al.filter(p => p.k === k.id && !p.mozgo && !p.sin));
  for (const k of K) for (const q of D.mozgo) if (q.k === k.id && q.fajta === 'fiok') be('fiok', q.id, k, q.nev.replace(/ \d+$/, '').replace(/^(Alsó|Felső) irat/, 'Irat'), D.al.filter(p => p.mozgo === q.id || p.sin === q.id));
  return [...m.values()];
}
// A fiók beépítése: mi mennyi helyet foglal elölről hátrafelé és balról jobbra. u: szélesség balról, v: mélység a faltól
export function beepites(D, e) {
  const mo = MODULOK.find(m => e.k.startsWith(m.jel + '-')), U = ULOKE, k = D.korpusz.find(q => q.id === e.k), alja = e.al.find(p => / alja$/.test(p.nev)), y = alja.b[1] + 10;
  const vet = p => mo ? { u: [p.a[2] - mo.z0, p.b[2] - mo.z0], v: [SOR.hat - p.b[0], SOR.hat - p.a[0]] } : { u: [p.a[0] - k.a[0], p.b[0] - k.a[0]], v: [p.a[2] - U.z0, p.b[2] - U.z0] };
  const L = D.al.filter(p => p.k === e.k && p.nev !== 'Fogantyú' && p.a[1] < y && p.b[1] > y).map(p => { const q = vet(p), t = p.sin ? 1 : 0; return { p, u: [q.u[0] - t, q.u[1] + t], v: q.v, sajat: p.mozgo === e.id || p.sin === e.id }; }), c = vet(alja), kozep = t => (c[t][0] + c[t][1]) / 2;
  const lanc = (t, o) => { const S = L.filter(q => q[o][0] < kozep(o) && q[o][1] > kozep(o)).sort((a, b) => a[t][0] - b[t][0]), i = S.findIndex(q => q.sajat), j = S.findLastIndex(q => q.sajat), R = S.slice(Math.max(0, i - 1), j + 2), ki = [];
    R.forEach((q, n) => { const r = n ? q[t][0] - R[n - 1][t][1] : 0; if (r > .01) ki.push([q.sajat && R[n - 1].sajat ? 'A fiók belseje' : q.sajat && t === 'v' ? 'Hely a hátlapig' : 'Rés', r]); ki.push([q.p.nev, q[t][1] - q[t][0]]); }); return { ki, tol: R[0][t][0], ig: R.at(-1)[t][1] }; };
  return { L, u: lanc('u', 'v'), v: lanc('v', 'u') };
}

/* ---------- listák ---------- */
// rövid csavar a takarólapokhoz: két függőleges sorban, legfeljebb kb. 400 mm-enként. 18 + 18 mm-es lapnál 30 mm hosszú, így nem jön át kívül
export const takaroCsavar = al => al.filter(p => p.nev === TAKARO).reduce((s, p) => s + 2 * (Math.ceil((p.b[1] - p.a[1] - 100) / 400) + 1), 0);
export const ker = v => Math.round(v * 10) / 10;
export const meret = p => p.a.map((v, i) => ker(p.b[i] - v)).sort((a, b) => b - a);
const ANYAGNEV = { front: 'Bútorlap, frontszín', korpusz: 'Bútorlap, korpuszszín', hat: `MDF hátlap, ${A.hatlap} mm, korpuszszín`, fa: 'Bútorlap, tölgyhatású', polc: 'Bútorlap, sarokpolc és oldala színe', alj: 'Bútorlap, felső szekrény alja', lab: 'Vasalat', fogo: 'Vasalat', fem: 'Vasalat', rud: 'Vasalat' };
const gyujt = (L, kulcs, uj) => { const m = new Map(); for (const p of L) { const k = kulcs(p), q = m.get(k); if (q) { q.db++; q.hol.add(p.k); } else m.set(k, { ...uj(p), db: 1, hol: new Set([p.k]) }); } return [...m.values()]; };
// minden alkatrész, korpuszonként összevonva; méretek készen, élzárással
export const jegyzek = al => gyujt(al, p => [p.k, p.tipus, p.nev, ...meret(p), p.anyag, elzaras(p)].join('|'), p => { const [h, s, v] = meret(p); return { k: p.k, tipus: p.tipus, nev: p.nev, h, s, v, anyag: ANYAGNEV[p.anyag], el: ANYAGNEV[p.anyag] === 'Vasalat' ? '' : elzaras(p) }; });
// 18 mm-es lapok szabáshoz: az összeépített fedőlap két rétegben
export const laplista = al => gyujt(al.filter(p => ANYAGNEV[p.anyag] !== 'Vasalat').flatMap(p => Array(p.reteg || 1).fill(p)), p => [...meret(p).slice(0, 2), p.anyag, elzaras(p)].join('|'), p => { const [h, s] = meret(p); return { h, s, v: p.anyag === 'hat' ? A.hatlap : A.lap, anyag: ANYAGNEV[p.anyag], el: elzaras(p) }; }).sort((a, b) => a.anyag.localeCompare(b.anyag, 'hu') || b.h - a.h || b.s - a.s);
// front: szélesség × magasság, a névleges osztással együtt
export const frontlista = al => gyujt(al.filter(p => p.osztas), p => [p.tipus, ...p.osztas].join('|'), p => ({ tipus: p.tipus, ow: p.osztas[0], oh: p.osztas[1], w: p.osztas[0] - 2 * G, h: p.osztas[1] - 2 * G, v: F }));
export const terulet = L => L.reduce((s, l) => s + l.h * l.s * l.db / 1e6, 0);
