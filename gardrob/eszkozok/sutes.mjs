// Használat: node sutes.mjs <munkamappa> [minta/képpont]  -> src/feny.json (WebP-k beágyazva)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import * as M from '../src/model.js';
const [, , dir, spp = '256'] = process.argv, itt = import.meta.dirname;
const T = M.testek(), F = M.feluletek(T), h = Math.ceil(M.atlasz(T, F) / 4) * 4;
const alb = { padlo: [.42, 0], mennyezet: [.8, 1], fal: [.68, 0], lap: [.84, 0], lab: [.45, 0] };
const S = M.SZEKRENYEK.flatMap(M.spotok);
const s = [[M.ATLASZ, h, T.length, F.length, S.length], ...T.map(t => [...t.a, ...t.b, ...alb[t.tipus]]),
  ...F.map(f => [f.ax, f.s, f.sik, f.p0, f.p1, f.q0, f.q1, f.nu, f.nv, f.x, f.y, +f.fordit + 2 * f.kulso]), ...S];
const be = path.join(dir, 'be.txt'), ki = path.join(dir, 'ki.bin'), exe = path.join(dir, 'sutes');
fs.writeFileSync(be, s.map(r => r.join(' ')).join('\n'));
fs.writeFileSync(path.join(dir, 'k.json'), JSON.stringify(F.map(f => [f.x, f.y, f.tw, f.th, f.kulso])));
execFileSync('g++', ['-O3', '-march=native', '-ffast-math', '-pthread', '-o', exe, path.join(itt, 'sutes.cpp')], { stdio: 'inherit' });
console.time('sütés'); execFileSync(exe, [be, ki, spp], { stdio: 'inherit' }); console.timeEnd('sütés');
execFileSync('python3', [path.join(itt, 'kodolas.py'), dir, String(M.ATLASZ), String(h), path.join(itt, '../src/feny.json')], { stdio: 'inherit' });
