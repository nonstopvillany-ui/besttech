// Otthoni raktár: egyszerű készletlista ebben a böngészőben, Excel ki- és beolvasással.
import { OSZLOP, UTMUTATO, iras, olvasas, sima, szam } from './xlsx.js';
import { helye, keres } from './kereso.js';
import { ertelmez } from './beszed.js';
const $ = s => document.querySelector(s), TAR = 'raktar-keszlet', html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), szep = n => n.toLocaleString('hu-HU', { maximumFractionDigits: 3 });
const MEZOK = OSZLOP.map(o => o[0]).filter(k => k !== 'kep'), ujId = () => 'r' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
const rend = t => { const q = {}; for (const k of MEZOK) q[k] = k === 'db' ? Number.isFinite(t?.db) ? Math.max(0, t.db) : null : String(t?.[k] ?? '').trim(); if (!/^r[a-z0-9]{4,12}$/.test(q.id)) q.id = ujId(); return q; };
const ALAP = ['Elektronika', 'Töltők', 'Világítás', 'Csavarozás'], tisztaKat = L => { const M = new Map(); for (const k of L) { const n = String(k).trim(); if (sima(n) && !M.has(sima(n))) M.set(sima(n), n); } return [...M.values()].sort((a, b) => a.localeCompare(b, 'hu')); };
let lista = [], kategoriak = ALAP, szuro = '', elozo = null, szerk = null, jott = null, ora = 0, kepek = new Map(), ujKep;
const olvas = () => { try { const d = JSON.parse(localStorage.getItem(TAR)); lista = (Array.isArray(d?.lista) ? d.lista : []).map(rend).filter(t => t.nev); kategoriak = tisztaKat(Array.isArray(d?.kategoriak) ? d.kategoriak : ALAP); } catch { lista = []; } }; olvas();
const ment = () => { try { localStorage.setItem(TAR, JSON.stringify({ v: 1, lista, kategoriak })); return true; } catch { szol('Nem sikerült menteni. Exportáld a listát Excelbe, hogy ne vesszen el.'); return false; } };
function szol(s, vissza) { clearTimeout(ora); $('#uzenet').innerHTML = `<span>${html(s)}</span>${vissza ? '<button id="vissza">Visszavonás</button>' : ''}`; $('#uzenet').hidden = false; ora = setTimeout(() => { $('#uzenet').hidden = true; }, vissza ? 12000 : 6000); }

/* ---------- képek: külön tárban, hogy a lista kicsi maradjon ---------- */
const tar = new Promise((jo, nem) => { const r = indexedDB.open('raktar', 1); r.onupgradeneeded = () => r.result.createObjectStore('kepek'); r.onsuccess = () => jo(r.result); r.onerror = () => nem(r.error); }); tar.catch(() => {});
const kepTar = async (mod, fn) => { const db = await tar; return new Promise((jo, nem) => { const x = db.transaction('kepek', mod), r = fn(x.objectStore('kepek')); x.oncomplete = () => jo(r?.result); x.onerror = x.onabort = () => nem(x.error); }); };
const kepIr = (id, k) => { k ? kepek.set(id, k) : kepek.delete(id); return kepTar('readwrite', s => k ? s.put(k, id) : s.delete(id)).catch(() => szol('A képet nem sikerült eltárolni.')); };
async function kepOlvas(takarit) { try { const K = await kepTar('readonly', s => s.getAllKeys()), V = await kepTar('readonly', s => s.getAll()); kepek = new Map(K.map((k, i) => [k, V[i]])); if (takarit) { olvas(); const van = new Set(lista.map(t => t.id)); if (lista.length) for (const k of K) if (!van.has(k)) kepIr(k, null); } rajzol(); } catch { /* kép nélkül is működik */ } }
async function kicsinyit(file) { const u = URL.createObjectURL(file); try { const i = new Image(); i.src = u; await i.decode(); const q = Math.min(1, 320 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * q)); c.height = Math.max(1, Math.round(i.naturalHeight * q)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return { u: c.toDataURL('image/jpeg', .74), w: c.width, h: c.height }; } finally { URL.revokeObjectURL(u); } }

