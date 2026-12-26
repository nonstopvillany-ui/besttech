// Közlekedő szekrény: a beugró gépészete elé kerülő bútor minden lapja a M méreteiből. Milliméter.
// Tengelyek: x balról jobbra a beugró bal falától, y a padlótól, z a hátsó faltól a közlekedő felé.
import { meret } from '../../butortervezo/src/korpusz.js';
import { pantDb } from '../../kozos/pant.js';
import { csavarok } from '../../kozos/kotes.js';
import { egysegek } from './kotes.js';
export const V = 18, HAT = 4, RES = 2;                                       // bútorlap, hátlap, hézag a front körül
export const ALAP = { w: 1070, h: 2800, tolo: 820, mely: 300, gep: 715, zold: 500, piros: 700, lab: 100, felso: 2200, fent: 100, fal: 5, polc: 4, el: 1 };
export const MEZO = [                                                        // [kulcs, felirat, legkisebb, legnagyobb]
  ['w', 'Teljes szélesség (kék)', 900, 1400], ['zold', 'Polcos rész szélessége (zöld)', 350, 700], ['piros', 'Alsó szekrény magassága (piros)', 450, 1100], ['lab', 'Ebből lábazat', 60, 150],
  ['felso', 'Felső szekrény alja', 1900, 2450], ['h', 'Belmagasság', 2500, 3200], ['mely', 'Polcos rész mélysége kifelé', 200, 600], ['tolo', 'Tolóajtó eleje a hátsó faltól', 600, 825], ['gep', 'Gépészet kiállása a hátsó faltól', 300, 800], ['polc', 'Polcok száma', 2, 6], ['fent', 'Ajtók fölött a mennyezetig', 60, 200]];
// A helyiség a kézi vázlat számai szerint. nyil: [kezdet, szélesség] az adott falon
export const SZOBA = { bal: 1595, jobb: 3715, ajtok: [[825, 850], [2465, 850]], balAjto: [340, 800], balVeg: 1340, ajtoMag: 2159, tokKi: 15, lampa: [535, 1550] };
export const EGYSEG = { F: 'Felső szekrény', K: 'Fogadó rész', T: 'Tolóajtó', P: 'Polcos szekrény' };
export const FOGOK = { nincs: ['Nincs, nyomásra nyílik', 0], rud160: ['Rúd, 160 mm', 160], rud320: ['Rúd, 320 mm', 320], gomb: ['Gomb', 30] };
export const LAMELLA = { sz: 28, koz: 12, v: 21, filc: 9 };

