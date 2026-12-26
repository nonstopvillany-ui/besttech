// Gyártmányterv PDF: elemenként (korpusz vagy fiók) szétszedett kép, lapok, vasalat, laprajzok élzárással és a beépítés méretei. A4 fekvő lapok, oldalanként egy képpel.
import * as M from './model.js';
import { pantDb, furatLapok } from '../../kozos/pant.js';
const W = 2480, H = 1754, B = 90, INK = '#26231f', HALK = '#6b655c', KEK = '#1f49d6', NARANCS = '#d95f02', BETU = '"Avenir Next","Segoe UI",system-ui,Arial,sans-serif', ker = M.ker, szam = (v, n = 1) => v.toLocaleString('hu-HU', { maximumFractionDigits: n });
const vasalat = p => ['lab', 'fogo', 'fem', 'rud'].includes(p.anyag), oldalt = k => /^[ÜP]/.test(k), betu = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26), kulcs = p => [p.nev, ...M.meret(p), M.elzaras(p), p.pantok || ''].join('|');

// k: { D, szin(p): anyag és szín szövege, szinKod(p), front: a front leírása, fogo: van-e fogantyú, kep(e, w, h): { kep, pont(p) }, halad(i, n) }
export async function gyartmanyterv(k, elemek, cim, osszesit) {
  const lapok = [], datum = new Date().toLocaleDateString('hu-HU'); let g, c, y0;
  const t = (s, x, y, m = 34, o = {}) => { g.font = `${o.v || 400} ${m}px ${BETU}`; g.fillStyle = o.c || INK; g.textAlign = o.h || 'left'; g.textBaseline = o.b || 'alphabetic'; g.fillText(s, x, y, o.w); };
  const tor = (s, m, w, v = 400) => { g.font = `${v} ${m}px ${BETU}`; const ki = ['']; for (const q of String(s).split(' ')) { const u = ki.at(-1) ? ki.at(-1) + ' ' + q : q; if (g.measureText(u).width > w && ki.at(-1)) ki.push(q); else ki[ki.length - 1] = u; } return ki; };
  const von = (x, y, u, v, sz = 2, cc = INK, d = []) => { g.strokeStyle = cc; g.lineWidth = sz; g.setLineDash(d); g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); g.setLineDash([]); };
  const lap = (nev, al = '') => { c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); t(nev, B, 120, 62, { v: 650 }); t(al, B, 172, 32, { c: HALK }); t(`Előszoba, gyártmányterv · ${datum}`, W - B, 112, 30, { h: 'right', c: HALK }); von(B, 200, W - B, 200, 3); y0 = 260; lapok.push(c); };
  const jelmagy = (x, y) => { von(x, y - 10, x + 70, y - 10, 11, KEK); t('Élzárt él', x + 88, y, 30); von(x + 250, y - 10, x + 320, y - 10, 6, NARANCS, [14, 10]); t('Nem élzárt él', x + 338, y, 30); };
  // táblázat: oszlopok [felirat, szélesség, jobbra zárt]; ha betelik a lap, új lapon folytatja
  const tabla = (x, y, O, S, ujra) => {
    const fej = () => { let q = x; for (const [f, w, j] of O) { t(f, j ? q + w - 14 : q, y, 27, { c: HALK, h: j ? 'right' : 'left' }); q += w; } y += 14; von(x, y, x + O.reduce((s, o) => s + o[1], 0), y, 2, '#8d8678'); }; fej();
    for (const s of S) { const R = s.map((v, i) => i === 0 && v === '' ? [''] : tor(v, 30, O[i][1] - 22)), m = Math.max(...R.map(r => r.length)) * 36 + 18; if (y + m > H - 110) { ujra(); x = B; y = y0 + 20; fej(); }
      let q = x; R.forEach((r, i) => { r.forEach((v, n) => t(v, O[i][2] ? q + O[i][1] - 14 : q, y + 40 + n * 36, 30, { h: O[i][2] ? 'right' : 'left', v: i === 0 && /^[A-Z]{1,2}$/.test(v) ? 650 : 400 })); q += O[i][1]; }); y += m; von(x, y, q, y, 1, '#d8d2c8'); }
    return y + 30;
  };
  const jeles = (x, y, s, r = 25) => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); t(s, x, y + 1, 30, { v: 650, h: 'center', b: 'middle' }); };
  const meretV = (x, y0, y1, s, bal = true) => { von(x, y0, x, y1, 2, KEK); for (const q of [y0, y1]) von(x - 9, q, x + 9, q, 2, KEK); if (Math.abs(y1 - y0) > 26) t(s, x + (bal ? -14 : 14), (y0 + y1) / 2, 27, { c: KEK, h: bal ? 'right' : 'left', b: 'middle', v: 600 }); }, meretH = (x0, x1, y, s) => { von(x0, y, x1, y, 2, KEK); for (const q of [x0, x1]) von(q, y - 9, q, y + 9, 2, KEK); t(s, (x0 + x1) / 2, y + 34, 27, { c: KEK, h: 'center', v: 600 }); };

  /* egy lap rajza a méreteivel és az éleivel; a frontnál elölnézetben, a fogantyú helyével */
  const lapRajz = (x, y, w, h, s, e) => {
    const p = s.p, m = p.a.map((v, i) => p.b[i] - v), T = m.indexOf(Math.min(...m)), [A, C] = p.osztas ? [oldalt(p.k) ? 0 : 2, 1] : [0, 1, 2].filter(i => i !== T).sort((a, b) => m[b] - m[a]), sk = Math.min((w - 150) / m[A], (h - 190) / m[C]), u = Math.max(m[A] * sk, 24), v = Math.max(m[C] * sk, 24), X = x + 20 + (w - 150 - u) / 2, Y = y + 74 + (h - 190 - v) / 2;
    jeles(x + 28, y + 26, s.jel); t(`${p.nev}, ${s.db} db`, x + 66, y + 37, 30, { v: 600, w: w - 80 }); g.fillStyle = k.szinKod(p); g.globalAlpha = .35; g.fillRect(X, Y, u, v); g.globalAlpha = 1;
    const E = (i, q) => (p.el || []).some(([a, b]) => a === i && b === q), el = (z, ...q) => z ? von(...q, 11, KEK) : von(...q, 5, NARANCS, [14, 10]);
    el(E(C, 1), X, Y, X + u, Y); el(E(C, -1), X, Y + v, X + u, Y + v); el(E(A, -1), X, Y, X, Y + v); el(E(A, 1), X + u, Y, X + u, Y + v);
    meretH(X, X + u, Y + v + 26, ker(m[A])); meretV(X + u + 26, Y, Y + v, '', false); t(ker(m[C]), X + u + 40, Y + v / 2, 27, { c: KEK, b: 'middle', v: 600 });
    const f = p.osztas && k.fogoVan(p) && k.D.al.find(q => q.mozgo === p.mozgo && q.nev === 'Fogantyú'); if (f) { const a = f.a[A] - p.a[A], b = p.b[1] - f.b[1]; g.fillStyle = '#111'; g.fillRect(X + a * sk, Y + b * sk, Math.max(5, (f.b[A] - f.a[A]) * sk), Math.max(5, (f.b[1] - f.a[1]) * sk)); }
    const pm = p.osztas && k.D.mozgo.find(q => q.id === p.mozgo && q.fajta === 'ajto'); if (pm) for (const q of p.pantok) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(pm.jel < 0 ? X + 22.5 * sk : X + u - 22.5 * sk, Y + q * sk, Math.max(5, 17.5 * sk), 0, Math.PI * 2); g.fill(); g.stroke(); }
    t(`Vastagság: ${p.osztas ? k.frontVa : ker(m[T])} mm`, x + 20, y + h - 24, 26, { c: HALK });
  };
  /* egy korpusz elölnézete ajtók nélkül: polcok és fiókok magassága a korpusz aljától */
  const elolnezet = (e, x, y, w, h) => {
    const A = oldalt(e.k) ? 0 : 2, L = e.al.filter(p => !vasalat(p) && !/^(Hátlap|Lábazat|Takaróléc|Takarólap)$/.test(p.tipus)); if (!L.length) return;
    const F = k.D.mozgo.filter(q => q.k === e.k && q.fajta === 'fiok').map(q => k.D.al.filter(p => p.mozgo === q.id && p.tipus === 'Fióktest')), a0 = Math.min(...L.map(p => p.a[A])), a1 = Math.max(...L.map(p => p.b[A])), h0 = Math.min(...L.map(p => p.a[1])), h1 = Math.max(...L.map(p => p.b[1])), sk = Math.min((w - 260) / (a1 - a0), (h - 60) / (h1 - h0)), X = q => x + 120 + (q - a0) * sk, Y = q => y + (h1 - q) * sk;
    for (const p of L) { g.fillStyle = '#f3f0eb'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(X(p.a[A]), Y(p.b[1]), (p.b[A] - p.a[A]) * sk, (p.b[1] - p.a[1]) * sk); g.strokeRect(X(p.a[A]), Y(p.b[1]), (p.b[A] - p.a[A]) * sk, (p.b[1] - p.a[1]) * sk); }
    const poz = new Set(); for (const f of F) { const q0 = Math.min(...f.map(p => p.a[A])), q1 = Math.max(...f.map(p => p.b[A])), r0 = Math.min(...f.map(p => p.a[1])), r1 = Math.max(...f.map(p => p.b[1])); g.fillStyle = '#e6cfa9'; g.fillRect(X(q0), Y(r1), (q1 - q0) * sk, (r1 - r0) * sk); g.strokeRect(X(q0), Y(r1), (q1 - q0) * sk, (r1 - r0) * sk); poz.add(r0); }
    const kozep = a0 + (a1 - a0) * (e.al.some(p => p.tipus === 'Középosztó') ? .1 : .5), S = L.filter(p => p.a[A] < kozep && p.b[A] > kozep).sort((p, q) => p.a[1] - q.a[1]); let v = h0; for (const p of S) { if (p.a[1] - v > 1) meretV(X(a0) - 26, Y(v), Y(p.a[1]), ker(p.a[1] - v)); v = Math.max(v, p.b[1]); }
    for (const q of poz) { von(X(a1) + 8, Y(q), X(a1) + 36, Y(q), 2, KEK); t(ker(q - h0), X(a1) + 44, Y(q), 26, { c: KEK, b: 'middle', v: 600 }); }
    meretH(X(a0), X(a1), Y(h0) + 28, ker(a1 - a0)); return Y(h0) + 100;
  };
  /* fiók felülnézete a szekrényben */
  const felulnezet = (e, x, y, w, h) => { const b = M.beepites(k.D, e), uw = b.u.ig - b.u.tol, sk = Math.min(w / uw, h / b.v.ig), F = { fa: '#d9b88b', fem: '#8d9194', hat: '#6b655c', front: '#3d4145' }; for (const q of b.L) { const a = Math.max(q.u[0], b.u.tol), z = Math.min(q.u[1], b.u.ig); if (z <= a) continue; g.fillStyle = F[q.p.anyag] || '#efeeea'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(x + (a - b.u.tol) * sk, y + q.v[0] * sk, (z - a) * sk, (q.v[1] - q.v[0]) * sk); g.strokeRect(x + (a - b.u.tol) * sk, y + q.v[0] * sk, (z - a) * sk, (q.v[1] - q.v[0]) * sk); } return [y + b.v.ig * sk, b]; };

  const vasLista = (e, db = 1) => {
    const V = []; if (e.fajta === 'fiok') { const s = e.al.find(p => p.sin); V.push(['Fióksín', 1 * db, tip('sin', 'teljes kihúzású'), `pár, ${ker(M.meret(s)[0])} mm hosszú, oldalanként 13 mm hely`]); const f = e.al.find(p => p.osztas); if (f) V.push(...fogoSor([f], db)); return V; }
    for (const p of M.jegyzek(e.al.filter(vasalat))) V.push([p.nev, p.db * db, tip(p.nev === 'Fix ruhafogasrúd' ? 'rud' : 'lab'), p.nev === 'Fix ruhafogasrúd' ? `${p.h} mm hosszú, két rúdtartóval` : `${p.h} × ${p.s} × ${p.v} mm`]);
    const polc = e.al.filter(p => p.tipus === 'Polc').length; if (polc) V.push(['Polctartó', polc * 4 * db, tip('polctarto'), `${polc} polchoz, ha nem fixen rögzített`]);
    const cs = M.takaroCsavar(e.al); if (cs) V.push(['Rövid facsavar', cs * db, '4 × 30 mm', 'belülről a külső takarólapba']);
    for (const [n, L] of ajtok(e)) { V.push(['Kivetőpánt', L.length * pantDb(n) * db, tip('pant'), `${pantDb(n)} db ajtónként, ${ker(n)} mm magas ajtóhoz`]); }
    for (const [, L] of ajtok(e)) V.push(...fogoSor(L, db));
    if (k.D.mozgo.some(q => q.k === e.k && q.fajta === 'lift')) V.push(['Ruhalift', 1, tip('lift'), '764 mm belső szélességhez']); return V;
  };
  const tip = (n, alap = '') => k.tipus[n] || (alap ? `${alap}, típus nincs megadva` : 'nincs megadva');
  const fogoSor = (L, db) => k.fogoVan(L[0]) ? [['Fogantyú', L.length * db, k.tipus.fogantyu || k.fogoNev, fogoHely(L[0])]] : k.nyomos ? [['Nyomásra nyitó', L.length * db, tip('fogantyu'), 'frontonként egy']] : [];
  const ajtok = e => { const m = new Map(); for (const p of k.D.al) if (p.k === e.k && p.tipus === 'Ajtólap') { const h = p.b[1] - p.a[1]; m.set(h, [...(m.get(h) || []), p]); } return m; };
  const fogoHely = p => { const f = k.D.al.find(q => q.mozgo === p.mozgo && q.nev === 'Fogantyú'), A = oldalt(p.k) ? 0 : 2, fent = p.b[1] - f.b[1], lent = f.a[1] - p.a[1], sz = Math.min(f.a[A] - p.a[A], p.b[A] - f.b[A]), H = f.b[1] - f.a[1] > f.b[A] - f.a[A], hossz = Math.max(f.b[1] - f.a[1], f.b[A] - f.a[A]); if (Math.abs(f.b[1] - f.a[1] - f.b[A] + f.a[A]) < 1) { const r = hossz / 2, kf = fent + r, kl = lent + r; return `a közepe ${Math.abs(f.a[A] + f.b[A] - p.a[A] - p.b[A]) < 1 ? 'szélességben középen' : `a nyíló éltől ${ker(sz + r)} mm`}, ${Math.abs(kf - kl) < 1 ? 'magasságban középen' : kf < kl ? `felülről ${ker(kf)} mm` : `alulról ${ker(kl)} mm`}`; } return `${H ? 'álló' : 'fekvő'}, ${ker(hossz)} mm; ${H ? `a nyíló éltől ${ker(sz)} mm` : 'középen'}, ${Math.abs(fent - lent) < 1 ? 'függőlegesen középen' : fent < lent ? `felülről ${ker(fent)} mm` : `alulról ${ker(lent)} mm`}`; };
  const pantOldal = p => { const m = k.D.mozgo.find(q => q.id === p.mozgo); return m?.fajta === 'ajto' ? `pánt ${m.jel < 0 ? 'balra' : 'jobbra'}` : ''; };

  const furatok = (S, nev) => furatLapok(S.flatMap(s => (s.mind || [s.p]).filter(pantOldal).map(p => ({ jel: s.jel, sz: p.b[oldalt(p.k) ? 0 : 2] - p.a[oldalt(p.k) ? 0 : 2], mag: p.b[1] - p.a[1], pant: pantOldal(p).endsWith('balra') ? 'bal' : 'jobb', hely: p.pantok }))), al => { lap(nev, al); return g; });

  /* csak a frontok: összesítő, elhelyezés elölnézetben, frontonként egy rajz */
  if (k.csakFront) {
    const m = new Map(), F = k.D.al.filter(p => p.osztas), helye = p => p.tipus === 'Fiókfront' ? 'Ülőke' : p.k === 'P' ? 'Felső szekrénysor' : p.k; for (const p of F) { const [w, h] = [p.osztas[0] - 4, p.osztas[1] - 4], q = [p.tipus, w, h, pantOldal(p), p.pantok || '', k.fogoVan(p) ? fogoHely(p) : ''].join('|'); if (m.has(q)) m.get(q).mind.push(p); else m.set(q, { p, w, h, mind: [p] }); }
    const S = [...m.values()].map((s, i) => ({ ...s, jel: betu(i), db: s.mind.length })), jel = new Map(S.flatMap(s => s.mind.map(p => [p, s.jel]))), uj = () => lap(cim, 'Összesítő, folytatás'), T = S.reduce((q, s) => q + s.w * s.h * s.db / 1e6, 0);
    lap(cim, `Ajtók és fiókelőlapok · ${k.szin(F[0])} · ${k.frontVa} mm vastag · ${F.length} db · ${szam(T, 2)} m²`);
    let y = tabla(B, y0 + 20, [['', 60], ['Front', 250], ['db', 70, 1], ['Szélesség', 170, 1], ['Magasság', 170, 1], ['', 30], ['Pánt', 330], ['Fogantyú helye', 620], ['Szekrény', 600]], S.map(s => { const pt = pantOldal(s.p); return [s.jel, s.p.tipus === 'Fiókfront' ? 'Fiókelőlap' : 'Ajtó', s.db, s.w, s.h, '', pt ? `${pt.replace('pánt ', '')}, ${pantDb(s.h)} db` : 'nincs', k.fogoVan(s.p) ? fogoHely(s.p) : 'nincs fogantyú', [...new Set(s.mind.map(helye))].join(', ')]; }), uj);
    const pn = F.reduce((q, p) => q + (pantOldal(p) ? pantDb(p.osztas[1] - 4) : 0), 0), fn = F.filter(p => k.fogoVan(p)).length, V = [['Kivetőpánt', pn, '', tip('pant')], ...(fn ? [['Fogantyú', fn, '', k.tipus.fogantyu || k.fogoNev]] : k.nyomos ? [['Nyomásra nyitó', F.length, '', tip('fogantyu')]] : [])]; if (y > H - 300) { uj(); y = y0; } y = tabla(B, y + 20, [['Vasalat a frontokhoz', 420], ['db', 120, 1], ['', 40], ['Típus', 1300]], V, uj); if (k.gond?.length) for (const s of k.gond.flatMap(q => tor('Figyelem: ' + q, 30, W - 2 * B, 600))) { t(s, B, y + 20, 30, { v: 600 }); y += 42; }
    lap(cim, 'Melyik front hova kerül, elölnézetben'); const nezet = (L, A, x, w, felirat) => { const a0 = Math.min(...L.map(p => p.a[A])), a1 = Math.max(...L.map(p => p.b[A])), sk = Math.min(w / (a1 - a0), 1300 / 2740); t(felirat, x, 262, 34, { v: 650 }); for (const p of L) { const X = x + (p.a[A] - a0) * sk, Y = 300 + (2740 - p.b[1]) * sk, u = (p.b[A] - p.a[A]) * sk, v = (p.b[1] - p.a[1]) * sk; g.fillStyle = '#f3f0eb'; g.fillRect(X, Y, u, v); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(X, Y, u, v); const q = k.D.mozgo.find(z => z.id === p.mozgo); if (q.fajta === 'ajto') { g.fillStyle = INK; for (const z of p.pantok) g.fillRect(q.jel < 0 ? X + 5 : X + u - 15, Y + z * sk - 12, 10, 24); } const f = k.fogoVan(p) && k.D.al.find(z => z.mozgo === p.mozgo && z.nev === 'Fogantyú'); if (f) { g.fillStyle = KEK; g.fillRect(x + (f.a[A] - a0) * sk, 300 + (2740 - f.b[1]) * sk, Math.max(6, (f.b[A] - f.a[A]) * sk), Math.max(6, (f.b[1] - f.a[1]) * sk)); } jeles(X + u / 2, Y + v / 2, jel.get(p)); } };
    nezet(F.filter(p => !oldalt(p.k)), 2, B, 1150, 'Szekrénysor, a közlekedő felől'); nezet(F.filter(p => oldalt(p.k)), 0, 1370, 1000, 'Ülőke és felső szekrénysor'); g.fillStyle = INK; g.fillRect(1370, 1590, 10, 24); t('pánt', 1392, 1612, 28); g.fillStyle = KEK; g.fillRect(1500, 1590, 8, 24); t('fogantyú', 1522, 1612, 28);
    S.forEach((s, i) => { if (i % 6 === 0) lap(cim, 'Frontok rajza, elölnézet'); const x = B + i % 3 * 770, y = 240 + Math.floor(i % 6 / 3) * 710; lapRajz(x, y, 700, 560, s); const pt = pantOldal(s.p), R = [pt ? `${pt[0].toUpperCase() + pt.slice(1)}, felülről: ${s.p.pantok.map(ker).join(', ')} mm` : 'Fiókelőlap, pánt nélkül', k.fogoVan(s.p) ? `Fogantyú: ${fogoHely(s.p)}` : 'Nincs fogantyú']; let z = y + 580; for (const q of R.flatMap(q => tor(q, 27, 700))) { t(q, x + 20, z, 27); z += 36; } });
    furatok(S, cim);
    return vege();
  }
  const parKep = (jel, resz, x, y, w, h, m = 28, alul = false) => k.szekreny(jel, resz, Math.round(w * 1.15), Math.round(h * 1.15)).forEach((q, i) => { const fiokos = jel === 'Ü', X = alul ? x : x + i * (w + 20), Y = alul ? y + i * (h + m * 2.4) : y; g.drawImage(q, X, Y, w, h); t(i ? fiokos ? 'Kihúzott fiókokkal' : jel ? 'Nyitott ajtóval' : 'Nyitva' : fiokos ? 'Betolt fiókokkal' : jel ? 'Csukott ajtóval' : 'Csukva', X + w / 2, Y + h + m, m, { h: 'center', v: 600 }); });
  if (osszesit) {
    lap(cim, 'Látványkép'); if (oldalt(k.jel || '')) parKep(k.jel, 'mind', B, 220, W - 2 * B, 620, 36, true); else parKep(k.jel || '', 'mind', B, 230, 1140, 1340, 36);
    const E = elemek.flatMap(e => [e.al, ...(e.fajta === 'korpusz' ? [k.D.al.filter(p => p.k === e.k && p.tipus === 'Ajtólap')] : [])].map(al => [al, e.db])), al = E.flatMap(([L, db]) => Array(db).fill(L).flat()), uj = n => () => lap(cim, n);
    lap(cim, 'Tartalom és összesítő'); let y = tabla(B, y0 + 20, [['Elem', 900], ['db', 120, 1], ['Külső méret, sínnel és lábbal együtt: szélesség × mélység × magasság', 1200, 1]], elemek.map(e => { const d = [0, 1, 2].map(i => ker(Math.max(...e.al.map(p => p.b[i])) - Math.min(...e.al.map(p => p.a[i])))), [w, m] = oldalt(e.k) ? [d[0], d[2]] : [d[2], d[0]]; return [e.fajta === 'fiok' ? `${e.nev}, ${e.k.split('-')[0]}` : e.nev, e.db, `${w} × ${m} × ${d[1]} mm`]; }), uj('Tartalom, folytatás'));
    const sz = new Map(), el = new Map(); for (const p of al) if (!vasalat(p)) { const n = k.szin(p), [h, s] = M.meret(p); sz.set(n, (sz.get(n) || 0) + h * s * (p.reteg || 1) / 1e6); if (!p.osztas && p.el?.length) el.set(k.szinNev(p), (el.get(k.szinNev(p)) || 0) + M.elMeter([p])); }
    if (y > H - 500) { lap(cim, 'Anyagok'); y = y0 + 20; }
    y = tabla(B, y + 20, [['Anyag és szín', 1500], ['Nettó felület', 720, 1]], [...sz].map(([n, v]) => [n, `${szam(v, 2)} m²`]), uj('Anyagok, folytatás'));
    if (y > H - 300) { lap(cim, 'Élzáró'); y = y0 + 20; } y = tabla(B, y + 20, [['Élzáró színe, a frontok nélkül', 1500], ['Hossz, ráhagyás nélkül', 720, 1]], [...el].map(([n, v]) => [n, `${szam(v, 1)} m`]), uj('Élzáró, folytatás'));
    lap(cim, 'Lapok összesítve, kész méretek milliméterben'); const m = new Map(); for (const p of al) if (!vasalat(p)) { const [h, s, v] = M.meret(p), n = [k.szin(p), h, s, M.elzaras(p)].join('|'), q = m.get(n); if (q) q.db += p.reteg || 1; else m.set(n, { a: k.szin(p), h, s, v: p.osztas ? k.frontVa : p.reteg ? M.A.lap : v, el: M.elzaras(p), db: p.reteg || 1 }); }
    tabla(B, y0 + 20, [['Anyag és szín', 1100], ['Hossz', 200, 1], ['Szélesség', 200, 1], ['Vastagság', 200, 1], ['db', 140, 1], ['', 40], ['Élzárás', 420]], [...m.values()].sort((a, b) => a.a.localeCompare(b.a, 'hu') || b.h - a.h || b.s - a.s).map(q => [q.a, q.h, q.s, q.v, q.db, '', q.el]), uj('Lapok összesítve, folytatás'));
    lap(cim, 'Vasalat összesítve'); const v = new Map(); for (const e of elemek) for (const [n, d, tt, r] of vasLista(e, e.db)) { const q = [n, tt, r].join('|'); v.set(q, (v.get(q) || 0) + d); } const o = new Map(); for (const [q, d] of v) { const [n, tt] = q.split('|'), kk = n === 'Polctartó' ? [n, tt, 'ha a polc nem fixen rögzített'].join('|') : q; o.set(kk, (o.get(kk) || 0) + d); }
    y = tabla(B, y0 + 20, [['Vasalat', 420], ['db', 120, 1], ['', 40], ['Típus', 760], ['Méret és hely', 940]], [...o].sort((a, b) => a[0].localeCompare(b[0], 'hu')).map(([q, d]) => { const [n, tt, r] = q.split('|'); return [n, d, '', tt, r]; }), uj('Vasalat, folytatás')); if (y > H - 420) { lap(cim, 'Gyártás előtt tisztázandó'); y = y0; } tisztaz(y + 40);
  }
  function tisztaz(y) { t('Gyártás előtt tisztázandó', B, y, 36, { v: 650 }); for (const s of [`Az élzáró ${k.tipus.elzaro ? `típusa: ${k.tipus.elzaro}.` : 'típusa és vastagsága.'} A méretek kész méretek, élzárással együtt értendők.`, 'Az összekötés módja (csavar, tipli, köldök, nút) és a furatok helye. A rajzokon csak az ajtók pántfuratai vannak megadva, a többire a szerelési útmutató ad javaslatot.', 'A „nincs megadva” jelzésű vasalatok típusa. A pántok darabszáma és helye, valamint a fogantyú helye javaslat.', ...(k.tipus.megj ? [k.tipus.megj] : []), ...(elemek.some(e => e.al.some(p => p.nev === M.TAKARO)) ? ['A külső takarólap belülről, a korpusz oldallapján át kap rövid csavart, így kívül nem látszik. A 30 mm-nél hosszabb csavar kívül átjönne.'] : []), 'A famintás lapok szálirányát lapkiosztás előtt meg kell adni. Az élzárás javaslat: a látszó élek kapnak élzárót.']) { y += 48; t('• ' + s, B, y, 30); } }

  for (let n = 0; n < elemek.length; n++) {
    k.halad?.(n + 1, elemek.length); await new Promise(r => setTimeout(r, 0));
    const e = elemek[n], fi = e.fajta === 'fiok', nev = fi ? `${e.nev}, ${M.MODULOK.find(m => m.jel === e.k.split('-')[0])?.nev.toLowerCase() || 'ülőke'} (${e.k.split('-')[0].replace(/\d$/, q => /^Ü/.test(e.k) ? '' : q)})` : e.nev, sor = new Map();
    for (const p of [...e.al, ...(fi ? [] : [...ajtok(e).values()].flat())]) if (!vasalat(p)) { const q = kulcs(p); if (sor.has(q)) { sor.get(q).db++; sor.get(q).mind.push(p); } else sor.set(q, { p, db: 1, mind: [p], jel: betu(sor.size) }); }
    const S = [...sor.values()], al = `${e.db} db készül belőle${e.db > 1 ? ', a darabszámok egy darabra szólnak' : ''}`, tovabb = () => lap(nev, al + ' · folytatás'); lap(nev, al);
    const van = !fi && e.k !== 'Ü-tető', kw = 1000, kh = van ? 780 : 1000, K = k.kep(e, kw * 1.2, kh * 1.2); g.drawImage(K.kep, B, 230, kw, kh); const volt = [], takart = []; for (const s of S) { const J = s.mind.flatMap(K.pont).map(q => [B + q[0] * kw, 230 + q[1] * kh]), j = J.find(q => !volt.some(v => Math.hypot(v[0] - q[0], v[1] - q[1]) < 56)); if (j) { volt.push(j); jeles(...j, s.jel); } else if (!s.p.osztas) takart.push(s.jel); }
    if (takart.length) t(`A képen takarva: ${takart.join(', ')}`, B + 1000, van ? 1050 : 1290, 28, { c: HALK, h: 'right' });
    jelmagy(B, van ? 1050 : 1290); if (van) { const q = k.D.korpusz.find(z => z.id === e.k); if (oldalt(e.k)) parKep(q.modul, q.resz, B, 1075, 1000, 235, 28, true); else parKep(q.modul, q.resz, B, 1085, 490, 540); }
    let y = tabla(1130, y0 + 20, [['', 60], ['Lap', 350], ['db', 60, 1], ['Kész méret, mm', 270, 1], ['', 20], ['Anyag és szín', 300], ['Élzárás', 200]], S.map(s => { const m = M.meret(s.p); return [s.jel, s.p.nev + (pantOldal(s.p) ? `, ${[...new Set(s.mind.map(pantOldal))].join(' és ')}` : ''), s.db, `${m[0]} × ${m[1]} × ${s.p.osztas ? k.frontVa : m[2]}`, '', k.szin(s.p), M.elzaras(s.p)]; }), tovabb);
    const V = vasLista(e); if (V.length) { if (y > H - 260) { tovabb(); y = y0; } y = tabla(y === y0 ? B : 1130, y + 30, [['Vasalat', 270], ['db', 70, 1], ['', 20], ['Típus', 380], ['Méret és hely', 520]], V.map(([n, d, tt, r]) => [n, d, '', tt, r]), tovabb); }
    if (!osszesit) { if (van || y > 1390) { lap(nev, 'Megjegyzések'); y = 260; } else y = 1420; tisztaz(y + 30); }
    /* laprajzok és beépítés */
    lap(nev, 'Beépítés és laprajzok'); let yb;
    if (fi) { t('Felülnézet a szekrényben', B, 262, 34, { v: 650 }); const [ya, b] = felulnezet(e, B, 285, 640, 520); t('Fent a fal, lent a szekrény eleje', B, ya + 38, 26, { c: HALK }); const sorok = L => { const R = L.ki.map(([a, v]) => [a, `${ker(v)} mm`]); R.push(['Összesen', `${ker(L.ki.reduce((s, q) => s + q[1], 0))} mm`]); return R; };
      yb = tabla(B, ya + 90, [['Mélység, a faltól előre', 430], ['', 210, 1]], sorok(b.v), tovabb); if (yb + 480 < H) yb = tabla(B, yb + 10, [['Szélesség, balról jobbra', 430], ['', 210, 1]], sorok(b.u), tovabb);
      const h0 = Math.min(...k.D.al.filter(p => p.k === e.k && !vasalat(p) && p.tipus !== 'Lábazat').map(p => p.a[1])), Y = [...new Set(e.ids.filter(q => q.startsWith(e.k)).map(id => ker(Math.min(...k.D.al.filter(p => p.mozgo === id && p.tipus === 'Fióktest').map(p => p.a[1])) - h0)))].sort((a, b) => a - b); let q = Math.min(yb + 20, H - 120); for (const s of tor(`A fiók aljának magassága a korpusz aljától: ${Y.join(', ')} mm`, 28, 640, 600)) { t(s, B, q, 28, { v: 600 }); q += 36; } }
    else { t('Elölnézet, ajtók nélkül', B, 262, 34, { v: 650 }); yb = elolnezet(e, B, 300, 640, 1150) || 300; for (const s of tor('Balra a lapok közötti hely, jobbra a fiókok aljának magassága a korpusz aljától, mm.', 26, 640)) { t(s, B, yb + 10, 26, { c: HALK }); yb += 34; } }
    const cw = 545, ch = 455, x0 = 800; jelmagy(x0, 262); S.forEach((s, i) => { let j = i; if (i >= 9) { if ((i - 9) % 12 === 0) { lap(nev, 'Laprajzok, folytatás'); jelmagy(B, 262); } j = (i - 9) % 12; lapRajz(B + j % 4 * 575, 290 + Math.floor(j / 4) * ch, cw, ch - 10, s, e); } else lapRajz(x0 + j % 3 * (cw + 10), 290 + Math.floor(j / 3) * ch, cw, ch - 10, s, e); });
    if (!fi) furatok(S, nev);
  }
  return vege();
  function vege() { lapok.forEach((q, i) => { g = q.getContext('2d'); t(`${i + 1} / ${lapok.length}`, W - B, H - 46, 28, { h: 'right', c: HALK }); t('Méretek milliméterben, kész méret élzárással együtt', B, H - 46, 28, { c: HALK }); });
  return pdf(lapok); }
}
/* oldalanként egy JPEG képből álló PDF */
async function pdf(lapok) {
  const e = new TextEncoder(), ki = [], hol = []; let n = 0; const ir = x => { const b = typeof x === 'string' ? e.encode(x) : x; ki.push(b); n += b.length; }, obj = (i, s) => { hol[i] = n; ir(`${i} 0 obj\n${s}\nendobj\n`); }, N = lapok.length;
  ir('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${lapok.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (let i = 0; i < N; i++) {
    const c = lapok[i], b = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .88))).arrayBuffer()), o = 3 + i * 3, s = 'q 842 0 0 595.5 0 0 cm /K Do Q'; const w = c.width, h = c.height; c.width = c.height = 0;
    obj(o, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 595.5]/Resources<</XObject<</K ${o + 1} 0 R>>>>/Contents ${o + 2} 0 R>>`); hol[o + 1] = n; ir(`${o + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`); ir(b); ir('\nendstream\nendobj\n'); obj(o + 2, `<</Length ${s.length}>>stream\n${s}\nendstream`);
  }
  const x = n, db = 3 + N * 3; ir(`xref\n0 ${db}\n0000000000 65535 f \n${Array.from({ length: db - 1 }, (_, i) => String(hol[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${db}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(ki, { type: 'application/pdf' });
}
