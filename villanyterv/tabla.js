// Elosztótábla: soronként egymás mellé rakott készülékek. Egy modul 18 mm széles, a rajz 0,1 mm egységben készül.
export const ARAM = ['C10', 'C13', 'C16', 'C20', 'C25'];
export const KESZ = [
  { cs: 'Biztosíték', n: 'Biztosíték 1 pólusú', o: { k: 'kism', f: 'C16', p: 1, w: 1 } },
  { cs: 'Biztosíték', n: 'Biztosíték 2 pólusú', o: { k: 'kism', f: 'C16', p: 2, w: 2 } },
  { cs: 'Biztosíték', n: 'Biztosíték 3 pólusú', o: { k: 'kism', f: 'C16', p: 3, w: 3 } },
  { cs: 'Fi-relé', n: 'Fi-relé 2 pólusú', o: { k: 'fi', f: '40 A', mA: 30, p: 2, w: 2 } },
  { cs: 'Fi-relé', n: 'Fi-relé 4 pólusú', o: { k: 'fi', f: '40 A', mA: 30, p: 4, w: 4 } },
  { cs: 'Relé', n: 'Fűtési relé', o: { k: 'rele', f: '230 V', p: 1, w: 1 } },
  { cs: 'Egyéb', n: 'Túlfeszültség-levezető', o: { k: 'egyeb', f: 'T2 túlfesz.', p: 4, w: 4 } },
  { cs: 'Egyéb', n: 'Más készülék', o: { k: 'egyeb', f: 'Készülék', p: 1, w: 1 } },
];
export const SINEK = [{ n: 'Fésűssín 1 fázisú', f: 1 }, { n: 'Fésűssín 3 fázisú', f: 3 }];
export const FAJTA = { kism: 'biztosíték', fi: 'Fi-relé', egyeb: 'készülék', rele: 'fűtési relé', ures: 'Üres hely' };
export const ujTabla = () => ({ modul: 12, sor: [[], [], []], sin: [], vez: [] });
// o.x: a készülék helye a sorban, modulban a sor elejétől; a sorokban a készülékek hely szerint állnak, köztük lehet üres hely
const sorba = (L, modul) => { let e = 0; for (const o of L) { o.x = Math.max(o.x, e); e = o.x + o.w; } if (foglalt(L) <= modul) { e = modul; for (const o of [...L].reverse()) { o.x = Math.min(o.x, e - o.w); e = o.x; } } return L; };
export const igazit = t => { t.sor = t.sor.map(S => { let e = 0; for (const o of S) { o.x ??= e; e = o.x + o.w; } return sorba(S.filter(o => o.k !== 'ures').sort((a, b) => a.x - b.x), t.modul); }); };
// az o készülék az x helyre kerül; ami útban van, balra (bal) vagy jobbra félreáll
export const helyez = (S, modul, o, x, bal) => {
  const B = S.filter(q => q !== o && bal(q)), J = S.filter(q => q !== o && !bal(q)); o.x = Math.max(0, Math.min(modul - o.w, x)); let e = o.x + o.w; for (const q of J) { q.x = Math.max(q.x, e); e = q.x + q.w; } e = o.x; for (const q of [...B].reverse()) { q.x = Math.min(q.x, e - q.w); e = q.x; } return sorba([...B, o, ...J], modul);
};
// a d helyhez legközelebbi rés, ahova w modul befér
export const res = (S, modul, w, d) => { const H = [0, d, modul - w, ...S.flatMap(q => [q.x + q.w, q.x - w])].filter(x => x >= 0 && x + w <= modul && !S.some(q => x < q.x + q.w && q.x < x + w)).sort((a, b) => Math.abs(a - d) - Math.abs(b - d)); return H.length ? H[0] : null; };
// fésűssín: t.sin[{ id, k: 'sin', s: sor, x, w, f: 1 vagy 3 fázis, fel: a készülékek tetején, tap }]; tap: 'be' (betáplálás) vagy az áramot adó készülék azonosítója
// készüléknél még: be: 'f' vagy 'a', hol megy be az áram; n: 'b' vagy 'j', melyik szélső pólus a nulla; fz: 1, 2, 3, melyik fázis (ha csak egy van)
export const beOld = o => o.k === 'sin' ? (o.fel ? 'f' : 'a') : o.be || (o.k === 'kism' ? 'a' : 'f'), kiOld = o => beOld(o) === 'f' ? 'a' : 'f';
const HAROM = ['L1', 'L2', 'L3'];
export const fazisok = o => { const z = `L${o.fz || 1}`, N = L => o.n === 'b' ? ['N', ...L] : [...L, 'N']; return o.p === 1 ? [z] : o.p === 2 ? N([z]) : o.p === 3 ? HAROM : N(HAROM); };
export const sine = (t, o) => { const i = t.sor.findIndex(S => S.includes(o)); return (t.sin || []).find(s => s.s === i && s.x < o.x + o.w && o.x < s.x + s.w); };
// a készülék nulla nélküli pólusainak helye a sorban
export const fazHely = o => { const F = fazisok(o); return F.map((f, i) => ({ f, m: o.x + o.w * (i + .5) / F.length })).filter(q => q.f !== 'N'); };
export const nullan = (s, o) => fazisok(o).some((f, i, F) => { const m = o.x + o.w * (i + .5) / F.length; return f === 'N' && m > s.x && m < s.x + s.w; });
// a Fi-relé, amelynek a fázisaiba a fésűssín közvetlenül beleér: innen kap áramot, külön vezeték nélkül
export const sinFi = (t, s) => (t.sor[s.s] || []).find(o => o.k === 'fi' && o.p === (s.f === 3 ? 4 : 2) && fazHely(o).every(q => q.m > s.x && q.m < s.x + s.w));
// a sín m-edik fogának fázisa; ha Fi-reléhez ér, annak a fázisaihoz igazodik
export const sinL = (t, s, m) => { const fi = sinFi(t, s); if (s.f === 1) return `L${(fi || s).fz || 1}`; const k = fi ? Math.floor(fazHely(fi)[0].m - s.x) : 0; return HAROM[(((m - k) % 3) + 3) % 3]; };
export const sinFazis = (t, o) => { const s = sine(t, o); if (!s) return ''; return [...new Set(fazHely(o).map(q => Math.floor(q.m - s.x)).filter(m => m >= 0 && m < s.w).map(m => sinL(t, s, m)))].join(', '); };
export const foglalt = s => s.reduce((a, o) => a + o.w, 0);
export const jeloles = o => o.k === 'fi' ? `${o.p}P ${o.f} / ${o.mA} mA` : o.k === 'kism' && o.p > 1 ? `${o.f} ${o.p}P` : o.f;
// Fűtési relé: két váltóérintkező, a tekercsét termosztát kapcsolja. o.t: a termosztát azonosítója, o.ki: a két NO kimenet, o.bizt: a COM-ok közös biztosítéka, o.tk: a termosztát a szoba dugalj- (d) vagy világításkörén van
export const RELEW = [1, 1.5, 2], modulSz = n => String(n).replace('.', ',');
// sorszámok: a biztosítékok és készülékek F1, F2…, a Fi-relék FI1, FI2…, a fűtési relék R1, R2…
export const sorszamok = t => { let f = 0, i = 0, r = 0; const m = new Map(); for (const o of t.sor.flat()) m.set(o, o.k === 'ures' ? '' : o.k === 'fi' ? `FI${++i}` : o.k === 'rele' ? `R${++r}` : `F${++f}`); return m; };
export const MW = 180, MH = 850, SH = 1650, KX = 220;
// a sorok alatt: betáplálás és a modult nem foglaló Wi-Fi-s kapcsolók
const ALSO = 190;
export const betap = t => t.be?.a || t.be?.kabel ? [t.be.a ? `${t.be.f || 3}×${t.be.a} A` : '', t.be.kabel].filter(Boolean).join(', ') : '';
export const vanTabla = t => !!(t.sor.flat().length || t.wifi?.length || betap(t));
const vanBe = t => !!(betap(t) || t.be?.fent || t.sor.flat().some(o => o.tap === 'be') || (t.sin || []).some(s => s.tap === 'be') || (t.vez || []).some(v => [v.a, v.b].some(x => x.startsWith('be:'))));
// a rajz beosztása: fölül a betáplálás kapcsai, a sorok körül hely a vezetékeknek, alul a nulla- és a földsín
const beoszt = t => { const fo = vanBe(t) ? 300 : 0, v = !!(fo || t.sin?.length || t.vez?.length || t.sor.flat().some(o => o.tap || o.k === 'fi')), sh = SH + (v ? 560 : 0); return { v, fo, sh, kx: v ? 340 : KX, y: i => 260 + fo + i * sh + (v ? 290 : 0), cim: v ? 340 : 50, nev: MH + (v ? 300 : 40), al: fo + t.sor.length * sh + 60 }; };
// minden Fi-relének saját nullasínje van, pontosan az elmenő nullája alatt; alattuk a közös földsín
const NS = 170, NH = 104, lentiSinek = (t, b) => {
  const N = [], W = 4 * MW; if (!b.v) return { N, pe: 0, h: 0 };
  t.sor.map((S, s) => [S, s]).reverse().forEach(([S, s]) => { for (const o of S) { const j = o.k === 'fi' ? fazisok(o).indexOf('N') : -1; if (j < 0) continue; const c = b.kx + (o.x + o.w * (j + .5) / o.p) * MW, x = Math.max(b.kx, Math.min(b.kx + t.modul * MW - W, c - W / 2)); let l = 0; while (N.some(q => q.l === l && x < q.x + q.w + 40 && q.x < x + W + 40)) l++; N.push({ o, s, j, c, x, w: W, l, y: b.al + l * NS }); } });
  const n = N.length ? Math.max(...N.map(q => q.l)) + 1 : 0; return { N, pe: b.al + n * NS, h: (n + 1) * NS + 30 };
};
export const meret = t => { const b = beoszt(t); return { w: t.modul * MW + 2 * b.kx, h: b.al + lentiSinek(t, b).h + (t.wifi?.length ? t.wifi.length * ALSO + 60 : 0) }; };
export const helye = (t, x, y) => { const b = beoszt(t); return { s: Math.max(0, Math.min(t.sor.length - 1, Math.floor((y - 60 - b.fo) / b.sh))), m: (x - b.kx) / MW }; };
export const ervenyesTabla = t => t == null || ((t.wifi == null || (Array.isArray(t.wifi) && t.wifi.every(w => w && Array.isArray(w.kor) && w.kor.every(x => typeof x === 'string')))) && (t.be == null || typeof t.be === 'object') && (t.fogy == null || (Array.isArray(t.fogy) && t.fogy.every(x => typeof x === 'string'))) && (t.vez == null || (Array.isArray(t.vez) && t.vez.every(v => v && typeof v.a === 'string' && typeof v.b === 'string' && ['L1', 'L2', 'L3', 'N', 'PE'].includes(v.sz) && (v.ol == null || v.ol === 'b' || v.ol === 'j')))) && (t.sin == null || (Array.isArray(t.sin) && t.sin.every(s => s && Number.isInteger(s.s) && s.s >= 0 && s.s < t.sor?.length && Number.isInteger(s.x * 2) && s.x >= 0 && Number.isInteger(s.w) && s.w > 0 && s.x + s.w <= t.modul && [1, 3].includes(s.f) && (s.tap == null || typeof s.tap === 'string')))) && Number.isInteger(t.modul) && t.modul > 0 && t.modul < 61 && Array.isArray(t.sor) && t.sor.length > 0 && t.sor.length < 13 && t.sor.every(s => Array.isArray(s) && s.every(o => FAJTA[o.k] && Number.isInteger(o.w * 2) && (o.x == null || (Number.isInteger(o.x * 2) && o.x >= 0 && o.x < 61)) && ['tap', 'be', 'n', 'kab'].every(k => o[k] == null || typeof o[k] === 'string') && (o.fz == null || [1, 2, 3].includes(o.fz)) && (o.k === 'rele' || Number.isInteger(o.w)) && (o.t == null || typeof o.t === 'string') && (o.tk == null || o.tk === 'd' || o.tk === 'v') && (o.bizt == null || typeof o.bizt === 'string') && (o.ki == null || (Array.isArray(o.ki) && o.ki.length === 2 && o.ki.every(x => typeof x === 'string'))) && o.w > 0 && o.w < 61 && Number.isInteger(o.p) && o.p > 0 && o.p < 5 && (o.kor == null || (Array.isArray(o.kor) && o.kor.every(x => typeof x === 'string'))))));
// saját vezeték: t.vez[{ id, k: 'vez', a, b: a két kapocs, sz: szín (L1, L2, L3, N, PE), ol: 'b' vagy 'j', melyik oldalon megy, au: kézire váltott önműködő bekötés készüléke }]
// kapocs neve: „azonosító:hely”. Készüléken és fésűn f0… (felül) és a0… (alul), relén c, o, z (COM, NO, NC) és a (tekercs), nullasínen n0, betápláláson be:L1…, földsínen pe:0
// kapocs: { r: név, x, y, s: sor, g: melyik sorköz felé nyílik, sk: a sorköz melyik felén, f: fázis, ex: itt lép ki oldalra, sin: { x, w } ha sín }
const kapcsok = (t, b, L, K) => {
  const k = [], n = t.sor.length; K.forEach(q => k.push({ r: `be:${q.f}`, x: q.x, y: 230, s: -1, g: 0, sk: '0f', f: q.f }));
  t.sor.forEach((S, s) => { const y = b.y(s); for (const o of S) { const x = b.kx + o.x * MW, W = o.w * MW, add = (kod, x, y, f, ex) => { const fel = kod[0] !== 'a'; k.push({ r: `${o.id}:${kod}`, x, y, s, g: fel ? s : s + 1, sk: `${s}${fel ? 'f' : 'a'}`, f, ex }); };
    if (o.k === 'rele') { for (const [j, q, d] of [[0, .25, 1], [1, .75, -1]]) { const a = x + W * q; add(`c${j}`, a, y + 42, ''); add(`o${j}`, a, y + 134, '', a + d * 32); add(`z${j}`, a, y + 226, '', a + d * 42); add(`a${j}`, a, y + MH - 70, j ? 'N' : ''); } continue; }
    const F = fazisok(o), si = sine(t, o); for (let p = 0; p < o.p; p++) { const m = si ? Math.floor(o.x + o.w * (p + .5) / o.p - si.x) : -1, f = o.k === 'fi' || o.tap || F[p] === 'N' ? F[p] : m >= 0 && m < si.w ? sinL(t, si, m) : '', a = x + W * (p + .5) / o.p; add(`f${p}`, a, y + 70, f); add(`a${p}`, a, y + MH - 70, f); } } });
  for (const c of t.sin || []) for (let i = 0; i < c.w; i++) { const y = b.y(c.s), o = c.fel ? 'f' : 'a'; k.push({ r: `${c.id}:${o}${i}`, x: b.kx + (c.x + i + .5) * MW, y: c.fel ? y - 40 : y + MH + 40, s: c.s, g: c.fel ? c.s : c.s + 1, sk: `${c.s}${o}`, f: sinL(t, c, i), fog: 1 }); }
  for (const q of L.N) k.push({ r: `${q.o.id}:n0`, x: q.c, y: q.y + NH / 2 + 18, s: n, g: n, sk: `n${q.l}`, f: 'N', sin: q, top: q.y }); if (b.v) k.push({ r: 'pe:0', x: b.kx + 45, y: L.pe + NH / 2 + 18, s: n, g: n, sk: 'pe', f: 'PE', sin: { x: b.kx, w: t.modul * MW }, top: L.pe }); return k;
};
// vezetékek: [{ f: fázis, d: útvonal, a, b: kapcsok, c: önműködőnél a készülék, id: sajátnál a vezeték }], a betáplálás kapcsai: [{ f, x }]
export const vezetekek = t => {
  const b = beoszt(t), { w } = meret(t), V = [], K = [], ossz = [...t.sor.flat(), ...(t.sin || [])], sor = o => o.k === 'sin' ? o.s : t.sor.findIndex(S => S.includes(o));
  if (b.fo) {                                              // a betáplálás kapcsai az első rákötött készülék fölött
    const kv = (t.vez || []).map(v => v.a.startsWith('be:') ? v.b : v.b.startsWith('be:') ? v.a : '').find(Boolean)?.split(':')[0], c = ossz.find(o => o.tap === 'be') || ossz.find(o => o.id === kv), F = t.be?.f === 1 ? ['L1', 'N'] : c && c.k !== 'sin' && c.p === 4 ? fazisok(c) : [...HAROM, 'N'], x = Math.max(0, Math.min(t.modul - F.length, c ? Math.floor(c.x) : 0)); [...F, 'PE'].forEach((f, i) => K.push({ f, x: b.kx + (x + i + .5) * MW }));
  }
  const L = lentiSinek(t, b), kap = kapcsok(t, b, L, K), M = new Map(kap.map(k => [k.r, k])), sav = {}, old = {}, csavar = new Set(L.N.map(q => `${q.o.id}:n0|${Math.round((q.c - q.x - 45) / 90)}`));
  // szabad sáv: párhuzamos vezetékek egymás mellé kerülnek, egymásra soha
  const savba = (k, p, q, max) => { const S = sav[k] ||= [], lo = Math.min(p, q) - 25, hi = Math.max(p, q) + 25; let n = 0; while (n < max - 1 && S.some(z => z.n === n && lo < z.hi && z.lo < hi)) n++; S.push({ n, lo, hi }); return n; };
  const vizsz = (k, p, q) => { if (k.sin) return k.top - 14 - savba(k.sk, p, q, 5) * 12; const s = +k.sk.slice(0, -1), f = k.sk.endsWith('f'), n = savba(k.sk, p, q, 11); return f ? b.y(s) - 95 - n * 18 : b.y(s) + MH + 95 + n * 18; };
  const akna = (jobb, p, q) => { const n = savba(jobb ? 'j' : 'b', p, q, 13); return jobb ? w - 250 + n * 18 : 250 - n * 18; };
  const csav = (k, x) => { if (!k.sin) return k; const db = Math.floor((k.sin.w - 75) / 90) + 1, i0 = Math.max(0, Math.min(db - 1, Math.round((x - k.sin.x - 45) / 90))), i = Array.from({ length: db }, (_, i) => i).sort((p, q) => Math.abs(p - i0) - Math.abs(q - i0)).find(i => !csavar.has(`${k.r}|${i}`)) ?? i0; csavar.add(`${k.r}|${i}`); return { ...k, x: k.sin.x + 45 + i * 90 }; };
  // két kapocs között szögletesen; ugyanabban a sorközben egyenesen át, különben oldalt. Az azonos sorok közti vezetékek egy oldalon mennek
  const ut = (p, q, ol, jobb) => {
    p = csav(p, q.x); q = csav(q, p.x); const ki = k => k.ex ? `M${k.x} ${k.y}H${k.ex}` : `M${k.x} ${k.y}`, be = k => k.ex ? `H${k.ex}V${k.y}H${k.x}` : `H${k.x}V${k.y}`, px = p.ex || p.x, qx = q.ex || q.x;
    if (p.g === q.g) { const e = p.sin && !q.sin ? q : p; return `${ki(p)}V${vizsz(e, px, qx)}${be(q)}`; }
    const J = ol ? ol === 'j' : old[[p.g, q.g].sort().join('-')] ??= jobb ?? p.x + q.x > w, szel = J ? w : 0, y1 = vizsz(p, px, szel), y2 = vizsz(q, qx, szel); return `${ki(p)}V${y1}H${akna(J, y1, y2)}V${y2}${be(q)}`;
  };
  for (const c of ossz) {
    const be = c.tap === 'be'; if (c.k === 'sin' && sinFi(t, c)) continue; const a = be ? null : t.sor.flat().find(o => o.id === c.tap && o !== c); if (!be && !a) continue; const co = beOld(c), F = c.k === 'sin' ? Array.from({ length: c.f === 3 ? Math.min(3, c.w) : 1 }, (_, i) => sinL(t, c, i)) : fazisok(c), A = a && fazisok(a);
    const kozep = o => b.kx + (o.x + o.w / 2) * MW, jobb = a ? kozep(a) + kozep(c) > w : kozep(c) * 2 > w;
    F.forEach((f, i) => {
      let p; if (be) p = K.find(z => z.f === f) || K[0]; else { let j = A.indexOf(f); if (j < 0 && f !== 'N') j = A.findIndex(x => x !== 'N'); if (j < 0) return; p = { f: A[j], r: `${a.id}:${kiOld(a)}${j}` }; }
      const ra = be ? `be:${p.f}` : p.r, rb = `${c.id}:${co}${i}`, ka = M.get(ra), kb = M.get(rb); if (ka && kb) V.push({ f: p.f, d: ut(ka, kb, null, jobb), a: ra, b: rb, c: c.id });
    });
  }
  for (const v of t.vez || []) { const p = M.get(v.a), q = M.get(v.b); if (p && q) V.push({ f: v.sz, d: ut(p, q, v.ol), a: v.a, b: v.b, id: v.id }); }
  // a Fi-relé elmenő nullája a nullasínre: egyenesen le, vagy ha lejjebb készülék van az útban, oldalt lekerülve
  for (const q of L.N) { const ol = kiOld(q.o), p = M.get(`${q.o.id}:${ol}${q.j}`), y = q.y + NH / 2; let d;
    if (ol === 'a' && !t.sor.some((S, i) => i > q.s && S.some(o => b.kx + o.x * MW < q.c + 20 && b.kx + (o.x + o.w) * MW > q.c - 20)) && !(t.sin || []).some(s => s.s > q.s && b.kx + s.x * MW < q.c + 20 && b.kx + (s.x + s.w) * MW > q.c - 20) && !L.N.some(z => z.l < q.l && z.x < q.c && z.x + z.w > q.c)) d = `M${p.x} ${p.y}V${y}`;
    else { const J = p.x * 2 > w, y1 = vizsz(p, p.x, J ? w : 0); d = `M${p.x} ${p.y}V${y1}H${akna(J, y1, q.y - 30)}V${q.y - 30}H${p.x}V${y}`; } V.push({ f: 'N', d, x: q.c, y }); }
  const pe = M.get('be:PE'); if (pe) { const J = pe.x * 2 > w, y1 = vizsz(pe, pe.x, J ? w : 0); V.push({ f: 'PE', d: `M${pe.x} 235V${y1}H${akna(J, y1, L.pe)}V${L.pe + NH / 2}H${J ? b.kx + t.modul * MW : b.kx}` }); }
  return { V, K, L, kap };
};
// a p ponthoz legközelebbi kapocs, legfeljebb d távolságra
export const kapocsNal = (t, p, d) => { let j = null; for (const k of vezetekek(t).kap) { const q = k.sin ? Math.hypot(Math.max(k.sin.x - p.x, 0, p.x - k.sin.x - k.sin.w), Math.max(k.top - p.y, 0, p.y - k.top - NH)) : Math.hypot(k.x - p.x, k.y - p.y) + (k.fog ? 25 : 0); if (q < d) { d = q; j = k.sin ? { ...k, x: Math.max(k.sin.x + 45, Math.min(k.sin.x + k.sin.w - 45, p.x)) } : k; } } return j; };
export const rajzTabla = (t, ki, sv, tx, tordel, nevE, wifiSz) => {
  const { w, h } = meret(t), B = beoszt(t), X = B.kx, g = sv('g', {}, sv('rect', { class: 'doboz', x: 0, y: 0, width: w, height: h, rx: 40 })), N = sorszamok(t);
  t.sor.forEach((S, i) => {
    const y = B.y(i); g.append(...(B.v ? [] : [tx({ class: 'tsor', x: X, y: y - B.cim }, `${i + 1}. sor`), tx({ class: 'tsor jobb', x: w - X, y: y - B.cim }, `${modulSz(foglalt(S))} / ${t.modul} modul`)]), sv('rect', { class: 'hely', x: X, y, width: t.modul * MW, height: MH }));
    for (let m = 1; m < t.modul; m++) g.append(sv('path', { class: 'osztas', d: `M${X + m * MW} ${y}v${MH}` })); g.append(sv('rect', { class: 'sin', x: X - 60, y: y + MH / 2 - 60, width: t.modul * MW + 120, height: 120 }));
    for (const o of S) {
      const x = X + o.x * MW, W = o.w * MW, c = x + W / 2, e = sv('g', { class: `kesz ${o.k}` + (ki === o.id ? ' ki' : ''), 'data-id': o.id }, sv('rect', { x: x + 5, y, width: W - 10, height: MH, rx: 14 })), F = o.k === 'fi' || o.tap ? fazisok(o) : [];
      if (o.k === 'rele') {                                // foglalatos relé: fölül három sor kapocs (COM, NO, NC), alul a tekercs
        const pot = (cy, s) => { for (const q of [.25, .75]) e.append(sv('circle', { cx: x + W * q, cy, r: 24 })); e.append(tx({ class: 'tk rk1', x: c, y: cy + 54 }, s)); }; ['COM', 'NO', 'NC'].forEach((s, i) => pot(y + 42 + i * 92, s));
        e.append(sv('rect', { class: 'rtest', x: x + 22, y: y + 312, width: W - 44, height: 360, rx: 14 }), tx({ class: 'tn', x: c, y: y + 400 }, N.get(o)), tx({ class: 'tf', x: c, y: y + 500, 'font-size': Math.min(46, W * 1.1 / Math.max(5, String(o.f).length)) }, String(o.f)), sv('rect', { class: 'rgomb', x: c - 32, y: y + 560, width: 64, height: 64, rx: 8 }), tx({ class: 'tk rk1', x: x + W * .25, y: y + MH - 122 }, 'A1'), tx({ class: 'tk rk1', x: x + W * .75, y: y + MH - 122 }, 'A2'), ...[.25, .75].map(q => sv('circle', { cx: x + W * q, cy: y + MH - 70, r: 26 })));
      } else {
      for (let p = 0; p < o.p; p++) { const a = x + W * (p + .5) / o.p, n = F[p] === 'N' ? 'npol' : ''; e.append(sv('circle', { class: n, cx: a, cy: y + 70, r: 26 }), sv('circle', { class: n, cx: a, cy: y + MH - 70, r: 26 })); if (n) e.append(tx({ class: 'tk npolt', x: a, y: y + 150, style: 'font-size:46px' }, 'N')); }
      e.append(sv('rect', { class: 'kar', x: c - Math.min(W * .32, 150), y: y + 420, width: 2 * Math.min(W * .32, 150), height: 150, rx: 12 }), tx({ class: 'tn', x: c, y: y + 200 }, N.get(o)));
      const f = String(o.f), fs = Math.min(74, W * 1.05 / Math.max(3, f.length)); e.append(tx({ class: 'tf', x: c, y: y + 330, 'font-size': fs }, f)); if (o.k === 'fi') e.append(tx({ class: 'tk', x: c, y: y + 690 }, `${o.mA} mA`)); else if (o.p > 1) e.append(tx({ class: 'tk', x: c, y: y + 690 }, `${o.p}P`));
      }
      // a név a készülék alatt; ha sok minden van rajta, kisebb betűvel több sorban
      let L, z; for (z of [56, 46, 37]) { L = tordel(nevE(o), 440, z, 500); if (L.length <= Math.floor(W / (z * 1.14))) break; } const db = Math.max(1, Math.floor(W / (z * 1.14))); if (L.length > db) { L = L.slice(0, db); L[db - 1] += '…'; }
      L.forEach((s, n) => { const a = c + (n - (L.length - 1) / 2) * z * 1.14 + z * .32, b = y + B.nev; e.append(tx({ class: 'tnev', style: `font-size:${z}px`, x: a, y: b, transform: `rotate(-90 ${a} ${b})` }, s)); });
      g.append(e);
    }
  });
  const { V, K, L, kap } = vezetekek(t), sinRajz = (cl, x, y, W, s) => { const e = sv('g', { class: `lsin ${cl}` }, sv('rect', { x, y, width: W, height: NH, rx: 16 })); for (let c = x + 45; c < x + W - 30; c += 90) e.append(sv('circle', { cx: c, cy: y + NH / 2 + 18, r: 18 })); e.append(tx({ x: x + W / 2, y: y + 38 }, s)); return e; };
  if (B.v) { for (const q of L.N) g.append(sinRajz('N', q.x, q.y, q.w, `N nullasín · ${N.get(q.o)}`)); g.append(sinRajz('PE', X, L.pe, t.modul * MW, 'PE földsín')); }
  if (K.length) { const x = K[0].x - 90, W = K.length * MW; g.append(sv('rect', { class: 'betk', x, y: 130, width: W, height: 140, rx: 16 }), tx({ class: 'tsor', x: Math.min(x, w - X - 1100), y: 100 }, ['Betáplálás', betap(t)].filter(Boolean).join(': '))); for (const k of K) g.append(tx({ class: 'fesut', x: k.x, y: 185 }, k.f), sv('circle', { class: `betp ${k.f}`, cx: k.x, cy: 230, r: 24 })); }
  for (const q of V) { g.append(sv('path', { class: 'vezh' + (q.id && ki === q.id ? ' ki' : ''), d: q.d }), sv('path', { class: `vez ${q.f}`, d: q.d })); if (q.f === 'PE') g.append(sv('path', { class: 'vez PE2', d: q.d })); if (q.x) g.append(sv('circle', { class: 'betp N', cx: q.x, cy: q.y, r: 30 })); }
  if (B.v) t.sor.forEach((S, i) => g.append(tx({ class: 'tsor kont', x: X, y: B.y(i) - B.cim }, `${i + 1}. sor · ${modulSz(foglalt(S))} / ${t.modul} modul`)));
  for (const s of t.sin || []) {                           // fésűssín: a fogak a készülékek csatlakozóiba érnek
    const y = B.y(s.s), x = X + s.x * MW, by = s.fel ? y - 60 : y + MH - 20, S = t.sor[s.s] || [], e = sv('g', { class: 'fesu' + (ki === s.id ? ' ki' : ''), 'data-id': s.id });
    for (let m = 0; m < s.w; m++) { const f = sinL(t, s, m), a = x + (m + .5) * MW; if (S.some(o => o.x <= s.x + m + .25 && o.x + o.w >= s.x + m + .75)) e.append(sv('path', { class: `vez ${f}`, d: s.fel ? `M${a} ${by + 80}V${y + 70}` : `M${a} ${by}V${y + MH - 70}` })); }
    e.append(sv('rect', { x: x + 12, y: by, width: s.w * MW - 24, height: 80, rx: 14 })); for (let m = 0; m < s.w; m++) e.append(tx({ class: 'fesut', x: x + (m + .5) * MW, y: by + 56 }, sinL(t, s, m))); g.append(e);
  }
  for (const s of t.sin || []) for (const o of t.sor[s.s] || []) if (nullan(s, o)) { const F = fazisok(o), a = X + (o.x + o.w * (F.indexOf('N') + .5) / F.length) * MW, y = B.y(s.s) + (s.fel ? 70 : MH - 70); g.append(sv('circle', { class: 'baj', cx: a, cy: y, r: 62 }), sv('path', { class: 'baj', d: `M${a - 40} ${y - 40}l80 80m0 -80l-80 80` })); }
  // koppintható vezetékek és kapcsok
  for (const q of V) if (q.id || q.c) g.append(sv('path', { class: 'vezk', d: q.d, 'data-id': q.id ? `vz:${q.id}` : `vz:${q.c}|${q.b}` }));
  if (B.v || kap.length) for (const k of kap) g.append(k.sin ? sv('rect', { class: 'kapocs', x: k.sin.x, y: k.top, width: k.sin.w, height: NH, 'data-p': k.r }) : sv('circle', { class: 'kapocs', cx: k.x, cy: k.y, r: k.fog ? 36 : 44, 'data-p': k.r, 'data-id': k.r.split(':')[0] }));
  let y = B.al + L.h; const sor = (cl, id, a, b) => { const e = sv('g', { class: `also ${cl}` + (id && ki === id ? ' ki' : ''), ...(id ? { 'data-id': id } : {}) }, sv('rect', { x: X, y, width: t.modul * MW, height: ALSO - 40, rx: 24 }), tx({ class: 'tsor', x: X + 50, y: y + 96 }, a), tx({ class: 'tsor halv', x: X + 620, y: y + 96 }, tordel(b, t.modul * MW - 700, 60, 500)[0])); g.append(e); y += ALSO; };
  (t.wifi || []).forEach((w, i) => sor('wifi', w.id, `Wi-Fi ${i + 1}`, wifiSz(w)));
  return g;
};
// A fűtési relék kapcsolási rajza: relénként két váltóérintkező, alattuk a tekercs, közös nullával. A: [{ id, n, w: szélesség, L: honnan jön a fázis, ki: [2 kimenet], t: a termosztát neve sorokban }]
export const RW = 1300, RH = 1230, releMeret = n => ({ w: Math.min(2, n) * RW + 160, h: 200 + Math.ceil(n / 2) * RH });
export const rajzRele = (A, ki, sv, tx, cim = 1) => {
  const g = sv('g', { class: 'relerajz' }), ir = (c, x, y, s, o = {}) => tx({ class: c, x, y, ...o }, s); if (cim) g.append(ir('rcim', 40, 90, 'Fűtési relék kapcsolási rajza'));
  A.forEach((r, i) => {
    const x = 40 + i % 2 * RW, y = 200 + Math.floor(i / 2) * RH, e = sv('g', { class: 'rk' + (ki === r.id ? ' ki' : ''), 'data-id': `rk:${r.id}`, transform: `translate(${x} ${y})` }, sv('rect', { class: 'rlap', x: 0, y: 0, width: RW - 60, height: RH - 220, rx: 24 }), ir('rn', 40, 84, `${r.n} · fűtési relé`));
    r.ki.forEach((k, j) => { const a = 210 + j * 200; e.append(sv('path', { d: `M250 ${a}H400L520 ${a - 45}M520 ${a - 55}H640M520 ${a + 45}H640` }), ...[[250, a], [400, a], [520, a - 55], [640, a - 55], [520, a + 45], [640, a + 45]].map(([cx, cy]) => sv('circle', { cx, cy, r: 13 })), ir('rt', 40, a + 14, r.L), ir('rh', 250, a - 32, 'COM'), ir('rh', 668, a - 40, 'NC'), ir('rh', 668, a + 60, 'NO'));
      if (k) e.append(sv('path', { d: `M750 ${a + 45}H850M822 ${a + 25}L850 ${a + 45}L822 ${a + 65}` }), ir('rt', 875, a + 60, k)); });
    e.append(sv('path', { d: `M330 760V570h30${'a28 28 0 0 1 56 0'.repeat(4)}h30V760` }), sv('circle', { cx: 330, cy: 760, r: 16 }), sv('circle', { cx: 644, cy: 760, r: 16 }), ir('rh', 285, 772, 'L', { 'data-v': 1 }), ir('rh', 672, 740, 'N'), sv('path', { d: 'M330 960V776M310 882L330 850L350 882' }), ...r.t.map((s, n) => ir(n ? 'rt halk2' : 'rt', 370, 874 + n * 52, s)));
    e.append(sv('path', { class: 'nulla', d: `M644 776V810H${RW - 130}` }), sv('circle', { cx: RW - 114, cy: 810, r: 13 }), ir('rh', RW - 130, 780, 'N')); g.append(e);
    if (i % 2) g.append(sv('path', { class: 'nulla', d: `M${x - RW + RW - 100} ${y + 810}H${x + 644}` }));
  });
  return g;
};
