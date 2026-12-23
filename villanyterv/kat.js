// Szerelvénykatalógus. Új gyári tétel: egy új sor itt. A felhasználó saját tételei a Beállításokban vannak (T.sajat), ugyanilyen alakban.
// n: név, r: rövid jel, cs: csoport, a: rajzjel, m: melyik alapmagasságot kapja (B kulcsa), k: keretbe tehető
export const GYARI = {
  k101:   { n: 'Egypólusú kapcsoló', r: '101', cs: 'Kapcsolók', a: 'k1', m: 'kapcs', k: 1, b: 1 },
  k105:   { n: 'Csillárkapcsoló', r: '105', cs: 'Kapcsolók', a: 'k5', m: 'kapcs', k: 1, b: 2 },
  k3:     { n: 'Hármas kapcsoló', r: '3×', cs: 'Kapcsolók', a: 'k3', m: 'kapcs', k: 1, b: 3 },
  k106:   { n: 'Váltókapcsoló', r: '106', cs: 'Kapcsolók', a: 'k6', m: 'kapcs', k: 1, b: 1 },
  k1066:  { n: 'Kettős váltókapcsoló', r: '106+6', cs: 'Kapcsolók', a: 'k66', m: 'kapcs', k: 1, b: 2 },
  k107:   { n: 'Keresztkapcsoló', r: '107', cs: 'Kapcsolók', a: 'k7', m: 'kapcs', k: 1, b: 1 },
  k1077:  { n: 'Dupla keresztkapcsoló', r: '107+7', cs: 'Kapcsolók', a: 'k7', m: 'kapcs', k: 1, b: 2 },
  dimmer: { n: 'Fényerőszabályzó', r: 'FSZ', cs: 'Kapcsolók', a: 'dim', m: 'kapcs', k: 1, b: 0 },
  dug:    { n: 'Dugalj', r: 'D', cs: 'Dugaljak', a: 'dug', m: 'dugalj', k: 1 },
  dugcsap:{ n: 'Csapfedeles dugalj', r: 'DCS', cs: 'Dugaljak', a: 'dugcs', m: 'dugalj', k: 1 },
  net:    { n: 'Internet (UTP)', r: 'NET', cs: 'Dugaljak', a: 'net', m: 'dugalj', k: 1 },
  tv:     { n: 'TV-csatlakozó', r: 'TV', cs: 'Dugaljak', a: 'net', m: 'dugalj', k: 1 },
  vakfed: { n: 'Vakfedél', r: 'VF', cs: 'Dugaljak', a: 'vak', m: 'dugalj', k: 1 },
  kabkiv: { n: 'Kábelkivezető', r: 'KKV', cs: 'Dugaljak', a: 'kabkiv', m: 'dugalj', k: 1 },
  eresz:  { n: 'Ereszlámpa', r: '', cs: 'Lámpák', a: 'spot', plafon: 1 },
  venti:  { n: 'Fali ventilátor', r: 'V', cs: 'Egyéb', a: 'venti', m: 'venti' },
  ventim: { n: 'Mennyezeti ventilátor', r: 'V', cs: 'Egyéb', a: 'ventim', plafon: 1 },
  termo:  { n: 'Termosztát', r: 'T', cs: 'Egyéb', a: 'termo', m: 'termo' },
  dob65:  { n: 'Kötődoboz 65, kerek', r: '65', cs: 'Kötődobozok', a: 'dobk', m: 'doboz', d: 65 },
  dob80:  { n: 'Kötődoboz 80, kerek', r: '80', cs: 'Kötődobozok', a: 'dobk', m: 'doboz', d: 80 },
  dob100: { n: 'Kötődoboz 100, szögletes', r: '100', cs: 'Kötődobozok', a: 'dob', m: 'doboz', d: 100 },
  suto:   { n: 'Sütő kiállás, 100×100 doboz', r: 'Sütő kiállás', cs: 'Kötődobozok', a: 'dob', m: 'suto', d: 100, f: ['Sütő', 'kiállás'] },
  lampa:  { n: 'Mennyezeti lámpa', r: '', cs: 'Lámpák', a: 'lampa', plafon: 1 },
  spot:   { n: 'Spotlámpa', r: '', cs: 'Lámpák', a: 'spot', plafon: 1 },
  falil:  { n: 'Fali lámpa', r: 'FL', cs: 'Lámpák', a: 'falil', m: 'falil' },
  eloszto:{ n: 'Elosztótábla', r: 'ET', cs: 'Egyéb', a: 'eloszto', m: 'eloszto' },
  mozgas: { n: 'Mozgásérzékelő', r: 'ME', cs: 'Egyéb', a: 'mozg', m: 'mozgas' },
  kiallas:{ n: 'Kábelkiállás', r: 'K', cs: 'Egyéb', a: 'kiall', m: 'dugalj' },
};
export const ALAP = { kapcs: 135, dugalj: 35, termo: 150, doboz: 260, falil: 200, eloszto: 150, mozgas: 230, suto: 45, venti: 230, szel: 15, igaz: 25, belmag: 270 };
export const ALAPNEV = { kapcs: 'Kapcsoló', dugalj: 'Dugalj', termo: 'Termosztát', doboz: 'Kötődoboz', falil: 'Fali lámpa', eloszto: 'Elosztótábla', mozgas: 'Mozgásérzékelő', suto: 'Sütő kiállás', venti: 'Fali ventilátor' };
export const OSZTAS = 71;                                 // két keretbe tett szerelvény közepe közti távolság, mm

