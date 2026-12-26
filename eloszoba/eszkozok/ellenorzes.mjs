// Méret- és ütközésvizsgálat a V13 terv és a leírás alapján: npm run ellenorzes
import * as M from '../src/model.js';
import { NF_MINTA, nfGond } from '../src/nettfront.js';
let hiba = 0; const all = (nev, jo, kapott = '') => { if (!jo) hiba++; console.log(jo ? 'jó   ' : 'HIBA ', nev, kapott); };
const { al, mozgo, korpusz } = M.epit(), H = M.HELYISEG, A = M.A, e = .01;
const egy = (nev, a, b) => all(nev, Math.abs(a - b) < e, `${a}`);
egy('közlekedő hossza 7+95+86+95+247', 70 + 950 + 860 + 950 + 2470, 5300);
egy('bejárati oldal 69+248', 690 + 2480, H.eloter.x1 - H.eloter.x0); egy('WC oldal 178+80+59', 1780 + 800 + 590, H.eloter.x1 - H.eloter.x0);
egy('jobb oldal 6+80+17+199+204+24', 60 + 800 + 170 + 1990 + 2040 + 240, 5300);
egy('magasság', A.lab + A.also + A.felso + A.felsoSav, A.belmagassag);
egy('szekrénysor hossza', M.MODULOK.reduce((s, m) => s + m.w, 0), 2400);
egy('az ülőke és a sarok homloksíkja', M.ULOKE.z0 + M.ULOKE.d, M.MODULOK.at(-1).z0 + 400); egy('bútormentes falszakasz', H.eloter.x1 - M.ULOKE.x0 - M.ULOKE.w, 480);
egy('a felső szekrénysor teteje', M.POLCSOR.y0 + M.POLCSOR.h, A.lab + A.also + A.felso); egy('a felső szekrénysor homloksíkja', M.POLCSOR.z0 + M.POLCSOR.d, M.ULOKE.z0 + M.ULOKE.d);
for (const m of M.MODULOK) for (const r of [m.also, m.felso]) if (r?.fakk) egy(`${m.jel} polcközök`, r.fakk.reduce((a, b) => a + b) + 5 * 18, r === m.also ? A.also : A.felso);
for (const p of al.filter(p => p.tipus === 'Takarólap')) all('a takarólap az ülőke fölött, a homloksíkon belül van', p.a[1] >= M.ULOKE.h && p.b[2] <= M.ULOKE.z0 + M.ULOKE.d + e && p.b[0] - p.a[0] === 18);
all('a felső takaróléc a mennyezetig ér', al.filter(p => p.tipus === 'Takaróléc').every(p => p.a[1] === 2740 && p.b[1] === 2840));
for (const k of korpusz) { const L = al.filter(p => p.k === k.id && p.nev !== 'Fogantyú' && !/^Takaró/.test(p.tipus)); all(`${k.nev} befoglaló`, [0, 1, 2].every(i => Math.min(...L.map(p => p.a[i])) >= k.a[i] - e && Math.max(...L.map(p => p.b[i])) <= k.b[i] + e)); }
const fr = M.frontlista(al); console.log(fr.map(f => `${f.db}× ${f.tipus} ${f.w}×${f.h}`).join(', '));
for (const k in NF_MINTA) all(`Nett Front ${k} mérethatár`, !nfGond(k, fr).some(g => /mérethatár/.test(g)));
// dupla oldal: a takarólap a szekrény külső síkján van, mögötte teljes felületen korpuszlap, és a fronttól oldalt csak a 2 mm-es hézag választja el
{ const T = al.filter(p => p.nev === M.TAKARO); egy('külső takarólapok száma', T.length, 6);
  for (const t of T) { const i = /^[ÜP]/.test(t.k) ? 0 : 2, o = al.find(p => p.k === t.k && p.nev === 'Jobb oldallap'), f = al.filter(p => p.k === t.k && p.osztas).reduce((x, p) => Math.max(x, p.b[i]), 0), k = korpusz.find(q => q.id === t.k); all(`${t.k} dupla oldal`, Math.abs(o.b[i] - t.a[i]) < e && Math.abs(t.b[i] - k.b[i]) < e && Math.abs(k.b[i] - f - 2) < e && o.anyag === 'korpusz'); }
  for (const m of mozgo.filter(m => m.fajta === 'ajto')) { const p = al.find(p => p.mozgo === m.id), i = /^[ÜP]/.test(p.k) ? 0 : 2; if (T.some(t => t.k === p.k && Math.abs(t.b[i] - p.b[i]) < 5)) all(`${m.id} pántja nem a dupla oldalon van`, m.jel < 0); } }
