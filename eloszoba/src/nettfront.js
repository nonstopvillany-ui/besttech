// Nett Front frontok: színek és marásminták a 2026-os termékkatalógus metszetei szerint (nettfront.hu/letoltesek).
// A színkódok a képernyőre szánt közelítések, nem gyári értékek. fa: fautánzat, fem: fémes hatású fólia.
export const NF_SZIN = {
  'Matt fólia': { 'Pure White': '#f7f7f4', 'Ivory White': '#eeede2', 'Gyöngyház': '#dcdcdb', 'Porcelán': '#cfcec4', 'Palo Santo Beige': '#e6dccb', 'Travertine Beige': '#e2d2b8', 'Dune Beige': '#c6c4b7', 'Matt cappuccino': '#9f998b', 'Antik rózsa': '#c1a5a0', 'Storm Grey': '#868b89', 'Matt fjord': '#8a9fa1', 'Cedar Green': '#7d8b7e', 'Labrador zöld': '#485c58', 'Midnight Blue': '#2d3541', 'Mist Grey': '#3b3d3e', 'Lava Black': '#1f2122' },
  'Fémes fólia': { Pearl: '#d4d4d2', Gold: '#81715e', Bronze: '#675e4f' },
  'Fautánzat': { 'Rusztikus magnólia': '#e3e1da', 'Sonoma tölgy': '#d1c2b3', 'Kashmir bükk': '#d6bfa9', 'Artizán tölgy': '#cba583', 'Wotan tölgy': '#b98d63', 'Natúr hegyi tölgy': '#b08a68', 'Columbiai mogyoró': '#5a3f31' },
  'Festett': { 'Nett 62': '#e9eaea', 'Nett 63': '#dedbd0', 'Nett 72': '#778275', 'Nett 74': '#735f61', 'Nett 75': '#456476' },
};
export const nfSzin = n => { for (const f in NF_SZIN) if (NF_SZIN[f][n]) return { c: NF_SZIN[f][n], fajta: f, fa: f === 'Fautánzat', fem: f === 'Fémes fólia' }; };
// kor: a front szélétől mért [távolság, mélység] pontok körbefutva, tok: tompán illesztett keret szélessége, borda: mélység a 25 mm-es osztásban, a horony közepétől mérve (a gyári 3D modellekről leolvasva); va: gyári vastagság
const el = [[0, 4.2], [5.5, 0]];
export const NF_MINTA = {
  'A33/R3': { n: 'Sima', cs: 'Sima', va: 18 },
  'A104/R3': { n: 'Vékony kettős vonal', cs: 'Mart', va: 18, kor: [[0, 0], [6, 0], [9, 3], [12, 0], [65, 0], [68, 3], [71, 0]] },
  'K111/D': { n: 'Süllyesztett betét', cs: 'Mart', va: 18, kor: [...el, [50, 0], [65, 7], [80, 0]] },
  'K113/D': { n: 'Mély betét', cs: 'Mart', va: 18, kor: [...el, [50, 0], [68, 9], [87, 0]] },
  'FK214/R3': { n: 'Egészen vékony keret, 15 mm', cs: 'Keretes', va: 20, kor: [[0, 0], [15, 0], [19, 4]] },
  'FK211/R3': { n: 'Vékony ferde keret, 19 mm', cs: 'Keretes', va: 22, kor: [[0, 0], [19, 0], [31, 6]] },
  'FK213/R3': { n: 'Keskeny keret, 45 mm', cs: 'Keretes', va: 20, kor: [[0, 0], [45, 0], [49, 4]] },
  'FK212/R3': { n: 'Lépcsős keret, 50 mm', cs: 'Keretes', va: 22, kor: [[0, 0], [50, 0], [54, 3], [63, 3], [67, 6]] },
  'K161/K/R3': { n: 'Keret, 60 mm', cs: 'Keretes', va: 20, kor: [[0, 0], [60, 0], [66, 4]] },
  'K162/K/R3': { n: 'Illesztett keret, 60 mm', cs: 'Keretes', va: 20, tok: 60 },
  'FK207/R3': { n: 'Széles keret, 80 mm', cs: 'Keretes', va: 20, kor: [[0, 0], [80, 0], [82, 4]] },
  'FK208/R3': { n: 'Széles keret szegéllyel, 80 mm', cs: 'Keretes', va: 20, kor: [[0, 0], [7, 0], [8.5, 2.5], [10, 0], [80, 0], [82, 4]] },
  'FK209/R3': { n: 'Széles illesztett keret, 80 mm', cs: 'Keretes', va: 20, tok: 80 },
  B100: { n: 'Delta, íves hullám', cs: 'Bordázott', va: 18, max: 2, borda: t => Math.max(0, Math.sqrt(39.44 ** 2 - t * t) - 37.44) },
  B101: { n: 'Berek, szögletes borda', cs: 'Bordázott', va: 18, max: 2, borda: t => 2 * Math.min(1, Math.max(0, (7.65 - t) / 1.15)) },
  B102: { n: 'Kendig, finom gerinc', cs: 'Bordázott', va: 18, max: 2.29, borda: t => t < 10.7 ? Math.sqrt(1e4 - t * t) - 97.712 : Math.min(1.68, 1.5 - Math.sqrt(Math.max(0, 2.25 - (12.5 - t) ** 2))) },
  B103: { n: 'Bérc, sűrű borda', cs: 'Bordázott', va: 18, max: 2, borda: t => Math.max(0, Math.sqrt(Math.max(0, 16 - Math.min(t, 12.5 - t) ** 2)) - 2) },
  B104: { n: 'Márga, széles borda', cs: 'Bordázott', va: 18, max: 2.5, borda: t => 2.5 * Math.min(1, Math.max(0, (3.67 - t) / .67)) },
  B105: { n: 'Karszt, íves horony', cs: 'Bordázott', va: 18, max: 2.5, borda: t => t < 5.6 ? Math.max(0, Math.sqrt(56.25 - t * t) - 5) : 0 },
};
// Gyártható-e a kész méret (szélesség × magasság), és folyamatos-e rajta a bordázat
export const nfGond = (minta, L) => {
  const m = NF_MINTA[minta], ki = [];
  if (L.some(f => f.w < 247 || f.w > 900 || f.h < 247 || f.h > 2500 || f.h > 1200 && f.w > 750)) ki.push('Van olyan front, amelyik kívül esik a gyári mérethatárokon.');
  if (m.va > A18) ki.push(`Ez a front ${m.va} mm vastag, a terv 18 mm-rel számol. ${m.va - A18} mm-rel előrébb állna, vagy a korpusz legyen ennyivel sekélyebb.`);
  if (m.borda) { const S = [...new Set(L.map(f => f.w).filter(w => (w + 3) % 25))]; if (S.length) ki.push(`A bordázat 25 mm-enként ismétlődik. Hogy a frontok között folyamatos legyen, ${S.map(w => `${w} helyett ${Math.round((w + 3) / 25) * 25 - 3} mm`).join(', ')} széles front kell.`); }
  return ki;
};
const A18 = 18;