function valtoz(uj, s) { elozo = { lista, kategoriak, kepek: new Map(kepek) }; lista = uj; kategoriak = tisztaKat([...kategoriak, ...uj.map(t => t.kat)]); const jo = ment(); rajzol(); if (s && jo) szol(s, true); }
const MINTA = [{ nev: 'Süllyesztett LED panel', kat: 'Világítás', db: 10, me: 'db', hely: 'Padlás', allv: 'Bal oldali polc', polc: '5', megj: 'mennyezeti lámpa, spot' }, { nev: 'Facsavar 4×40', kat: 'Csavarozás', db: 200, me: 'db', hely: 'Garázs', allv: 'Fém állvány', polc: '2', megj: '' }, { nev: 'Telefontöltő', kat: 'Töltők', db: 3, me: 'db', hely: 'Nappali', allv: 'Szekrény', polc: '2. fiók', megj: 'USB-C' }];
const GEP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

function rajzol() {
  const volt = new Set(lista.map(t => t.kat).filter(Boolean)); if (szuro && !volt.has(szuro)) szuro = ''; const mit = $('#kereso').value.trim(), { L, reszben } = keres(lista.filter(t => !szuro || t.kat === szuro).sort((a, b) => a.nev.localeCompare(b.nev, 'hu')), mit), n = 300;
  $('#ures').hidden = !!lista.length; $('#kint').hidden = !lista.length; $('#torol').hidden = !mit;
  $('#allapot').textContent = !lista.length ? '' : !mit ? `${L.length} tétel` : !L.length ? `Nincs ilyen ${szuro ? `itt: ${szuro}` : 'a listában'}: „${mit}”` : reszben ? `Pontos találat nincs, ezek hasonlítanak (${L.length})` : `${L.length} találat`;
  $('#szuro').hidden = !volt.size; $('#szuro').innerHTML = ['', ...kategoriak.filter(k => volt.has(k))].map(k => `<button data-k="${html(k)}" aria-pressed="${k === szuro}">${html(k || 'Mind')}</button>`).join('');
  $('#kategoriak').innerHTML = kategoriak.map(k => `<li><span>${html(k)}</span><button data-k="${html(k)}" aria-label="Kategória törlése: ${html(k)}">Törlés</button></li>`).join('');
  $('#lista').innerHTML = L.slice(0, n).map(t => { const i = lista.indexOf(t), h = helye(t); return `<li><button class="tetel" data-i="${i}" aria-label="${html(t.nev)}, módosítás"><span class="foto">${kepek.has(t.id) ? `<img src="${html(kepek.get(t.id).u)}" alt="">` : GEP}</span><span class="adat"><b>${html(t.nev)}</b><span class="hol">${h.length ? h.map(html).join(' <i>›</i> ') : '<em>nincs megadva, hol van</em>'}</span>${t.megj ? `<small>${html(t.megj)}</small>` : ''}</span></button><div class="db"><button data-l="-1" data-i="${i}" aria-label="Egy kevesebb: ${html(t.nev)}"${t.db ? '' : ' disabled'}>−</button><span>${t.db === null ? '?' : szep(t.db)}<small>${html(t.me)}</small></span><button data-l="1" data-i="${i}" aria-label="Egy több: ${html(t.nev)}">+</button></div></li>`; }).join('') + (L.length > n ? `<li class="tobb">Még ${L.length - n} tétel. Szűkítsd a kereséssel.</li>` : '');
  for (const k of ['hely', 'allv', 'me']) $('#v-' + k).innerHTML = [...new Set(lista.map(t => t[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu')).map(v => `<option value="${html(v)}">`).join('');
}
$('#kereso').oninput = rajzol; $('#torol').onclick = () => { $('#kereso').value = ''; rajzol(); $('#kereso').focus(); }; $('#kform').onsubmit = e => { e.preventDefault(); $('#kereso').blur(); };
$('#lista').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, l = +b.dataset.l; if (!l) return nyit(i); lista[i].db = Math.max(0, Math.round(((lista[i].db ?? 0) + l) * 1000) / 1000); ment(); rajzol(); $(`#lista [data-i="${i}"][data-l="${l}"]:not(:disabled)`)?.focus(); };
$('#uzenet').onclick = e => { if (e.target.id !== 'vissza' || !elozo) return; const E = elozo; elozo = null; lista = E.lista; kategoriak = E.kategoriak; for (const id of new Set([...kepek.keys(), ...E.kepek.keys()])) if (kepek.get(id) !== E.kepek.get(id)) kepIr(id, E.kepek.get(id)); ment(); rajzol(); szol('Visszavonva.'); };

$('#szuro').onclick = e => { const b = e.target.closest('button'); if (b) { szuro = b.dataset.k; rajzol(); $('#szuro [aria-pressed=true]')?.focus(); } };
$('#kategoriak').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k === undefined) return; const uj = lista.map(t => t.kat === k ? { ...t, kat: '' } : t); elozo = { lista, kategoriak, kepek: new Map(kepek) }; lista = uj; kategoriak = kategoriak.filter(x => x !== k); if (ment()) szol(`Kategória törölve: ${k}`, true); rajzol(); };

/* ---------- beszéd ---------- */
const Beszed = window.SpeechRecognition || window.webkitSpeechRecognition; let hall = null;
function hallgat(kap, vege) {
  hall?.abort(); const r = new Beszed(); let hiba = ''; hall = r; r.lang = 'hu-HU'; r.interimResults = true; r.continuous = false;
  r.onresult = e => { if (hall === r) kap(Array.from(e.results, x => x[0].transcript.trim()).join(' ')); }; r.onerror = e => { hiba = e.error; };
  r.onend = () => { if (hall !== r) return; hall = null; vege(hiba === 'not-allowed' || hiba === 'service-not-allowed' ? 'A mikrofon nincs engedélyezve. Írd be, vagy diktálj a billentyűzet mikrofonjával.' : hiba === 'no-speech' ? 'Nem hallottam semmit. Próbáld újra.' : hiba && hiba !== 'aborted' ? 'A beszédfelismerés most nem megy. Diktálj a billentyűzet mikrofonjával.' : ''); };
  try { r.start(); } catch { hall = null; vege('A beszédfelismerés most nem megy.'); }
}
const leall = () => { const r = hall; hall = null; r?.abort(); $('#mikrofon').classList.remove('el'); $('#kermik').classList.remove('el'); };
let kezi = new Set();
function kitolt() { const t = ertelmez($('#hallott').value, { kat: kategoriak, hely: [...new Set(lista.map(t => t.hely).filter(Boolean))] }), F = $('#urlap').elements; for (const k of ['nev', 'db', 'me', 'hely', 'allv', 'polc', 'megj']) if (!kezi.has(k)) F[k].value = k === 'db' ? t.db === null ? '' : String(t.db).replace('.', ',') : t[k] || (k === 'me' ? 'db' : ''); if (!kezi.has('kat')) katRak(t.kat); }
$('#hallott').oninput = kitolt;
function diktal() { if (hall) { leall(); $('#b-allapot').textContent = ''; $('#mikrofon').textContent = 'Folytatom'; return; } const e = $('#hallott').value.trim(); $('#mikrofon').classList.add('el'); $('#mikrofon').textContent = 'Kész'; $('#b-allapot').textContent = 'Hallgatlak…'; hallgat(s => { $('#hallott').value = [e, s].filter(Boolean).join(' '); kitolt(); }, h => { $('#mikrofon').classList.remove('el'); $('#mikrofon').textContent = $('#hallott').value ? 'Folytatom' : 'Újra'; $('#b-allapot').textContent = h || 'Nézd át, és mentsd el.'; }); }
$('#mikrofon').onclick = diktal; $('#kermik').hidden = !Beszed;
$('#kermik').onclick = () => { if (hall) return leall(); $('#kermik').classList.add('el'); hallgat(s => { $('#kereso').value = s; rajzol(); }, h => { $('#kermik').classList.remove('el'); if (h) szol(h); }); };

/* ---------- egy tétel ---------- */
function katRak(k) { const S = $('#urlap').elements.kat, van = kategoriak.find(x => sima(x) === sima(k)); S.innerHTML = `<option value="">nincs</option>${kategoriak.map(x => `<option>${html(x)}</option>`).join('')}<option value="+">+ Új kategória…</option>`; S.value = !k ? '' : van || '+'; $('#ujkat').hidden = S.value !== '+'; $('#urlap').elements.ujkat.value = k && !van ? k : ''; }
$('#urlap').elements.kat.onchange = e => { $('#ujkat').hidden = e.target.value !== '+'; if (e.target.value === '+') $('#urlap').elements.ujkat.focus(); };
$('#urlap').addEventListener('input', e => kezi.add(e.target.name === 'ujkat' ? 'kat' : e.target.name));
const kepMutat = () => { const k = ujKep === undefined ? kepek.get(lista[szerk]?.id) : ujKep; $('#kepgomb').innerHTML = k ? `<img src="${html(k.u)}" alt="A termék képe">` : `${GEP}<span>Fénykép</span>`; $('#kepki').hidden = !k; };
$('#kepgomb').onclick = () => $('#kepfajl').click(); $('#kepki').onclick = () => { ujKep = null; kepMutat(); };
$('#kepfajl').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { ujKep = await kicsinyit(f); kepMutat(); } catch { $('#d-hiba').textContent = 'Ezt a képet nem sikerült megnyitni.'; } };
function nyit(i, beszel) {
  szerk = i; ujKep = undefined; kezi = new Set(); const t = lista[i] || {}, f = $('#urlap'); f.reset(); for (const k of MEZOK) if (f.elements[k] && k !== 'kat') f.elements[k].value = k === 'db' ? t.db == null ? '' : String(t.db).replace('.', ',') : t[k] || (k === 'me' && i === undefined ? 'db' : '');
  katRak(t.kat || (i === undefined && !beszel ? szuro : '')); kepMutat(); $('#d-cim').textContent = i === undefined ? 'Új termék' : 'Módosítás'; $('#kidob').hidden = i === undefined; $('#kov').hidden = i !== undefined; $('#d-hiba').textContent = ''; $('#beszed').hidden = !beszel; $('#hallott').value = ''; if (!$('#lap').open) $('#lap').showModal(); $('#lap').scrollTop = 0;
  if (beszel) { $('#mikrofon').hidden = !Beszed; if (Beszed) diktal(); else { $('#b-allapot').textContent = 'Koppints ide, és diktálj a billentyűzet mikrofonjával.'; $('#hallott').focus(); } } else if (i === undefined) f.elements.nev.focus();
}
$('#uj').onclick = $('#uj2').onclick = () => nyit(); $('#mond').onclick = $('#mond2').onclick = () => nyit(undefined, true); $('#megse').onclick = () => $('#lap').close(); $('#lap').addEventListener('close', leall);
$('#kidob').onclick = () => { const t = lista[szerk]; $('#lap').close(); valtoz(lista.filter((_, i) => i !== szerk), `Törölve: ${t.nev}`); };
$('#urlap').onsubmit = e => {
  e.preventDefault(); const kov = e.submitter?.id === 'kov', beszelt = !$('#beszed').hidden, F = e.target.elements, d = F.db.value.trim(), q = szam(d); if (!F.nev.value.trim()) return void ($('#d-hiba').textContent = 'Írd be a termék nevét.'); if (d && !q) return void ($('#d-hiba').textContent = 'A mennyiség szám legyen, például 10 vagy 2,5.');
  const k = F.kat.value === '+' ? F.ujkat.value.trim() : F.kat.value, t = rend({ ...Object.fromEntries(MEZOK.filter(k => F[k]).map(k => [k, F[k].value])), kat: kategoriak.find(x => sima(x) === sima(k)) || k, db: q ? q.n : null, id: lista[szerk]?.id }); if (q?.me) t.me = q.me;
  const uj = szerk === undefined; valtoz(uj ? [...lista, t] : lista.map((r, i) => i === szerk ? t : r), `${uj ? 'Felvéve' : 'Mentve'}: ${t.nev}`); if (ujKep !== undefined) { kepIr(t.id, ujKep); rajzol(); } leall(); if (kov) nyit(undefined, beszelt); else $('#lap').close();
};

