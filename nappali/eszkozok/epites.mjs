// Egyetlen, hálózat nélkül is futó index.html készítése
import fs from 'node:fs'; import path from 'node:path'; import { build } from 'esbuild';
const g = path.join(import.meta.dirname, '..'), be = f => fs.readFileSync(path.join(g, 'src', f), 'utf8');
const r = await build({ alias: { three: path.join(g, 'node_modules/three') }, entryPoints: [path.join(g, 'src/app.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const ki = be('sablon.html').replace('/*CSS*/', () => be('../../eloszoba/src/style.css') + be('style.css')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(g, 'index.html'), ki); console.log('index.html', (ki.length / 1048576).toFixed(2), 'MB');
