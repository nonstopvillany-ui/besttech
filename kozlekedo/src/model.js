// Közlekedő szekrény: a beugró gépészete elé kerülő bútor minden lapja a M méreteiből. Milliméter.
// Tengelyek: x balról jobbra a beugró bal falától, y a padlótól, z a hátsó faltól a közlekedő felé.
import { meret } from '../../butortervezo/src/korpusz.js';
export const V = 18, HAT = 4, RES = 2;                                       // bútorlap, hátlap, hézag a front körül
export const ALAP = { w: 1070, h: 2800, elo: 800, gep: 500, zold: 500, piros: 700, lab: 100, felso: 2200, teto: 2750, fal: 5, polc: 4, el: 1 };
export const MEZO = [                                                        // [kulcs, felirat, legkisebb, legnagyobb]
  ['w', 'Teljes szélesség (kék)', 900, 1400], ['zold', 'Polcos rész szélessége (zöld)', 350, 700], ['piros', 'Alsó szekrény magassága (piros)', 450, 1100], ['lab', 'Ebből lábazat', 60, 150],
  ['felso', 'Felső szekrény alja', 1900, 2450], ['h', 'Belmagasság', 2500, 3200], ['gep', 'Gépészet kiállása a hátsó faltól', 300, 640], ['elo', 'Szekrény eleje a hátsó faltól', 600, 820], ['polc', 'Polcok száma', 2, 6]];
// A helyiség a kézi vázlat számai szerint. nyil: [kezdet, szélesség] az adott falon
export const SZOBA = { bal: 1595, jobb: 3715, ajtok: [[825, 850], [2465, 850]], balAjto: [340, 800], balVeg: 1340, ajtoMag: 2100, lampa: [535, 1250] };
export const EGYSEG = { K: 'Fogadókeret', A: 'Alsó szekrény', P: 'Polcos rész', F: 'Felső szekrény', T: 'Tolóajtó' };
export const FOGOK = { nincs: ['Nincs, nyomásra nyílik', 0], rud160: ['Rúd, 160 mm', 160], gomb: ['Gomb', 30] };
export const LAMELLA = { sz: 28, koz: 12, v: 21 };

