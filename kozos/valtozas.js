// Lapszabászati PDF frissítése: a gomb megjegyzi, mikor és milyen laplistával nyomták meg utoljára, és a következő PDF elejére kiírja, mi változott azóta.
import { pdf } from './pdf.js';
import { rajzolo, W, H, B } from './szereles.js';
const ker = v => Math.round(v * 10) / 10, sz = v => String(ker(v)).replace('.', ','), MEZ = ['jel', 'nev', 'anyag', 'v', 'h', 's', 'db', 'elH', 'elS', 'hol'];
export const ido = t => new Date(t).toLocaleString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
const kicsi = L => L.map(l => Object.fromEntries(MEZ.map(k => [k, ['v', 'h', 's'].includes(k) ? ker(l[k]) : l[k] ?? ''])));
const mer = l => `${sz(l.h)} × ${sz(l.s)} × ${sz(l.v)}`, elz = l => [l.elH && `${l.elH} hosszú`, l.elS && `${l.elS} rövid`].filter(Boolean).join(', ') || 'nincs';
const REND = ['új', 'módosult', 'kimarad', 'új jel'];
/* Két lista különbsége: [{ fajta: 'új' | 'módosult' | 'kimarad' | 'új jel' (csak átszámozódott), l, regi, mi }]. Előbb ami mindenben egyezik (a jelétől eltekintve), utána azonos nevű és helyű lap módosulása, a maradék új vagy kimarad. */
export function kulonbseg(R, U) {
  const r = kicsi(R), u = kicsi(U), ki = [], parja = (f, g) => { for (const l of [...u]) { const i = r.findIndex(q => f(q) === f(l)); if (i >= 0) { g(r[i], l); r.splice(i, 1); u.splice(u.indexOf(l), 1); } } }, k = (...m) => l => m.map(q => l[q]).join('|');
  const eltér = (a, b) => [a.jel !== b.jel && a.jel && b.jel && `a jele ${a.jel} volt`, mer(a) !== mer(b) && `a mérete ${mer(a)} volt`, a.db !== b.db && `${a.db} db volt`, elz(a) !== elz(b) && `az élzárása ${elz(a)} volt`, a.anyag !== b.anyag && `az anyaga ${a.anyag} volt`, a.hol !== b.hol && `a helye ${a.hol} volt`].filter(Boolean).join('; '), mod = (a, b) => { const mi = eltér(a, b); if (mi) ki.push({ fajta: /^a jele \S+ volt$/.test(mi) ? 'új jel' : 'módosult', l: b, regi: a, mi }); };
  parja(k(...MEZ), () => {}); parja(k(...MEZ.slice(1)), mod); parja(k('jel', 'nev', 'hol'), mod); parja(k('nev', 'hol', 'h', 's'), mod); parja(k('nev', 'hol'), mod); parja(k('nev', 'anyag', 'h', 's'), mod);
  return [...ki, ...u.map(l => ({ fajta: 'új', l, mi: 'ez a lap még nem volt a listán' })), ...r.map(l => ({ fajta: 'kimarad', l, mi: 'ez a lap már nem kell' }))].sort((a, b) => REND.indexOf(a.fajta) - REND.indexOf(b.fajta) || String(a.l.jel).localeCompare(String(b.l.jel), 'hu', { numeric: true }));
}
const mondat = D => REND.map(f => [f, D.filter(d => d.fajta === f).length]).filter(q => q[1]).map(([f, n]) => f === 'új jel' ? `${n} sornak csak a jele változott` : `${n} sor ${f}`).join(', ');
async function szabasPdf({ cim, L, el, D, most, regi, n }) {
  const o = rajzolo(`${cim} · ${ido(most)}`), al = `${n}. frissítés, ${ido(most)}. Élzáró: ${sz(el)} mm`;
  if (regi) { const S = [['Változás', 170], ['Jel', 120], ['Lap', 470], ['Szabásméret, mm', 380, 1], ['db', 90, 1], ['Hely', 330], ['Mi változott', 740]], uj = () => o.lap('Mi változott, folytatás', al), SZ = { új: '#17803d', módosult: '#1f49d6', kimarad: '#c22020', 'új jel': '#6b655c' }; o.lap('Mi változott', `${al}. Az összehasonlítás alapja: ${regi.nev || `az előző frissítés, ${ido(regi.ido)}`}`);
    if (D.length) { o.bek(`${mondat(D)}. Ha a régi listával már rendeltél, ezeket kell átvezetni.`, B, W - 2 * B, 34, { v: 600, koz: 40 }); o.tabla(B, S, D.map(d => Object.assign([d.fajta, d.l.jel, `${d.l.nev}, ${d.l.anyag}`, mer(d.l), d.l.db, d.l.hol, d.mi], { c: SZ[d.fajta] })), uj); } else o.bek('Egyetlen lap sem változott, a korábbi lista érvényes.', B, W - 2 * B, 38, { v: 600 }); }
  const O = [['Jel', 120], ['Lap', 460], ['Anyag', 480], ['Vast.', 110, 1], ['Szabásméret, mm', 300, 1], ['Kész méret, mm', 300, 1], ['db', 80, 1], ['Élzárás', 210], ['Hely', 240]], uj = () => o.lap('Szabásjegyzék, folytatás', al); o.lap('Szabásjegyzék', `${al}. A szabásméret élzáró nélkül, a kész méret élzáróval együtt értendő.`);
  o.tabla(B, O, L.map(l => [l.jel || '', l.nev + (l.megj ? ` (${l.megj})` : ''), l.anyag, sz(l.v), `${sz(l.h)} × ${sz(l.s)}`, `${sz(l.h + l.elS * el)} × ${sz(l.s + l.elH * el)}`, l.db, elz(l), l.hol || '']), uj, 26);
  const m = new Map(); for (const l of L) { const k = `${l.anyag}, ${sz(l.v)} mm`, q = m.get(k) || [0, 0, 0]; q[0] += l.db; q[1] += l.h * l.s * l.db / 1e6; q[2] += (l.elH * l.h + l.elS * l.s) * l.db / 1000; m.set(k, q); } if (o.y > H - 200 - m.size * 60) uj(); o.tabla(B, [['Anyag összesen', 900], ['db', 200, 1], ['Nettó m²', 300, 1], ['Élzáró, m', 300, 1]], [...m].map(([k, q]) => [k, q[0], sz(Math.round(q[1] * 10) / 10), Math.ceil(q[2])]), uj);
  o.L.forEach((_, i) => { o.ra(i); o.tx(`${i + 1} / ${o.L.length}`, W - B, H - 38, 26, { h: 'right', c: '#6b655c' }); }); return pdf(o.L);
}
/* A gomb és az állapotsor. hely: üres elem; kulcs: hová mentsen; lista(): a mostani sorok; el(): élzáró; alap(): beépített viszonyítási lista az első alkalomra, { nev, L } vagy semmi; kesz(blob, név): a letöltés felajánlása */
export function valtozas({ hely, kulcs, cim, lista, el, alap, kesz }) {
  const h = typeof hely === 'string' ? document.querySelector(hely) : hely; let fut = false, mem = null;
  const olvas = () => { if (mem) return mem; try { const m = JSON.parse(localStorage.getItem(kulcs)); return Array.isArray(m?.L) && m.ido ? m : null; } catch { return null; } };
  h.innerHTML = '<button style="display:block;width:100%;margin:10px 0 6px;padding:9px 12px;border:0;border-radius:8px;background:#26231f;color:#fff;font-weight:600;text-align:center;cursor:pointer"><span style="display:block">Lapszabászati PDF frissítése</span><small style="display:block;font-weight:400;margin-top:3px"></small></button><p class="kis" role="status"></p><details hidden><summary>Mi változott</summary><ul class="kis"></ul></details>'; const [g, p, d] = h.children;
  const rajz = () => { const m = olvas(), r = m || alap?.(), D = r ? kulonbseg(r.L, lista()) : []; g.querySelector('small').textContent = m ? `Utoljára frissítve: ${ido(m.ido)}` : 'Még nem volt frissítve ezen az eszközön';
    p.textContent = !r ? 'Az első frissítés lesz az alap, a következő PDF már kiírja, mi változott hozzá képest.' : D.length ? `${m ? 'Az utolsó frissítés óta' : `Ehhez képest: ${r.nev}`}: ${mondat(D)}. A PDF elején fel van sorolva.` : 'Az utolsó frissítés óta egyetlen lap sem változott.'; d.hidden = !D.length; const F = document.createDocumentFragment(); for (const q of D) { const li = document.createElement('li'); li.textContent = `${q.l.jel ? q.l.jel + ' ' : ''}${q.l.nev}, ${mer(q.l)} mm, ${q.l.db} db: ${q.mi}`; F.append(li); } d.querySelector('ul').replaceChildren(F); };
  g.onclick = async () => {
    if (fut) return; fut = true; g.disabled = true; const most = Date.now(), m = olvas(), regi = m || alap?.() || null, L = lista(), n = (m?.n || 0) + 1; p.textContent = 'A PDF készül…'; await new Promise(r => setTimeout(r, 30));
    try { const b = await szabasPdf({ cim, L, el: el(), D: regi ? kulonbseg(regi.L, L) : [], most, regi, n }); mem = { ido: most, n, L: kicsi(L) }; try { localStorage.setItem(kulcs, JSON.stringify(mem)); mem = null; } catch { /* privát ablakban csak a bezárásig marad */ } rajz(); kesz(b, `${cim}, lapszabászat, ${n}. frissítés.pdf`); } catch (x) { console.error(x); rajz(); p.textContent = 'A PDF nem készült el. Próbáld újra.'; }
    fut = false; g.disabled = false; };
  rajz(); return rajz;
}