// alaprajzi jelek: 0,0 a falsík, −y a szoba felé
const billeno = (...v) => v.map(([x, y, i]) => `<path class="n" d="M0-45L${x} ${y}l${i * 42} 24"/>`).join('') + '<circle cy="-45" r="42"/>', d1 = [80, -185, 1], d2 = [-80, -185, -1], d3 = [80, 95, 1], d4 = [-80, 95, -1];
const lapat = (y, r) => [0, 120, 240].map(a => `<path class="n" d="M0 ${y}q${r * .55} ${-r * .15} ${r * .3} ${-r * .8}" transform="rotate(${a} 0 ${y})"/>`).join('');
export const RAJZ = {
  k1: billeno(d1), k5: billeno(d1, d2), k3: billeno(d1, d2, [0, -205, 1]), k6: billeno(d1, d4), k66: billeno(d1, d4, [125, -140, 1], [-125, 50, -1]), k7: billeno(d1, d2, d3, d4),
  dim: billeno(d1) + '<path class="t" d="M-130-120l60 0l0-70z"/>',
  dug: '<path d="M-85 0A85 85 0 0 1 85 0Z"/><path class="n" d="M0-85V-160M-55-160H55"/>', dugcs: '<path class="t" d="M-85 0A85 85 0 0 1 85 0Z"/><path class="n" d="M0-85V-160M-55-160H55"/>',
  vak: '<path d="M-70 0H70V-140H-70Z"/>', kabkiv: '<path d="M-70 0H70V-140H-70Z"/><circle class="t" cy="-70" r="26"/>',
  net: '<path d="M-85 0H85L0-140Z"/>', termo: '<circle cy="-85" r="80"/><text y="-45" font-size="115">T</text>', dobk: '<circle cy="-65" r="65"/><path class="n" d="M-46-19L46-111"/>', dob: '<path d="M-70 0H70V-120H-70Z"/><path class="n" d="M-70 0L70-120"/>',
  lampa: '<circle r="110"/><path class="n" d="M-78-78L78 78M-78 78L78-78"/>', spot: '<circle r="60"/><circle class="t" r="14"/>',
  ventim: '<circle r="105"/>' + lapat(0, 100), venti: '<path class="n" d="M-110 0H110"/><circle cy="-90" r="78"/>' + lapat(-90, 74),
  falil: '<path class="n" d="M-110 0H110"/><circle cy="-85" r="70"/><path class="n" d="M-50-135L50-35M-50-35L50-135"/>', eloszto: '<path d="M-180 0H180V-110H-180Z"/><path class="t" d="M-180 0H180L-180-110Z"/>',
  mozg: '<path d="M-80 0H80V-80H-80Z"/><path class="n" d="M-48-120A65 65 0 0 1 48-120M-80-155A110 110 0 0 1 80-155"/>', kiall: '<circle cy="-60" r="58"/><circle class="t" cy="-60" r="20"/>', sajat: '<path d="M-75 0H75V-130H-75Z"/>',
};
