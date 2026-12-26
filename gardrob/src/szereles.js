// A gardrób szerelési útmutatójának adatai: korpuszok, fiókok, helyszíni sorrend. A furatokat és a rajzokat a kozos/szereles.js számolja.
import * as M from './model.js';
import * as G from './gyartas.js';
import { korpuszLepesek } from '../../kozos/kotes.js';
import { szerelesPdf } from '../../kozos/szereles.js';
const { V } = M, F = G.FIOK, sz = G.sz;
const fajta = p => p.anyag === 'hdf' ? 'hat' : p.nev === 'Sín' ? 'sin' : p.nev === 'Fogantyú' ? 'egyeb' : p.anyag === 'fem' ? 'lab' : 'lap';
const lapja = (p, i) => ({ id: i, jel: p.jel, nev: p.nev, a: [...p.a], b: [...p.b], fajta: fajta(p), polc: /^Polc/.test(p.nev), meret: p.l && `${sz(p.l.h)} × ${sz(p.l.s)} × ${sz(p.l.v)}` });
export function egysegek(be, csak = 0, resz = '') {
  const ki = [], m = new Map();
  for (const c of M.SZEKRENYEK) {
    if (csak && c.n !== csak) continue; const FI = G.fiokok(c, be);
    for (const E of G.elemek(be, c.n)) {
      if (resz && !E.kod.startsWith(resz)) continue; const fi = !!E.f, u = { lapok: E.al.filter(p => !p.folyt).map(lapja), pontok: [], vas: [], jegyzet: [], db: E.db };
      if (fi) { fiokEgyseg(u, E, c, be); } else {
        const t = E.al.find(p => p.folyt); if (t) { const l = u.lapok.find(p => /tetőlap/i.test(p.nev)); for (const i of [0, 1, 2]) { l.a[i] = Math.min(l.a[i], t.a[i]); l.b[i] = Math.max(l.b[i], t.b[i]); } const bal = t.a[0] > l.a[0]; l.b[0] = Math.max(l.b[0], l.a[0] + c.w); l.a[0] = Math.min(l.a[0], l.b[0] - c.w); l.kivag = { a: [bal ? l.a[0] : l.b[0] - V, l.a[1], c.d], b: [bal ? l.a[0] + V : l.b[0], l.b[1], c.teto] }; u.jegyzet.push('A túlnyúló tetőlap elülső sarkát (150 × 18 mm, pirossal) fúrás előtt fűrészeld ki, ide kerül a hátfal 01-es lapja.'); }
        const also = E.kod === 'also', L = u.lapok; for (const l of L) if (l.fajta === 'lab' && also) u.pontok.push({ p: [(l.a[0] + l.b[0]) / 2, 100, (l.a[2] + l.b[2]) / 2], n: [1, -1], tip: 'lab' });
        if (also) for (const f of FI) for (const [u0, s] of [[f.o * (f.nyil + V) + V, 1], [f.o * (f.nyil + V) + V + f.nyil, -1]]) { const tuk = c.dir === '-x', x = tuk ? c.w - u0 : u0, n = [0, tuk ? -s : s], y = f.polc + F.sinY, Z = G.SIN[G.sinHossz(c)].szekreny; for (const z of Z) u.pontok.push({ p: [x, y, c.d - V - z], n, tip: 'sin', d: 3 }); }
        if (!also && c.lift) for (const [x, s] of [[V, 1], [c.w - V, -1]]) u.pontok.push({ p: [x, M.LIFT.forgasY, M.LIFT.forgas], n: [0, s], tip: 'lift' });
        if (!also) M.spotok(c).forEach((_, i, A) => u.pontok.push({ p: [c.w * (A.length === 1 ? 1 / 2 : [1 / 6, 1 / 2, 5 / 6][i]), 2740 - V, c.d + M.TULNYULAS / 2], n: [1, -1], tip: 'spot' }));
        u.lepesek = korpuszLepesek(u); const labak = L.filter(l => l.fajta === 'lab');
        if (also) { u.lepesek.push({ cim: 'Lábak', uj: labak, alul: 1, szoveg: ['Fektesd a szekrényt a hátára, és csavarozd fel a négy lábat a fenéklap aljára. A láb közepe mindkét széltől 65 mm.'] }); const sin = FI.length; if (sin) u.lepesek.push({ cim: 'Fióksínek a szekrénybe', uj: [], mutat: FI.flatMap(f => sinek(f, c)), szoveg: [`Húzd ki a sínből a belső elemet, és a külsőt csavarozd az oldallapra a kék furatokba. A sín eleje ${V} mm-re van az oldallap elejétől.`, `A sín középvonala ${F.sinY} mm-re van a fiók alatti polctól. Vízmértékkel ellenőrizd.`] }); }
        else u.vas.push(['Felső támasz', 4, 'csak a helyszínen, a mennyezethez feszítve']);
        if (also) u.vas.push(['Láb, 100 mm', 4, 'alulról, a mellékelt csavarral']); if (also && FI.length) u.vas.push([`Fióksín, ${G.sinHossz(c)} mm`, `${FI.length} pár`, 'Ø2 előfúrás, 3,5 × 13 mm-es csavar']); if (!also && c.lift) u.vas.push(['Akasztólift', 1, 'a furatkép a lift adatlapja szerint']); if (!also) u.vas.push(['LED-spot', M.spotok(c).length, 'a furat a megvett spot szerint']);
        if (!also) u.lapok = L.filter(l => l.fajta !== 'lab'); if (!M.hatlap(c)) u.jegyzet.push('Ennek a korpusznak nincs saját hátlapja, a helyszínen felcsavarozott hátfal merevíti. Addig két átlós léccel fogd meg hátul.');
        if (L.some(l => l.polc)) u.jegyzet.push('A polcok fixen, csavarral vannak rögzítve, ezért az oldallapok kívül csavarfejet kapnak. A látszó oldalon takarósapka kell rájuk.');
      }
      const kulcs = JSON.stringify([E.kod.replace(/\d/, ''), u.lapok.map(l => [l.nev, l.a.map(Math.round), l.b.map(Math.round), l.kivag ? 1 : 0]), u.pontok]), k2 = fi ? JSON.stringify(E.al.map(p => p.a.map((v, i) => sz(p.b[i] - v)))) : kulcs, q = m.get(k2);
      if (q) { q.db += u.db; q.helyek.push(c.n); } else { Object.assign(u, { n: c.n, fi, helyek: [c.n], alap: E.nev, kod: E.kod }); m.set(k2, u); ki.push(u); }
    }
  }
  const ne = n => `${n === 1 || n === 5 ? 'az' : 'a'} ${n}.`, lista = L => L.length < 2 ? `${L[0]}.` : `${L.slice(0, -1).map(n => n + '.').join(', ')} és ${L.at(-1)}.`;
  for (const u of ki) { const H = [...new Set(u.helyek)]; u.nev = u.fi ? `${u.alap}, ${lista(H)} szekrény` : `${lista(H)} szekrény, ${u.alap.toLowerCase()}`; u.hova = ''; if (H.length > 1) u.jegyzet.push(`A rajzon ${ne(H[0])} szekrény jelei állnak. ${ne(H[1])[0].toUpperCase() + ne(H[1]).slice(1, ne(H[1]).indexOf(' '))} ${lista(H.slice(1))} szekrény lapjai ugyanilyenek, a jelük ${H.slice(1).map(n => n + '-').join(' és ')} kezdetű.`); }
  const S = u => u.fi ? 50 + u.n : [6, 7, 8, 9, 3, 4, 5, 1, 2].indexOf(u.n) + (u.kod === 'also' ? 0 : .5);        // a kicsiktől a nagyok felé, végül a fiókok
  return ki.sort((a, b) => S(a) - S(b));
}
const sinek = (f, c) => [f.doboz.u0 - 12, f.doboz.u0 + f.doboz.w].map(u => { const x = c.dir === '-x' ? c.w - u - 12 : u, y = f.polc + F.sinY; return { nev: 'Sín', fajta: 'sin', a: [x, y - 22.5, f.doboz.m0], b: [x + 12, y + 22.5, c.d - V], szin: '#aab4c8' }; });
function fiokEgyseg(u, E, c, be) {
  const f = E.f, D = f.doboz, ac = G.sinHossz(c) === 550 ? [80, 265, 450] : [80, 250], b = r => u.lapok.filter(l => r.test(l.nev)), alj = b(/alja/)[0], hat = b(/hátulja/)[0], old = b(/oldala/), ele = b(/eleje/)[0], sin = b(/^Sín/), sy = f.polc + F.sinY;
  u.kotes = (P, Q) => P === ele ? Q === alj ? { hely: [60, Q.b[0] - Q.a[0] - 60] } : { hely: [90, 165] } : old.includes(P) ? Q === alj ? { hely: ac } : { hely: [90, 165] } : P === hat ? { hely: [60, Q.b[0] - Q.a[0] - 60] } : {};
  for (const o of old) { const bal = o.a[0] < alj.a[0], x = bal ? o.a[0] : o.b[0]; for (const z of G.SIN[G.sinHossz(c)].fiok) u.pontok.push({ p: [x, sy, D.m0 + D.hossz - z], n: [0, bal ? -1 : 1], tip: 'sin', d: 3 }); }
  u.lepesek = [{ cim: 'Fiók alja és hátulja', uj: [alj, hat], az: 212, szoveg: ['A hátulja az alja mögé kerül, az alsó élük egy síkban van.'] }, { cim: 'Két oldal', uj: old, szoveg: ['Az oldalak a hátulja és az alja mellé kerülnek. Ellenőrizd az átlókat.'] }, { cim: 'Fiók eleje', uj: [ele], szoveg: ['Az első lap mindkét oldalon és alul túlnyúlik a dobozon. Mérd ki, hogy a két oldalon egyforma legyen.', 'A csavarfejekre takarósapka kerül.'] }, { cim: 'Sín a fiók oldalára', uj: sin, szoveg: [`A sín belső eleme a doboz elejétől indul, a középvonala a fiókoldal aljától ${sz(F.sinY - F.alj)} mm.`, ...(G.FOGOK[be.fogo || 'nincs'].h ? ['A fogantyú furatait a megvett fogantyú furattávja szerint jelöld, az első lap közepén.'] : [])] }];
  u.vas.push(['Takarósapka', 6, 'a fiók elejének csavarfejeire'], [`Fióksín, ${G.sinHossz(c)} mm`, '1 pár', 'Ø2 előfúrás, 3,5 × 13 mm-es csavar']); if (G.FOGOK[be.fogo || 'nincs'].h) u.vas.push(['Fogantyú', 1, G.fogoNev(be)]);
}
function helyszin(be) {
  const L = []; for (const t of M.testek()) { if (t.tipus === 'fal' || t.tipus === 'padlo' || t.tipus === 'mennyezet') continue; if (t.cab) L.push({ a: t.a, b: t.b, cs: t.tamasz ? 'tamasz' : `${t.cab}${t.a[1] < 1403 ? 'a' : 'f'}` }); else if (/Hátfal/.test(t.nev)) L.push({ a: t.a, b: t.b, cs: 'hatfal' }); else if (/takarólap/.test(t.nev)) L.push({ a: t.a, b: t.b, cs: 'takaro' }); }
  for (const c of M.SZEKRENYEK) for (const f of G.fiokok(c, be)) { const p = M.hely(c, f.elo.u0, c.d - V, f.elo.y0), q = M.hely(c, f.elo.u0 + f.elo.w, c.d, f.elo.y1); L.push({ a: p.map((v, i) => Math.min(v, q[i])), b: p.map((v, i) => Math.max(v, q[i])), cs: 'fiok' }); }
  const van = M.SZEKRENYEK.filter(c => G.vanFiok(be, c)).map(c => c.n + '.').join(' és ');
  return { lapok: L, az: 152, leiras: 'A rajz az ablak felől, felülről nézi a szobát, a falak nélkül. A most kerülő rész sárga.', lepesek: [
    { cim: 'Kitűzés', szoveg: ['Mérd le a szobát: 5150 × 3000 mm, a gardrób 2068 mm széles, a belmagasság 2840 mm. A belmagasságot minden saroknál mérd meg, mert a bútor és a támaszok pontosan kitöltik.', 'Keresd meg a padló legmagasabb pontját, onnan húzz körben vízszintes jelet 100 mm magasan, ez a korpuszok alja.', 'Jelöld a padlón a szekrények elejét: az 1. és a 2. szekrény 650 mm, a többi 400 mm mély.', 'Keresd meg a falban futó vezetékeket és csöveket, mielőtt fúrsz.'] },
    { cim: 'Élére állított takarólap', cs: ['takaro'], szoveg: ['A 2. szekrény bal oldala és a fal közé kerül, az eleje a 2. szekrény elejével egy síkban.', 'Előbb csak támaszd oda, a 2. szekrény belsejéből 4 × 30 mm-es csavarral fogd meg, miután az a helyén van.'] },
    { cim: '2. szekrény, alsó korpusz', cs: ['2a'], szoveg: ['Ez a sarok, ehhez igazodik minden. Állítsd vízszintbe és függőbe a lábakkal.', 'Innen haladj jobbra.'] },
    { cim: '3., 4. és 5. szekrény, alsó korpusz', cs: ['3a', '4a', '5a'], szoveg: ['Told szorosan egymás mellé, elöl és felül igazítsd síkba, szorítóval fogd össze.', 'A szomszéd korpuszokat 4-4 összekötő csavarral húzd össze, az elülső éltől 50 mm-re, a polcoktól távolabb.'] },
    { cim: '6., 7., 8. és 9. szekrény, alsó korpusz', cs: ['6a', '7a', '8a', '9a'], szoveg: ['A hátuk az ágy felé néz. Az átjáró 780 mm széles, ezt az 5. és a 6. szekrény között mérd ellenőrzésként.', 'Itt is 4-4 összekötő csavar kell szomszédonként.'] },
    { cim: '1. szekrény, alsó korpusz', cs: ['1a'], szoveg: ['A fürdőajtó mellé kerül. Nyisd ki az ajtót, és nézd meg, hogy a kilincs szabadon elfordul.'] },
    { cim: 'Felső korpuszok a hátsó falnál', cs: ['2f', '3f', '4f', '5f'], szoveg: ['Két ember kell hozzá. Emeld rá az alsóra, igazítsd síkba az elejét, és korpuszonként 4 összekötő csavarral fogd össze.', 'Utána a szomszédokat is csavarozd össze.', 'Előbb vezesd ki a spotok kábelét, később nem férsz hozzá.'] },
    { cim: 'A többi felső korpusz', cs: ['6f', '7f', '8f', '9f', '1f'], szoveg: ['Ugyanígy, a 9. szekrénytől a 6. felé, végül az 1.', 'A rögzítésig senki ne kapaszkodjon beléjük.'] },
    { cim: 'Támaszok és falrögzítés', cs: ['tamasz'], szoveg: ['Szekrényenként 4 támaszt feszíts a mennyezethez, 100 mm magasan.', 'Az 1–5. szekrényt a felső korpuszon át, szekrényenként 2 rögzítővel csavarozd a falhoz. A tiplit a fal anyagához válaszd: tégla, beton és gipszkarton mást kíván.', 'Terhelni csak ezután szabad, rögzítés nélkül a szekrény eldőlhet.'] },
    { cim: 'Hátfal a 6–9. szekrény hátára', cs: ['hatfal'], az: 60, szoveg: ['Alulról felfelé: H-04, H-03, H-02, végül az átjáró fölé a H-01, a két H-05 lábtakaró az 5. szekrény oldalára.', 'Hézag: felül, a jobb falnál és a H-03 és H-04 között 5 mm.', 'Szekrényenként 12 konfirmáttal rögzítsd az oldallapok hátsó élébe, Ø7 átmenő és Ø5 az élben. Oldalanként 6 csavar, felülről lefelé kb. 450 mm-enként, az oldallap közepénél.', 'A lamellás falpanel csak ezután kerülhet rá.'] },
    ...(van ? [{ cim: 'Fiókok betolása', cs: ['fiok'], az: 215, szoveg: [`A ${van} szekrény alsó részébe kerülnek. Told be kattanásig, és nézd meg, hogy körben 3 mm hézag marad.`, 'A sín csavarjainak hosszúkás furatában le és fel lehet állítani, utána húzd meg a többi csavart.'] }] : []),
    { cim: 'Befejezés', szoveg: ['Szereld be az 1. és a 2. szekrénybe a ruhaliftet a saját útmutatója szerint, és próbáld ki terhelés nélkül.', 'A spotokat villanyszerelő kösse be, áramtalanított hálózaton.', 'Tedd fel a takarósapkákat, és húzd után az összes összekötő csavart.', 'Ellenőrizd: minden fiók és lift akadálytalan, a szekrények nem mozdulnak.'] }] };
}
export const szereles = ({ be, n = 0, resz = '', kep, halad }) => szerelesPdf({ cim: n ? `Gardrób, ${n}. szekrény` : 'Gardróbszoba', kep, halad, egysegek: egysegek(be, n, resz), helyszin: n ? null : helyszin(be), meretNote: `A rajzok az élzáró nélküli lapra számolnak. Az élzárt elülső éltől mérve minden mérethez add hozzá az élzáró vastagságát, ${sz(be.el)} mm-t.`,
  leiras: ['A korpuszokat a műhelyben vagy a szobában fekve építsd össze, egyesével, és csak a végén állítsd fel.', ...(n ? [] : ['Kezdd a 6. szekrény alsó korpuszával: keskeny és egyszerű, jó próba a nagyok előtt. A legnagyobbakat, az 1. és a 2. szekrényt hagyd későbbre.'])], eszkoz: ['Lyukfűrész a spotokhoz, létra, két ember a felső korpuszokhoz'] });