/* ---------- Excel ---------- */
$('#ki').onclick = () => { const a = document.createElement('a'), d = new Date(), p = n => String(n).padStart(2, '0'); a.href = URL.createObjectURL(iras([...lista].sort((x, y) => x.nev.localeCompare(y.nev, 'hu')), kepek)); a.download = `raktar-keszlet-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.xlsx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); szol('Az Excel letöltve.'); };
$('#be').onclick = $('#be2').onclick = () => $('#fajl').click();
const kulcs = t => [t.nev, ...helye(t)].map(sima).join('|'), azonos = (a, b) => MEZOK.every(k => a[k] === b[k]); let jottKep = new Map();
const kepBe = () => { const van = new Set(lista.map(t => t.id)); for (const [id, k] of jottKep) if (van.has(id) && kepek.get(id)?.u !== k.u) kepIr(id, k); rajzol(); };
$('#fajl').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const B = await olvasas(f), I = new Map(lista.map(t => [t.id, t])), N = new Map(lista.map(t => [kulcs(t), t])), volt = new Set(); jottKep = B.kepek;
    // a sorok a mostani tételekhez kötődnek azonosító, annak híján név és hely szerint; ami oszlop hiányzik a fájlból, az megmarad
    const idk = new Set(B.lista.map(t => t.id)); jott = B.lista.map(t => { const id = t.id && !volt.has(t.id) ? t.id : '', r = I.get(id) || (id ? null : N.get(kulcs(t))), m = r && !volt.has(r.id) && (id || !idk.has(r.id)) ? r : null, q = rend({ ...t, id: m ? m.id : id, ...(m ? Object.fromEntries(MEZOK.filter(k => k !== 'id' && !B.van.includes(k)).map(k => [k, m[k]])) : {}) }); volt.add(q.id); return q; }); if (!jott.length) throw new Error('A fájlban nincs egyetlen termék sem.'); } catch (h) { return szol(h.message && !/^Failed|JSON|undefined/.test(h.message) ? h.message : 'Ezt a fájlt nem sikerült beolvasni.'); }
  if (!lista.length) { const n = jott.length; valtoz(jott, `Betöltve: ${n} tétel`); kepBe(); return; }
  const M = new Map(lista.map(t => [t.id, t])), J = new Set(jott.map(t => t.id)), uj = jott.filter(t => !M.has(t.id)).length, mod = jott.filter(t => M.has(t.id) && !azonos(t, M.get(t.id))).length, ki = lista.filter(t => !J.has(t.id));
  $('#b-szoveg').innerHTML = `<p>A fájlban <b>${jott.length} tétel</b> van: ${uj} új, ${mod} módosult.</p>${ki.length ? `<p class="figy">${ki.length} mostani tétel nincs benne a fájlban: ${html(ki.slice(0, 4).map(t => t.nev).join(', '))}${ki.length > 4 ? ' és mások' : ''}. Cserénél ezek törlődnek.</p>` : ''}`; $('#betolt').showModal();
};
$('#csere').onclick = () => { $('#betolt').close(); valtoz(jott, `Kicserélve: ${jott.length} tétel`); kepBe(); };
$('#hozza').onclick = () => { $('#betolt').close(); const M = new Map(jott.map(t => [t.id, t])), volt = new Set(lista.map(t => t.id)); valtoz([...lista.map(t => M.get(t.id) || t), ...jott.filter(t => !volt.has(t.id))], 'Hozzáadva a listához'); kepBe(); };
$('#b-megse').onclick = () => $('#betolt').close();
$('#minta').onclick = () => valtoz(MINTA.map(rend), 'Három mintatermék betöltve');
$('#gpt').textContent = UTMUTATO; $('#masol').onclick = async () => { try { await navigator.clipboard.writeText(UTMUTATO); szol('Kimásolva. Illeszd be a ChatGPT-be az Excel mellé.'); } catch { const r = document.createRange(); r.selectNodeContents($('#gpt')); getSelection().removeAllRanges(); getSelection().addRange(r); szol('Kijelölve, másold ki kézzel.'); } };
addEventListener('storage', e => { if (e.key === TAR && !$('#lap').open) { olvas(); rajzol(); kepOlvas(); } }); navigator.storage?.persist?.().catch(() => {}); rajzol(); kepOlvas(true);