export function epit(m = ALAP, fogo = 'nincs') {
  const al = [], mozgo = [], vas = [], gond = [], M = { ...ALAP, ...m };
  const uj = (k, nev, a, b, anyag, el = [], r = 1, o = {}) => al.push({ k, nev, a, b, anyag, el, r, ...o });
  const x0 = M.fal, x1 = M.w - M.fal, bx0 = x0 + V, bx1 = x1 - V;             // a keret külső és belső széle
  const kz = M.gep + 10, tz = M.gep + 15, uz = tz + V + 12, z1 = M.elo;       // keret hátulja, tolóajtó síkja, polcos rész hátulja
  const Y = M.teto = M.h - 50, ky = M.felso - V, tx1 = M.zold, tx0 = tx1 - V, korbe = [[0, 1], [0, -1], [1, 1], [1, -1]];
  // Fogadókeret: ez kerül be először, a többi ebbe csúszik
  uj('K', 'Bal keretoldal', [x0, 0, kz], [bx0, Y, z1], 'keret', [[2, 1], [2, -1]], 1); uj('K', 'Jobb keretoldal', [bx1, 0, kz], [x1, Y, z1], 'keret', [[2, 1], [2, -1]], 1);
  uj('K', 'Vízszintes tartólap', [bx0, ky, kz], [bx1, M.felso, z1], 'keret', [[2, 1]], 0); uj('K', 'Középső tartó', [tx0, 0, uz], [tx1, ky, z1], 'keret', [[2, 1], [2, -1]], 1);
  uj('K', 'Síntakaró léc', [tx1, ky - 70, uz], [bx1, ky, uz + V], 'keret', [[1, -1]], 0); uj('K', 'Felső takaróléc', [bx0, Y, z1 - 2 * V - 2], [bx1, M.h - 2, z1 - V - 2], 'keret', [], 0);
  vas.push(['K', 'Falrögzítő csavar tiplivel', 12, 'a két keretoldalhoz'], ['K', 'Összehúzó vasalat vagy konfirmát', 10, 'a tartólaphoz és a középső tartóhoz'], ['F', 'Átmenő csavar', 6, 'a felső szekrény hátlapja és alja a tartólaphoz, ez viseli a tolóajtó sínjét']);
  // ajtó: a front a kereten belül, síkban vele
  const ajto = (k, id, nev, a0, a1, b0, b1, pant) => {
    const X0 = a0 + RES, X1 = a1 - RES, Y0 = b0 + RES, Y1 = b1 - RES; uj(k, nev, [X0, Y0, z1 - V], [X1, Y1, z1], 'front', korbe, 1, { mozgo: id, pant });
    mozgo.push({ id, k, t: 'ajto', nev, jel: pant === 'bal' ? -1 : 1, forgas: [pant === 'bal' ? X0 : X1, 0, z1] }); vas.push([k, 'Kivetőpánt, 110°', 2, `${X1 - X0} × ${Y1 - Y0} mm ajtóhoz`]);
    const L = FOGOK[fogo][1]; if (!L) { vas.push([k, 'Nyomásra nyitó', 1, 'ajtónként egy']); return; }
    const g = fogo === 'gomb', w = g ? 30 : 12, c = pant === 'bal' ? X1 - 40 : X0 + 40, y = Y0 > 1500 ? Y0 + 40 : Y1 - 40 - L; uj(k, 'Fogantyú', [c - w / 2, y, z1], [c + w / 2, y + L, z1 + 30], 'fem', [], 1, { mozgo: id }); vas.push([k, 'Fogantyú', 1, FOGOK[fogo][0].toLowerCase()]);
  };
  const doboz = (k, a0, a1, b0, b1, za, oszto, polcok, eros) => {
    const zb = z1 - V - 2, zh = za + (eros ? V : HAT); uj(k, 'Oldallap', [a0, b0, zh], [a0 + V, b1, zb], 'belso', [[2, 1]], 1); uj(k, 'Oldallap', [a1 - V, b0, zh], [a1, b1, zb], 'belso', [[2, 1]], 1);
    uj(k, 'Fenéklap', [a0 + V, b0, zh], [a1 - V, b0 + V, zb], 'belso', [[2, 1]], 0); uj(k, 'Tetőlap', [a0 + V, b1 - V, zh], [a1 - V, b1, zb], 'belso', [[2, 1]], 0); uj(k, eros ? 'Bútorlap hátlap' : 'Hátlap', [a0 + 1, b0 + 1, za], [a1 - 1, b1 - 1, zh], eros ? 'belso' : 'hat');
    const c = (a0 + a1) / 2, R = oszto ? [[a0 + V, c - V / 2], [c + V / 2, a1 - V]] : [[a0 + V, a1 - V]]; if (oszto) uj(k, 'Középső osztólap', [c - V / 2, b0 + V, zh], [c + V / 2, b1 - V, zb], 'belso', [[2, 1]], 1);
    for (const [p, q] of R) for (let i = 1; i <= polcok; i++) { const y = Math.round(b0 + V + (b1 - b0 - 2 * V - polcok * V) * i / (polcok + 1) + (i - 1) * V); uj(k, 'Polc', [p + 1, y, zh], [q - 1, y + V, zb - 10], 'belso', [[2, 1]], 0); vas.push([k, 'Polctartó', 4, 'polconként 4 db']); }
    vas.push([k, 'Összehúzó csavar', 4, 'a korpusz és a keret között, belülről oldható']);
  };
  // Alsó szekrény: lábazat, korpusz, 36 mm-es fedőlap
  const py = M.piros - 2 * V, zf = z1 - V - 2; doboz('A', bx0 + 2, tx0 - 2, M.lab, py, uz, false, 1); uj('A', 'Lábazat', [bx0, 0, z1 - 40 - V], [tx0, M.lab - 2, z1 - 40], 'keret', [], 0);
  uj('A', 'Fedőlap', [bx0, py, uz], [tx0, M.piros, z1], 'keret', [[2, 1]], 0, { reteg: 2 }); vas.push(['A', 'Állítható bútorláb', 4, `${M.lab} mm magas`]); ajto('A', 'also', 'Alsó ajtó', bx0, tx0, M.lab, py, 'bal');
  // Polcos rész: hátfal, lamellák, polcok LED-del
  uj('P', 'Hátfal', [bx0, M.piros, uz], [tx0, ky, uz + V], 'keret', [], 1); const lz = uz + V, sz = tx0 - bx0, n = Math.floor((sz + LAMELLA.koz) / (LAMELLA.sz + LAMELLA.koz)), koz = (sz - n * LAMELLA.sz) / (n - 1), lam = [];
  for (let i = 0; i < n; i++) { const x = bx0 + i * (LAMELLA.sz + koz); lam.push([x, x + LAMELLA.sz]); }
  const ph = M.felso - V - M.piros, ps = (ph - M.polc * 2 * V) / (M.polc + 1), led = [], sor = [];
  for (let i = 0; i <= M.polc; i++) {
    const a = M.piros + i * (ps + 2 * V), t = a + ps; sor.push([a, t]); led.push(t);
    for (const [p, q] of lam) uj('P', 'Lamella', [p, a, lz], [q, t, lz + LAMELLA.v], 'lamella', [], 1, { panel: 1 });
    if (i < M.polc) uj('P', 'Vastag polc', [bx0, t, lz], [tx0, t + 2 * V, z1 - 20], 'keret', [[2, 1]], 0, { reteg: 2 });
    uj('P', 'LED-profil', [bx0 + 15, t - 8, z1 - 60], [tx0 - 15, t, z1 - 42], 'led', [], 0);
  }
  vas.push(['P', 'LED-szalag alumínium profilban', led.length, `${sz - 30} mm, meleg fehér (3000 K)`], ['P', 'LED-tápegység', 1, '24 V, szerelhető helyen'], ['P', 'Lamellás falpanel', 1, `${n} lamella egymás mellett, ${sz} × ${Math.round(ph)} mm felületre, ${LAMELLA.v} mm vastag`], ['P', 'Rejtett polctartó vagy konfirmát', M.polc * 4, 'polconként 4 db']);
  // Felső szekrény, két ajtóval
  doboz('F', bx0 + 2, bx1 - 2, M.felso, Y, kz, true, 1, true); const c = (bx0 + bx1) / 2; ajto('F', 'felso1', 'Bal felső ajtó', bx0, c, M.felso, Y, 'bal'); ajto('F', 'felso2', 'Jobb felső ajtó', c, bx1, M.felso, Y, 'jobb');
  // Tolóajtó: a polcos rész mögé csúszik
  const a0 = tx1 - 20, a1 = bx1 - 3, ut = a0 - bx0 - 5; uj('T', 'Tolóajtó', [a0, 10, tz], [a1, ky - 40, tz + V], 'front', korbe, 1, { mozgo: 'tolo' }); mozgo.push({ id: 'tolo', k: 'T', t: 'tolo', nev: 'Tolóajtó', ut: -ut });
  uj('T', 'Futósín', [bx0, ky - 38, tz - 2], [bx1, ky, tz + V + 2], 'fem', [], 0); uj('T', 'Süllyesztett fogantyú', [a0 + 60, 990, tz + V], [a0 + 100, 1110, tz + V + 1.5], 'fem', [], 1, { mozgo: 'tolo' });
  vas.push(['T', 'Felső futósín tolóajtóhoz', 1, `${bx1 - bx0} mm, a tartólap aljára csavarozva`], ['T', 'Görgő tolóajtóhoz', 2, 'állítható, csillapított'], ['T', 'Padlóvezető', 1, 'rejtett'], ['T', 'Süllyesztett fogantyú', 1, 'kb. 120 × 40 mm, 18 mm-es lapba marható'], ['T', 'Kiegyenesítő vasalat', 2, `${ky - 50} mm magas ajtólaphoz`]);
  const nyilas = bx1 - tx1, szabad = Math.min(nyilas, a0 + ut - bx0 >= 0 ? bx1 - (a1 - ut) : 0), mely = z1 - uz;
  if (mely < 180) gond.push(`Csak ${mely} mm marad a polcoknak és az alsó szekrénynek. Legalább 180 mm kell.`); if (M.elo > 825 - 5) gond.push('A szekrény eleje rálóg az első ajtóra.'); if (ps < 150) gond.push(`A polcok között csak ${Math.round(ps)} mm marad.`); if (M.piros + 700 > ky) gond.push('Kevés hely marad a polcos résznek.');
  return { al, mozgo, vas, gond, M, led, sor, adat: { keret: [x0, x1], belso: [bx0, bx1], tarto: [tx0, tx1], kz, tz, uz, z1, ky, Y, ps: Math.round(ps), mely, nyilas, szabad: Math.round(szabad), n, koz: Math.round(koz * 10) / 10 } };
}
export const LAPOK = new Set(['keret', 'belso', 'front', 'hat']);
const ker = v => Math.round(v * 10) / 10;
// összevont lista: h, s szabásméret; kh, ks kész méret. A 36 mm-es lap két 18 mm-esből készül.
export function lapok(e, szin, el, csak) {
  const m = new Map(); for (const p of e.al) {
    if (!LAPOK.has(p.anyag) || csak && p.k !== csak) continue; const sz = szin(p.anyag), fas = p.anyag !== 'hat' && sz.fa, q = meret(p, fas), db = p.reteg || 1, v = p.reteg ? V : q.v;
    const l = { nev: p.nev, anyag: p.anyag === 'hat' ? `HDF hátlap, ${sz.nev.toLowerCase()}` : `Bútorlap, ${sz.nev.toLowerCase()}`, v, kh: ker(q.h), ks: ker(q.s), elH: q.elH, elS: q.elS, fas: !!fas, megj: p.reteg ? 'két lap összeragasztva, 36 mm' : p.nev === 'Tolóajtó' ? 'kiegyenesítő vasalat kell bele' : '' }, i = JSON.stringify(l), g = m.get(i);
    if (g) { g.db += db; g.hol.add(EGYSEG[p.k]); g.p.push(p); } else m.set(i, { ...l, h: ker(q.h - q.elS * el), s: ker(q.s - q.elH * el), db, hol: new Set([EGYSEG[p.k]]), p: [p], T: q.T, H: q.H, S: q.S });
  }
  return [...m.values()].sort((a, b) => b.v - a.v || a.anyag.localeCompare(b.anyag, 'hu') || b.h - a.h || b.s - a.s).map((l, i) => ({ ...l, jel: String(i + 1).padStart(2, '0'), hol: [...l.hol].join(', ') }));
}
export function vasalat(e, csak) { const m = new Map(); for (const [k, n, d, r] of e.vas) { if (csak && k !== csak) continue; const i = n + '|' + r; m.set(i, (m.get(i) || 0) + d); } return [...m].map(([i, d]) => [...i.split('|').slice(0, 1), d, i.split('|')[1]]); }