// a szomszédos frontok hézaga
const F = al.filter(p => p.osztas); for (const a of F) for (const b of F) for (const i of [0, 1, 2]) { const d = b.a[i] - a.b[i], o = [0, 1, 2].filter(q => q !== i); if (d >= -e && d < 30 && o.every(q => Math.min(a.b[q], b.b[q]) - Math.max(a.a[q], b.a[q]) > 1) && Math.abs(d - 4) > e) all(`fuga ${a.id} ${b.id}`, false, d); }
// átfedés: nyugalmi helyzet
const atfed = (p, q) => [0, 1, 2].every(i => Math.min(p.b[i], q.b[i]) - Math.max(p.a[i], q.a[i]) > e); let n = 0;
for (const be of [{}, { aljlap: false }, { nyitott: 'uloke' }, { nyitott: 'eloter' }]) { const B = M.epit(be).al, x = M.panel(be).flatMap(p => B.filter(q => atfed(p, q)).map(q => `${p.hely} / ${q.id} ${q.nev}`)); all('a falpanel nem ér bútorba ' + JSON.stringify(be), !x.length, x.slice(0, 4).join(', ')); }
al.forEach((p, i) => al.slice(i + 1).forEach(q => { if (atfed(p, q)) { n++; if (n < 9) console.log('  átfedés:', p.id, p.nev, '/', q.id, q.nev); } })); all('nincs egymásba érő alkatrész', !n, n);
for (const be of [{ fogo: 'rud320' }, { fogo: 'gomb' }, { fogo: 'szeles' }, { fogo: 'nyomos' }, { nyitott: 'uloke' }, { nyitott: 'eloter' }, { labazat: true }, { labazat: true, felsolec: false }, { aljlap: false }]) { const B = M.epit(be).al; let n = 0; B.forEach((p, i) => B.slice(i + 1).forEach(q => { if (atfed(p, q)) { n++; if (n < 5) console.log('  ', p.id, p.nev, '/', q.id, q.nev); } })); all('változat: ' + JSON.stringify(be), !n, n); }
// a tárgyak szabad helyen állnak (a körbefoglaló körükkel számolva)
for (const d of Object.values(M.DEKOR)) { const [x, y, z] = d.hely, R = d.meret[2] ? Math.hypot(d.meret[0], d.meret[2]) / 2 : d.meret[0] / 2, q = { a: [x - R, y, z - R], b: [x + R, y + d.meret[1], z + R] }, u = [...al.filter(p => !p.mozgo), ...M.panel()].filter(p => atfed(p, q)); all(`${d.nev} szabad helyen áll`, !u.length && x + R < H.eloter.x1, u.map(p => p.nev || p.tipus).join(', ')); }
// élzárás
{ const E = (k, nev) => { const p = al.find(p => p.k === k && p.nev === nev); return M.elzaras(p); }, el = (k, nev, v) => all(`élzárás: ${k} ${nev}`, E(k, nev) === v, E(k, nev));
  el('2A-alsó', 'Bal oldallap', '1 hosszú'); el('2A-alsó', 'Polc', '1 rövid'); el('2A-alsó', 'Hátlap', 'nincs'); el('2A-alsó', 'Tálca alja', 'nincs'); el('2A-alsó', 'Tálca oldala', '1 hosszú'); el('2A-alsó', 'Tálca eleje', '1 hosszú, 2 rövid'); el('2A-alsó', 'Ajtólap', 'körben'); el('Ü-tető', 'Ülőke fedőlapja', '1 hosszú, 1 rövid'); el('S-alsó', 'Sarokpolc alja', '2 oldal'); el('P', 'Alsó burkolólap', '1 hosszú, 1 rövid'); }
// mozgástér: 90 fokra nyitott ajtók, kihúzott fiókok és tálcák
const moz = m => al.filter(p => p.mozgo === m.id && p.nev !== 'Fogantyú').map(p => {
  if (m.fajta === 'fiok') return { ...p, a: p.a.map((v, i) => v + m.ir[i] * m.ut), b: p.b.map((v, i) => v + m.ir[i] * m.ut) };
  const [x, , z] = m.forgas, s = m.jel, P = [p.a, p.b].map(([a, y, c]) => [x + s * (c - z), y, z - s * (a - x)]); return { ...p, a: P[0].map((v, i) => Math.min(v, P[1][i])), b: P[0].map((v, i) => Math.max(v, P[1][i])) };
});
const nyitva = mozgo.filter(m => m.fajta !== 'lift').map(m => [m, moz(m)]), all2 = al.filter(p => !p.mozgo); n = 0;
const szoba = p => (p.a[0] >= -e && p.b[0] <= 1140 + e) || (p.a[2] >= 3020 - e && p.b[2] <= 5060 + e && p.b[0] <= 4310) || (p.a[0] >= -e && p.b[0] <= 1830 && p.a[2] >= 1030 - e && p.b[2] <= 5060);
nyitva.forEach(([m, L], i) => { for (const p of L) { if (!szoba(p)) { n++; console.log('  falba ér:', m.id); } for (const q of [...all2, ...nyitva.slice(i + 1).flatMap(x => x[1])]) if (atfed(p, q)) { n++; if (n < 9) console.log('  ütközés:', m.id, p.nev, '/', q.id, q.nev); } } });
all('minden ajtó, fiók és tálca egyszerre nyitható', !n, n);
const legkisebb = Math.min(...nyitva.flatMap(([m, L]) => m.fajta === 'ajto' ? L.map(p => p.a[0]) : [])); console.log('szabad átjáró a nyitott ajtó mellett:', legkisebb, 'mm');
console.log(al.length, 'alkatrész,', korpusz.length, 'korpusz,', mozgo.length, 'mozgó egység, bútorlap', M.ker(M.terulet(M.laplista(al))), 'm²'); process.exit(hiba ? 1 : 0);
