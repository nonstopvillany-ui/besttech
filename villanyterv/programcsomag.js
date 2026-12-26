// A főoldal „Programkód letöltése” gombja: a kint lévő fájlokból a böngészőben készül a zip, ezért mindig a pillanatnyi változat van benne.
// A fájlok listája a csomag/lista.json; ha az app.js új modult tölt be, ami nincs a listán, hibát ad, nem hiányos csomagot.
const H = f => fetch(new URL(f, import.meta.url), { cache: 'no-cache' }).then(async r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }), be = new TextEncoder(), ki = new TextDecoder();
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const TOM = 'CompressionStream' in window, tomor = async b => !TOM ? b : new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
const zip = async F => {
  const R = [], K = []; let hol = 0; const d = new Date(), ido = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, nap = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  const fej = (A) => { const v = new DataView(new ArrayBuffer(A.reduce((s, [n]) => s + n, 0))); let p = 0; for (const [n, x] of A) { n === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += n; } return new Uint8Array(v.buffer); };
  for (const [nev, b] of F) { const n = be.encode(nev), t = await tomor(b), kozos = [[2, 20], [2, 0x800], [2, TOM ? 8 : 0], [2, ido], [2, nap], [4, crc(b)], [4, t.length], [4, b.length], [2, n.length], [2, 0]]; const a = fej([[4, 0x04034b50], ...kozos]); K.push(fej([[4, 0x02014b50], [2, 20], ...kozos, [2, 0], [2, 0], [2, 0], [4, 0], [4, hol]]), n); R.push(a, n, t); hol += a.length + n.length + t.length; }
  const m = K.reduce((s, x) => s + x.length, 0); return new Blob([...R, ...K, fej([[4, 0x06054b50], [2, 0], [2, 0], [2, F.length], [2, F.length], [4, m], [4, hol], [2, 0]])], { type: 'application/zip' });
};
// az ERP-be kerülő index.html: belépés-ellenőrzés és letöltő nélkül, az összekötővel
const erpIndex = t => { const cs = (mit, mire) => { if (!mit.test(t)) throw new Error(`index.html: ${mit}`); t = t.replace(mit, mire); }; cs(/<script>if \(!.*?<\/script>\n/, ''); t = t.replaceAll('../kepek/villanyterv-ikon.png', 'ikon.png'); cs(/<link rel="icon"/, '<meta name="terv-api" content="">\n<meta name="terv-fooldal" content="">\n<link rel="icon"'); cs(/<script type="module" src="app\.js">/, '<script src="erp-beallitas.js"></script>\n<script src="erp-tarolo.js"></script>\n<script type="module" src="app.js">'); return t; };
const szam = t => t.match(/Verzió: ([\d.]+)/)[1];
export const verzio = async () => szam(ki.decode(await H('index.html')));
export const csomag = async () => {
  const L = JSON.parse(ki.decode(await H('csomag/lista.json'))), index = ki.decode(await H('index.html')), v = szam(index), gy = `villanytervezo-${v}/`, mod = gy + 'modulok/villanytervezo/', T = f => ({ 'csomag/utasitas.txt': 'CLAUDE-CODE-UTASITAS.md', 'csomag/valtozasok.txt': 'VALTOZASOK.md' })[f] || f.replace('csomag/', '');
  const F = await Promise.all([...L.program.map(async f => [mod + f, await H(f)]), ...L.modulba.map(async f => [mod + f, await H('csomag/' + f)]), ...L.melle.map(async f => { const b = await H('csomag/' + f); return [gy + T('csomag/' + f), f === 'utasitas.txt' ? be.encode(ki.decode(b).replaceAll('{VERZIO}', v)) : b]; })]);
  for (const [n, b] of F) if (n.startsWith(mod) && /^[a-z]+\.js$/.test(n.slice(mod.length))) for (const [, a, c] of ki.decode(b).matchAll(/from '\.\/([^']+)'|import\('\.\/([^']+)'\)/g)) if (!L.program.includes(a || c)) throw new Error(`Hiányzik a listából: ${a || c}`);
  F.push([mod + 'index.html', be.encode(erpIndex(index))]); return { v, nev: `villanytervezo-${v}.zip`, blob: await zip(F.sort((a, b) => a[0] < b[0] ? -1 : 1)), db: F.length };
};
// az üzenet, amit a csomag mellé kell adni
export const uzenet = nev => `Csomagold ki a ${nev} fájlt, olvasd el benne a CLAUDE-CODE-UTASITAS.md fájlt, és pontosan aszerint tedd be a villanytervezőt az app.besttech.hu-ba. A program kész, nem kell újra megírni: a mappát változtatás nélkül cseréld ki, a kinézetét ne tervezd át. Ha most egy átírt változat van bent, azt ne javítsd tovább, hanem erre cseréljük. A mentett terveimet és a régi képernyőt ne töröld, amíg jóvá nem hagyom. Akkor kész, ha az ellenorzes.mjs azt írja ki, hogy EGYEZIK. Előbb a tesztrendszerre tedd fel, az élesre csak akkor, ha szólok.`;
