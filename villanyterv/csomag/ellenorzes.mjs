// Megnézi, hogy az ERP-be tett villanytervező ugyanaz-e, mint a csomagban lévő.
// Mappa:    node ellenorzes.mjs /az/erp/villanytervezo
// Élő cím:  SUTI="munkamenet=..." node ellenorzes.mjs https://teszt.pelda.hu/villanytervezo/      (a SUTI csak akkor kell, ha bejelentkezéshez kötött)
import fs from 'node:fs/promises'; import path from 'node:path'; import { createHash } from 'node:crypto';
const G = path.join(import.meta.dirname, 'modulok/villanytervezo'), hova = process.argv[2], SAJAT = 'erp-beallitas.js';
if (!hova) { console.log('Használat: node ellenorzes.mjs <mappa vagy cím>'); process.exit(2); }
const web = /^https?:/.test(hova), cim = hova.replace(/\/?$/, '/'), ujj = b => createHash('sha256').update(b).digest('hex');
const olvas = async f => { if (!web) return fs.readFile(path.join(hova, f)); const r = await fetch(new URL(f, cim), { redirect: 'manual', headers: process.env.SUTI ? { Cookie: process.env.SUTI } : {} }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
const L = (await fs.readdir(G, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => path.relative(G, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/')).filter(f => !(web && /^(src\/|package\.json)/.test(f)));
let rossz = 0; for (const f of L) { try { const b = await olvas(f); if (f !== SAJAT && ujj(b) !== ujj(await fs.readFile(path.join(G, f)))) { rossz++; console.log('ELTÉR   ', f); } } catch (x) { rossz++; console.log('HIÁNYZIK', f, x.code || x.message); } }
console.log(rossz ? `NEM EGYEZIK: ${rossz} fájl eltér vagy hiányzik a ${L.length}-ből.` : `EGYEZIK: mind a ${L.length} fájl rendben (a ${SAJAT} tartalma szabadon eltérhet).`); process.exit(rossz ? 1 : 0);
