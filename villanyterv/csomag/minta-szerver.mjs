// Működő minta függőségek nélkül: node minta-szerver.mjs → http://localhost:8000/modulok/
// Csak kipróbálásra való: nincs benne bejelentkezés. Az ERP-ben ugyanezt a hat kérést kell kiszolgálni, bejelentkezéshez és céghez kötve.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
const G = import.meta.dirname, A = path.join(G, 'minta-adatok'), API = '/api/villanytervek', PORT = +process.env.PORT || 8000;
const TIP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf' };
await fs.mkdir(A, { recursive: true });
const test = async (q, max) => { const D = []; let n = 0; for await (const d of q) { if ((n += d.length) > max) throw Object.assign(new Error('túl nagy'), { kod: 413 }); D.push(d); } return Buffer.concat(D); };
http.createServer(async (q, v) => {
  const ki = (k, t = '', tip = 'application/json') => v.writeHead(k, { 'Content-Type': tip, 'X-Content-Type-Options': 'nosniff' }).end(t);
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (u === API && q.method === 'GET') { const L = (await fs.readdir(A)).filter(f => f.endsWith('.json')); return ki(200, `[${(await Promise.all(L.map(f => fs.readFile(path.join(A, f), 'utf8')))).join(',')}]`); }
    if (u.startsWith(API + '/')) {
      const m = u.slice(API.length + 1).match(/^([\w-]{1,64})(\/kep)?$/); if (!m) return ki(400); const f = path.join(A, m[1] + (m[2] ? '.kep' : '.json'));
      if (q.method === 'GET') return ki(200, await fs.readFile(f), m[2] ? 'application/octet-stream' : undefined);
      if (q.method === 'PUT') { const t = await test(q, (m[2] ? 40 : 10) * 1048576); if (!m[2] && JSON.parse(t).id !== m[1]) return ki(400); await fs.writeFile(f + '.uj', t); await fs.rename(f + '.uj', f); return ki(204); }
      if (q.method === 'DELETE' && !m[2]) { await fs.rm(f, { force: true }); await fs.rm(path.join(A, m[1] + '.kep'), { force: true }); return ki(204); }
      return ki(405);
    }
    if (!u.startsWith('/modulok/')) return v.writeHead(302, { Location: '/modulok/' }).end();
    const f = path.join(G, u.endsWith('/') ? u + 'index.html' : u); if (!f.startsWith(path.join(G, 'modulok') + path.sep)) return ki(404);
    let t = await fs.readFile(f); if (u === '/modulok/villanytervezo/' || u === '/modulok/villanytervezo/index.html') t = String(t).replace('name="terv-api" content=""', `name="terv-api" content="${API}"`);
    ki(200, t, TIP[path.extname(f)] || 'application/octet-stream');
  } catch (x) { ki(x.kod || (x.code === 'ENOENT' ? 404 : x instanceof SyntaxError ? 400 : 500)); }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/modulok/`));
