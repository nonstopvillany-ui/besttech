// A készlet Excel-fájlja: írás és olvasás külső könyvtár nélkül. Az olvasás a ChatGPT, az Excel, a Numbers és a Google Táblázatok fájljait is érti.
import { zip } from '../kozos/szabas.js';
export const OSZLOP = [['kep', 'Kép', 9], ['nev', 'Termék', 38], ['kat', 'Kategória', 18], ['db', 'Mennyiség', 12], ['me', 'Egység', 10], ['hely', 'Helyiség', 20], ['allv', 'Állvány', 24], ['polc', 'Polc', 14], ['megj', 'Megjegyzés', 44], ['id', 'Azonosító', 12]];
// ékezet, nagybetű és írásjel nélkül
export const sima = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// más fejlécek, amelyeket szintén elfogadunk
const MAS = { nev: ['termek', 'termek neve', 'termeknev', 'megnevezes', 'nev', 'cikk', 'cikknev', 'aru', 'targy', 'eszkoz'], kat: ['kategoria', 'csoport', 'tipus'], db: ['mennyiseg', 'db', 'darab', 'darabszam', 'keszlet'], me: ['egyseg', 'mertekegyseg', 'me'], hely: ['helyiseg', 'hely', 'helyszin', 'raktar'], allv: ['allvany', 'szekreny', 'polcrendszer', 'oldal'], polc: ['polc', 'szint', 'polcszam', 'polc szama'], megj: ['megjegyzes', 'leiras', 'kulcsszavak', 'egyeb'], id: ['azonosito'] };
export const UTMUTATO = `Ez az Excel az otthoni raktáram készlete. Szóban fogom elmondani, melyik termék hol van és mennyi van belőle. Aszerint egészítsd ki vagy módosítsd a „Készlet” lapot.

Szabályok:
- Az oszlopok neve és sorrendje maradjon: Kép, Termék, Kategória, Mennyiség, Egység, Helyiség, Állvány, Polc, Megjegyzés, Azonosító.
- Az Azonosítót és a képeket ne módosítsd. Új sornál az Azonosító és a Kép maradjon üres.
- Egy termék egy helyen egy sor. Ha ugyanaz két helyen is van, az két sor.
- A meglévő sorokat hagyd meg, hacsak mást nem mondok.
- A Mennyiség oszlopban csak szám legyen. Ha nem mondtam, hagyd üresen, ne találd ki.
- A Megjegyzésbe írd be, milyen más néven kereshetem még a terméket.
- Ha a hely nem egyértelmű, kérdezz vissza.
- Ha azt mondom, kész, add vissza a teljes táblázatot letölthető .xlsx fájlként.

Példa: „Süllyesztett LED panel, tíz darab, a padláson a bal oldali polcon, az ötödiken.”
Termék: Süllyesztett LED panel · Kategória: Világítás · Mennyiség: 10 · Egység: db · Helyiség: Padlás · Állvány: Bal oldali polc · Polc: 5`;