export function epit(m = ALAP, fogo = 'rud160', oldal = false, lab = true, vanLed = true) {      // oldal: van-e oldallap a polcok jobb szélén, lab: van-e lábazati takaróléc, vanLed: van-e LED a polcokba marva
  const al = [], mozgo = [], vas = [], gond = [], M = { ...ALAP, ...m };
  const uj = (k, nev, a, b, anyag, el = [], r = 1, o = {}) => al.push({ k, nev, a, b, anyag, el, r, ...o });
  const x0 = M.fal, x1 = M.w - M.fal, bx0 = x0 + V, bx1 = x1 - V;             // a keret külső és belső széle
  // sorrend a hátsó faltól: 10 cm-es oldalcsíkok és közöttük a tolóajtó, csatlakozólap, végül az egyben betolt polcos szekrény
  const tz = M.tolo - V, kz = tz - 35, hz = M.tolo - 100, cz = M.tolo + 10, uz = cz + V, z1 = uz + M.mely, zb = z1 - V - 2;
  const Y = M.teto = M.h - M.fent, ky = M.felso - V, FT = M.h - 5, tx1 = M.zold, tx0 = tx1 - V, um = ky - 4, korbe = [[0, 1], [0, -1], [1, 1], [1, -1]];   // um: a polcos szekrény teteje, 4 mm hézag a betoláshoz
  // Felső szekrény: ez kerül fel először, a mennyezethez és a két falhoz. Az alja dupla lap, a front ráér.
  uj('F', 'Alsó szerelőlap', [x0, ky, hz], [x1, M.felso, zb], 'keret', [[2, 1]], 0); uj('F', 'Felső takaróléc', [x0, Y, zb], [x1, FT, zb + V], 'keret', [[1, -1]], 0);
  vas.push(['F', 'Rögzítő csavar és tipli', 8, 'a tetőlapon át a mennyezetbe, a mennyezet anyagához választva; ez viseli a tolóajtót is'], ['F', 'Rögzítő csavar és tipli', 6, 'az oldallapokon át a két falba']);
  // Fogadó rész: két 10 cm-es oldalcsík, síntakaró, és a lap, amelyhez a polcos szekrény tolódik
  uj('K', 'Bal oldalcsík', [x0, 0, hz], [bx0, ky, cz], 'keret', [[2, -1]], 1); uj('K', 'Jobb oldalcsík', [bx1, 0, hz], [x1, ky, M.tolo], 'keret', [[2, 1], [2, -1]], 1);
  // a fürdőajtó tokja ennyire áll ki a jobb falból, a léc jobb alsó sarkát 5 mm ráhagyással ki kell fűrészelni
  const kt = Math.min(ky, SZOBA.ajtoMag + 5), kivag = kt > ky - 70 && { a: [M.w - SZOBA.tokKi - 5, ky - 70], b: [x1, kt] };
  uj('K', 'Csatlakozólap', [x0, 0, cz], [tx1, ky, uz], 'keret', [[0, 1]], 1); uj('K', 'Síntakaró léc', [tx1, ky - 70, cz], [x1, ky, uz], 'keret', [[1, -1]], 0, kivag ? { kivag } : {});
  vas.push(['K', 'Falrögzítő csavar tiplivel', 8, 'a két oldalcsíkhoz'], ['K', 'Lapos sarokvas', 2, 'a csatlakozólap aljához a padlóra, a polcos szekrény lábazata mögé']);
  // ajtó: a front a kereten belül, síkban vele
  const ajto = (k, id, nev, a0, a1, b0, b1, pant) => {
    const X0 = a0 + RES, X1 = a1 - RES, Y0 = b0 + RES, Y1 = b1 - RES; uj(k, nev, [X0, Y0, z1 - V], [X1, Y1, z1], 'front', korbe, 1, { mozgo: id, pant });
    mozgo.push({ id, k, t: 'ajto', nev, jel: pant === 'bal' ? -1 : 1, forgas: [pant === 'bal' ? X0 : X1, 0, z1] }); vas.push([k, 'Kivetőpánt, 110°', pantDb(Y1 - Y0), `${X1 - X0} × ${Y1 - Y0} mm ajtóhoz`]);
    const L = FOGOK[fogo][1]; if (!L) { vas.push([k, 'Nyomásra nyitó', 1, 'ajtónként egy']); return; }
    const g = fogo === 'gomb', w = g ? 30 : 12, c = pant === 'bal' ? X1 - 40 : X0 + 40, y = Y0 > 1500 ? Y0 + 40 : Y1 - 40 - L; uj(k, 'Fogantyú', [c - w / 2, y, z1], [c + w / 2, y + L, z1 + 30], 'fem', [], 1, { mozgo: id }); vas.push([k, 'Fogantyú', 1, FOGOK[fogo][0].toLowerCase()]);
  };
  { const a0 = x0, a1 = x1, b0 = M.felso, b1 = FT, zh = kz + V, c = (a0 + a1) / 2;
    uj('F', 'Oldallap', [a0, b0, zh], [a0 + V, b1, zb], 'belso', [[2, 1]], 1); uj('F', 'Oldallap', [a1 - V, b0, zh], [a1, b1, zb], 'belso', [[2, 1]], 1); uj('F', 'Fenéklap', [a0 + V, b0, zh], [a1 - V, b0 + V, zb], 'belso', [[2, 1]], 0); uj('F', 'Tetőlap', [a0 + V, b1 - V, zh], [a1 - V, b1, zb], 'belso', [[2, 1]], 0);
    uj('F', 'Bútorlap hátlap', [a0, b0, kz], [a1, b1, zh], 'belso'); uj('F', 'Középső osztólap', [c - V / 2, b0 + V, zh], [c + V / 2, b1 - V, zb], 'belso', [[2, 1]], 1);
    for (const [p, q] of [[a0 + V, c - V / 2], [c + V / 2, a1 - V]]) { const y = Math.round((b0 + Y) / 2); uj('F', 'Polc', [p + 1, y, zh], [q - 1, y + V, zb - 10], 'belso', [[2, 1]], 0); vas.push(['F', 'Polctartó', 4, 'polconként 4 db']); }
    ajto('F', 'felso1', 'Bal felső ajtó', a0 - RES, c, ky - RES, Y, 'bal'); ajto('F', 'felso2', 'Jobb felső ajtó', c, a1 + RES, ky - RES, Y, 'jobb'); }
  // Polcos szekrény: egyetlen, kihúzható korpusz. Bal oldala, hátfala, alsó szekrénye, polcai és felső lapja egybe van építve.
  const py = M.piros - 2 * V, jx = oldal ? tx0 : tx1, sze = oldal ? [[2, 1]] : [[2, 1], [0, 1]], lz = uz + V, ix = tx0 - V;                     // jx: a polcok jobb széle
  // Az alsó szekrény jobb oldala kívülről látszik, ezért dupla: a belső lapot csavarozzuk, a külső takarólap belülről kap rövid csavart. A takaró a belső szélességből megy le, az ajtó a külsejéig fut.
  uj('P', 'Bal oldal', [x0, 0, uz], [bx0, um, z1], 'keret', [[2, 1], [1, 1]], 1); uj('P', 'Hátfal', [bx0, 0, uz], [tx1, um, lz], 'keret', [[0, 1]], 1);
  uj('P', 'Alsó jobb oldal, belső', [ix, 0, lz], [tx0, py, zb], 'keret', [[2, 1]], 1); uj('P', 'Külső takarólap', [tx0, 0, lz], [tx1, py, zb], 'keret', [[2, 1]], 1);
  if (oldal) uj('P', 'Polcok jobb oldala', [tx0, M.piros, lz], [tx1, um, z1], 'keret', [[2, 1], [1, 1]], 1);
  uj('P', 'Fenéklap', [bx0, M.lab, lz], [ix, M.lab + V, zb], 'keret', [[2, 1]], 0); { const y = Math.round((M.lab + V + py - V) / 2); uj('P', 'Polc', [bx0 + 1, y, lz], [ix - 1, y + V, zb - 10], 'keret', [[2, 1]], 0); vas.push(['P', 'Polctartó', 4, 'polconként 4 db']); }
  if (lab) uj('P', 'Lábazat', [bx0, 0, z1 - 40 - V], [ix, M.lab - 2, z1 - 40], 'keret', [], 0); uj('P', 'Fedőlap', [bx0, py, lz], [tx1, M.piros, z1], 'keret', [[2, 1], [0, 1]], 0, { reteg: 2 });
  vas.push(['P', 'Állítható bútorláb', 4, `${M.lab} mm magas`], ['P', 'Oldható összehúzó csavar', 4, 'a csatlakozólaphoz fogja a szekrényt, oldva az egész kihúzható']); ajto('P', 'also', 'Alsó ajtó', bx0, tx1 + RES, M.lab, py, 'bal');
  const sz = jx - bx0, n = Math.floor((sz + LAMELLA.koz) / (LAMELLA.sz + LAMELLA.koz)), koz = (sz - n * LAMELLA.sz) / (n - 1), lam = [];
  for (let i = 0; i < n; i++) { const x = bx0 + i * (LAMELLA.sz + koz); lam.push([x, x + LAMELLA.sz]); }
  const ps = (um - M.piros - (M.polc + 1) * 2 * V) / (M.polc + 1), led = [], sor = [];
  for (let i = 0; i <= M.polc; i++) {                                       // az utolsó a felső lap
    const a = Math.round(M.piros + i * (ps + 2 * V)), t = Math.round(M.piros + (i + 1) * (ps + 2 * V)) - 2 * V; sor.push([a, t]); if (vanLed) led.push(t);
    uj('P', 'Fekete filc', [bx0, a, lz], [jx, t, lz + LAMELLA.filc], 'filc', [], 1); for (const [p, q] of lam) uj('P', 'Lamella', [p, a, lz + LAMELLA.filc], [q, t, lz + LAMELLA.v], 'lamella', [], 1, { panel: 1 });
    uj('P', i < M.polc ? 'Vastag polc' : 'Felső lap', [bx0, t, lz], [jx, t + 2 * V, z1 - (oldal ? 20 : 0)], 'keret', sze, 0, { reteg: 2, horony: vanLed });
    if (vanLed) uj('P', 'LED-profil', [bx0 + 20, t - .6, z1 - 66], [jx - 20, t, z1 - 48], 'led', [], 0);        // a polc alsó síkjába süllyesztve
  }
  if (vanLed) vas.push(['P', 'LED-szalag süllyesztett alumínium profilban', led.length, `${sz - 40} mm, meleg fehér (3000 K), 18 × 8 mm-es horonyba`], ['P', 'LED-tápegység', 1, '24 V, szerelhető helyen, dugaszolható vezetékkel']);
  vas.push(['P', 'Lamellás akusztikus falpanel', M.polc + 1, `${sz} × ${Math.round(ps)} mm-es darab a polcok közé, kb. ${n} lamella, fekete filc hátlappal, ${LAMELLA.v} mm vastag`]);
  // Tolóajtó: a polcos rész mögé csúszik
  const a0 = tx1 - 20, a1 = bx1 - 3, ut = Math.min(a0 - bx0 - 5, a1 - tx1 - 92); /* nyitva is kilóg 92 mm, ott a fogantyú */ uj('T', 'Tolóajtó', [a0, 8, tz], [a1, ky - 34, tz + V], 'front', korbe, 1, { mozgo: 'tolo' }); mozgo.push({ id: 'tolo', k: 'T', t: 'tolo', nev: 'Tolóajtó', ut: -ut });
  uj('T', 'Futósín', [bx0, ky - 29.5, tz + V - 41.5], [bx1, ky, tz + V - 12], 'fem', [], 0); uj('T', 'Süllyesztett fogantyú', [a1 - 66, 990, tz + V], [a1 - 26, 1110, tz + V + 1.5], 'fem', [], 1, { mozgo: 'tolo' });
  vas.push(['T', 'Felső futósín, például Forest 0218 (10014603500)', 1, `${bx1 - bx0} mm, a 3 m-es szálból vágva, a felső szekrény dupla aljára csavarozva`], ['T', 'Tolóajtó szett, például Forest 0200 Up egyenes görgővel (10014603560)', 1, '2 görgő, 2 csillapító, 1 alsó vezető; 14–40 mm vastag, legfeljebb 40 kg-os ajtóhoz'], ['T', 'Alsó vezetősín az ajtó aljába, például Forest 0211 (10014603520)', 1, `${a1 - a0} mm, 9 × 11 mm-es horonyba`], ['T', 'Süllyesztett fogantyú', 1, 'kb. 120 × 40 mm, 18 mm-es lapba marható, az ajtó jobb szélén, 26 mm-re az éltől'], ['T', 'Kiegyenesítő vasalat', 2, `${ky - 42} mm magas ajtólaphoz`]);
  const nyilas = bx1 - tx1, szabad = Math.min(nyilas, a0 + ut - bx0 >= 0 ? bx1 - (a1 - ut) : 0), mely = z1 - uz;
  if (ky < SZOBA.ajtoMag + 5) gond.push(`A felső szekrény beleér a fürdőajtó tokjába: az alja legalább ${SZOBA.ajtoMag + 5 + V} mm magasan legyen.`);
  if (M.gep > hz - 5) gond.push(`A gépészet beleér a szerelőcsíkok és a szerelőlap helyébe: legfeljebb ${hz - 5} mm-re állhat ki a hátsó faltól.`); if (M.w - tx1 < 500) gond.push('A polcos rész mellett 500 mm-nél kevesebb hely marad a fürdőajtóhoz.'); if (z1 > SZOBA.lampa[1] - 100 && Y > M.h - 100) gond.push('A felső szekrény eléri a mennyezeti lámpát.'); else if (z1 > SZOBA.lampa[1] - 100) gond.push('A felső szekrény a mennyezeti lámpa alá ér.'); if (ps < 150) gond.push(`A polcok között csak ${Math.round(ps)} mm marad.`); if (M.piros + 700 > ky) gond.push('Kevés hely marad a polcos résznek.');
  const adat = { keret: [x0, x1], belso: [bx0, bx1], tarto: [tx0, tx1], jx, hz, kz, tz, cz, uz, z1, ky, um, Y, ps: Math.round(ps), mely, nyilas, kiall: z1 - M.tolo, szabad: Math.round(szabad), n, koz: Math.round(koz * 10) / 10 };
  // a kötőcsavarok darabszáma a szerelési útmutató furataiból, így a két PDF mindig egyezik
  const CS = { konfirmat: 'Konfirmát, 7 × 50 mm', facsavar: 'Facsavar, 5 × 60 mm', rovid: 'Facsavar, 4 × 30 mm' }, HV = { Fkonfirmat: 'a felső szekrény összeépítéséhez, a hátlappal együtt', Frovid: 'belülről a fenéklapon át az alsó szerelőlapba', Kfacsavar: 'a csatlakozólaphoz a bal oldalcsík élébe 6, felülről a felső szekrény dupla alján át 7', Pkonfirmat: 'a bal oldal, a hátfal, a fenék, a belső jobb oldal és a polcok összeépítéséhez; egyik feje sem látszik', Pfacsavar: 'hátulról a hátfalon át, polconként 5' + (oldal ? ', és a polcok jobb oldalához' : ''), Provid: 'belülről a külső takarólapba és alulról a fedőlap felső rétegébe; hosszabb kívül átjönne' };
  for (const [k, u] of Object.entries(egysegek({ al, adat, M }))) for (const [t, n] of Object.entries(csavarok(u))) if (CS[t]) vas.push([k, CS[t], n, HV[k + t] || '']);
  return { al, mozgo, vas, gond, M, led, sor, adat };
}
export const LAPOK = new Set(['keret', 'belso', 'front', 'hat']);
const ker = v => Math.round(v * 10) / 10;
// összevont lista: h, s szabásméret; kh, ks kész méret. A 36 mm-es lap két 18 mm-esből készül.
export function lapok(e, szin, el, csak) {
  const m = new Map(); for (const p of e.al) {
    if (!LAPOK.has(p.anyag) || csak && p.k !== csak) continue; const sz = szin(p.anyag), nf = p.anyag === 'front' && sz.nf, fas = p.anyag !== 'hat' && sz.fa, q = meret(nf ? { ...p, el: [] } : p, fas), db = p.reteg || 1, v = p.reteg ? V : nf ? nf.va : q.v;
    const l = { nev: p.nev, reteg: db, kv: v * db, nf: !!nf, anyag: nf ? `Nett Front, ${nf.minta}, ${sz.nev}` : p.anyag === 'hat' ? `HDF hátlap, ${sz.nev.toLowerCase()}` : `Bútorlap, ${sz.nev.toLowerCase()}`, v, kh: ker(q.h), ks: ker(q.s), elH: q.elH, elS: q.elS, fas: !!fas, megj: p.reteg ? p.horony ? 'két 18-as lap ragasztva, alul LED-horony' : 'két 18-as lap összeragasztva'  : p.kivag ? `pirossal: ${p.kivag.b[0] - p.kivag.a[0]} × ${p.kivag.b[1] - p.kivag.a[1]} mm kifűrészelendő` : p.nev === 'Tolóajtó' ? 'alul 9 × 11 mm horony, kiegyenesítő vasalat kell bele' : '' }, i = JSON.stringify(l), g = m.get(i);
    if (g) { g.db += db; g.hol.add(EGYSEG[p.k]); g.p.push(p); } else m.set(i, { ...l, h: ker(q.h - q.elS * el), s: ker(q.s - q.elH * el), db, hol: new Set([EGYSEG[p.k]]), p: [p], T: q.T, H: q.H, S: q.S });
  }
  return [...m.values()].sort((a, b) => b.v - a.v || a.anyag.localeCompare(b.anyag, 'hu') || b.h - a.h || b.s - a.s).map((l, i) => ({ ...l, jel: String(i + 1).padStart(2, '0'), hol: [...l.hol].join(', ') }));
}
export function vasalat(e, csak) { const m = new Map(); for (const [k, n, d, r] of e.vas) { if (csak && k !== csak) continue; const i = n + '|' + r; m.set(i, (m.get(i) || 0) + d); } return [...m].map(([i, d]) => [...i.split('|').slice(0, 1), d, i.split('|')[1]]); }