// kepek: Map, azonosító → { u: JPEG data URL, w, h }
export function iras(lista, kepek = new Map()) {
  const f = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const sor = (S, r, st, mag) => `<row r="${r}"${mag ? ' ht="49" customHeight="1"' : ''}>${S.map((v, i) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${String.fromCharCode(65 + i)}${r}"><v>${v}</v></c>` : `<c r="${String.fromCharCode(65 + i)}${r}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`).join('')}</row>`;
  const K = lista.map((t, i) => [t.id, kepek.get(t.id), i + 1]).filter(k => k[1]), lap = (S, W, fej) => `${f}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${fej ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews><cols>${W.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${S.map((s, i) => sor(s, i + 1, fej && !i ? 1 : 0, fej && K.some(k => k[2] === i))).join('')}</sheetData>${fej ? `<autoFilter ref="A1:J${S.length}"/>${K.length ? `<drawing xmlns:r="${R}" r:id="rId1"/>` : ''}` : ''}</worksheet>`;
  const T = 'application/vnd.openxmlformats-officedocument.spreadsheetml', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006';
  return new Blob(zip([
    ['[Content_Types].xml', `${f}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${K.length ? '<Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''}<Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${T}.worksheet+xml"/></Types>`],
    ['_rels/.rels', `${f}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${f}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Készlet" sheetId="1" r:id="rId1"/><sheet name="Útmutató" sheetId="2" r:id="rId2"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${f}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${f}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', lap([OSZLOP.map(o => o[1]), ...lista.map(t => OSZLOP.map(([k]) => t[k]))], OSZLOP.map(o => o[2]), true)],
    ['xl/worksheets/sheet2.xml', lap(UTMUTATO.split('\n').map(s => [s]), [120])],
    ...(K.length ? [
      ['xl/worksheets/_rels/sheet1.xml.rels', `${f}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`],
      ['xl/drawings/_rels/drawing1.xml.rels', `${f}<Relationships xmlns="${P}/relationships">${K.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/image" Target="../media/image${i + 1}.jpg"/>`).join('')}</Relationships>`],
      ['xl/drawings/drawing1.xml', `${f}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${R}">${K.map(([id, k, s], i) => { const q = 571500 / Math.max(k.w, k.h), cx = Math.round(k.w * q), cy = Math.round(k.h * q); return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>25400</xdr:colOff><xdr:row>${s}</xdr:row><xdr:rowOff>25400</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i + 2}" name="Kép ${i + 1}" descr="${x(id)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${i + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`; }).join('')}</xdr:wsDr>`],
      ...K.map(([, k], i) => [`xl/media/image${i + 1}.jpg`, Uint8Array.from(atob(k.u.split(',')[1]), c => c.charCodeAt(0))]),
    ] : []),
  ]), { type: `${T}.sheet` });
}

async function kibont(buf) {                                          // ZIP: { név: szöveget adó függvény }
  const d = new DataView(buf), u = new Uint8Array(buf); let v = buf.byteLength - 22; while (v >= 0 && d.getUint32(v, true) !== 0x06054b50) v--; if (v < 0) throw new Error('Ez nem Excel-fájl.');
  const F = {}; let p = d.getUint32(v + 16, true); for (let n = d.getUint16(v + 10, true); n--;) {
    if (d.getUint32(p, true) !== 0x02014b50) throw new Error('A fájl sérült.'); const mod = d.getUint16(p + 10, true), h = d.getUint32(p + 20, true), a = d.getUint16(p + 28, true), hol = d.getUint32(p + 42, true), nev = new TextDecoder().decode(u.subarray(p + 46, p + 46 + a));
    F[nev] = async nyers => { const k = hol + 30 + d.getUint16(hol + 26, true) + d.getUint16(hol + 28, true), b = u.subarray(k, k + h); if (!mod) return nyers ? b : new TextDecoder().decode(b); if (mod !== 8) throw new Error('Ismeretlen tömörítés.'); if (!self.DecompressionStream) throw new Error('Ez a böngésző nem tudja kibontani az Excelt. Mentsd CSV-ként, azt be tudja olvasni.'); const v = new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))); return nyers ? new Uint8Array(await v.arrayBuffer()) : v.text(); };
    p += 46 + a + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  } return F;
}
const xml = s => new DOMParser().parseFromString(s, 'application/xml'), E = (n, t) => [...n.getElementsByTagNameNS('*', t)];
const szoveg = n => E(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
async function lapok(buf) {
  const F = await kibont(buf), wb = xml(await (F['xl/workbook.xml'] || (() => { throw new Error('Ez nem Excel-fájl.'); }))()), rel = new Map(E(xml(await F['xl/_rels/workbook.xml.rels']()), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const S = F['xl/sharedStrings.xml'] ? E(xml(await F['xl/sharedStrings.xml']()), 'si').map(szoveg) : [], ki = [];
  for (const s of E(wb, 'sheet')) {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'id')?.value, t = rel.get(id) || '', f = F[t.startsWith('/') ? t.slice(1) : 'xl/' + t]; if (!f) continue;
    ki.push(E(xml(await f()), 'row').map(r => { const sor = []; let i = -1; for (const c of E(r, 'c')) { const b = /^[A-Z]+/.exec(c.getAttribute('r') || ''); i = b ? [...b[0]].reduce((q, z) => q * 26 + z.charCodeAt(0) - 64, 0) - 1 : i + 1; if (i > 200) break; const m = c.getAttribute('t'), v = E(c, 'v')[0]?.textContent ?? ''; sor[i] = m === 's' ? S[+v] ?? '' : m === 'inlineStr' ? szoveg(c) : m === 'e' ? '' : m || v === '' ? v : String(+(+v).toPrecision(15)); } return Array.from(sor, q => (q ?? '').trim()); }));
  }
  // csak az azonosítóval jelölt képek számítanak: idegen programban a sorok elmozdulhatnak a képek alól
  const kepek = new Map(); try { for (const n of Object.keys(F).filter(n => /^xl\/drawings\/[^/]+\.xml$/.test(n))) { const r = F[n.replace('drawings/', 'drawings/_rels/') + '.rels']; if (!r) continue; const M = new Map(E(xml(await r()), 'Relationship').map(q => [q.getAttribute('Id'), q.getAttribute('Target').split('/').pop()])); for (const p of E(xml(await F[n]()), 'pic')) { const id = E(p, 'cNvPr')[0]?.getAttribute('descr'), b = E(p, 'blip')[0], m = b && M.get([...b.attributes].find(a => a.localName === 'embed')?.value), x = E(p, 'ext').find(q => q.getAttribute('cx')); if (!/^r[a-z0-9]{4,12}$/.test(id || '') || !/\.jpe?g$/i.test(m || '') || !F['xl/media/' + m]) continue; const y = await F['xl/media/' + m](true); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); if (y.length < 2e5) kepek.set(id, { u: 'data:image/jpeg;base64,' + btoa(s), w: +x?.getAttribute('cx') || 1, h: +x?.getAttribute('cy') || 1 }); } } } catch { /* kép nélkül is jó */ }
  return [ki, kepek];
}
function csv(s) {
  s = s.replace(/^\ufeff/, ''); const e = s.split(/\r?\n/, 1)[0], j = [';', '\t', ','].sort((a, b) => e.split(b).length - e.split(a).length)[0], ki = [[]]; let c = '', q = false;
  for (let i = 0; i < s.length; i++) { const z = s[i]; if (q) { if (z !== '"') c += z; else if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (z === '"' && !c) q = true; else if (z === j) { ki.at(-1).push(c.trim()); c = ''; } else if (z === '\n') { ki.at(-1).push(c.trim()); c = ''; ki.push([]); } else c += z; }
  ki.at(-1).push(c.trim()); return ki;
}
// szám és egység: „10 db”, „2,5 m”, 10; ami nem szám, az a megjegyzésbe kerül
export function szam(s) { const m = /^(-?\d[\d\s.]*(?:,\d+)?)\s*([^\d\s].*)?$/.exec(String(s ?? '').trim()); if (!m) return null; let t = m[1].replace(/\s/g, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = +t; return Number.isFinite(n) ? { n: Math.max(0, n), me: m[2]?.trim() || '' } : null; }
// { lista, kepek }
export async function olvasas(file) {
  if (file.size > 2e7) throw new Error('Túl nagy fájl.'); const buf = await file.arrayBuffer(), u = new Uint8Array(buf); let L, kepek = new Map();
  if (u[0] === 0x50 && u[1] === 0x4b) [L, kepek] = await lapok(buf); else if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('Ez régi .xls fájl. Mentsd .xlsx formátumban.'); else { let s = new TextDecoder().decode(buf); if (s.includes('\ufffd')) s = new TextDecoder('windows-1250').decode(buf); L = [csv(s)]; }
  for (const S of L) for (let f = 0; f < Math.min(S.length, 15); f++) {
    const M = {}; S[f].forEach((c, i) => { const n = sima(c); for (const k in MAS) if (M[k] === undefined && MAS[k].includes(n)) M[k] = i; }); if (M.nev === undefined || Object.keys(M).length < 2) continue;
    return { kepek, van: Object.keys(M), lista: S.slice(f + 1).map(r => { const g = k => M[k] === undefined ? '' : r[M[k]] || '', q = szam(g('db')), nem = g('db') && !q ? g('db') : ''; return { id: g('id'), nev: g('nev'), kat: g('kat'), db: q ? q.n : null, me: g('me') || q?.me || '', hely: g('hely'), allv: g('allv'), polc: g('polc'), megj: [g('megj'), nem].filter(Boolean).join('; ') }; }).filter(t => t.nev) };
  }
  throw new Error('Nem találom a fejlécet. Az első sorban legyen „Termék” és „Mennyiség” oszlop.');
}
