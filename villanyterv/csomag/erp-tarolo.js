// Kész összekötő: ha az index.html-ben a <meta name="terv-api"> címet kap, a tervek a böngésző helyett oda mentődnek.
// Kérések: GET {api} | GET, PUT, DELETE {api}/{id} | GET, PUT {api}/{id}/kep. A <meta name="terv-fooldal"> a Főoldal gomb célja.
(() => {
  const meta = n => document.querySelector(`meta[name="${n}"]`)?.content.trim() || '', api = meta('terv-api').replace(/\/$/, ''), fo = meta('terv-fooldal');
  if (fo) for (const a of document.querySelectorAll('a[href="../"]')) a.href = fo;
  if (!api) return;
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#drive,#drivetervek{display:none!important}' }));   // az ERP-ben nem kell Drive-mentés
  const kepek = new Map(), cim = (id, v = '') => `${api}/${encodeURIComponent(id)}${v}`;
  const hiv = async (u, o = {}) => { const csrf = meta('csrf-token'), r = await fetch(u, { credentials: 'same-origin', ...o, headers: { ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...o.headers } }); if (!r.ok) throw Object.assign(new Error(`Mentési hiba: ${r.status}`), { status: r.status }); return r; };
  // a kép csak a terv megnyitásakor töltődik le
  const kepes = ({ kepTip, ...t }) => kepTip ? { ...t, kep: { tavoli: true, type: kepTip, arrayBuffer: async () => { const a = await (await hiv(cim(t.id, '/kep'))).arrayBuffer(); kepek.set(t.id, a); return a; } } } : t;
  let sor = Promise.resolve(); const sorban = f => { const p = sor.then(f); sor = p.catch(() => {}); return p; };       // a mentések sorrendje nem cserélődhet fel
  window.TERV_TAR = {
    put: ({ kepAdat, kepTip, kep, ...t }) => sorban(async () => {
      if (!kepAdat && kep && !kep.tavoli) kepAdat = await kep.arrayBuffer(); const tip = kepTip || kep?.type;
      if (kepAdat && kepek.get(t.id) !== kepAdat) { await hiv(cim(t.id, '/kep'), { method: 'PUT', headers: { 'Content-Type': tip }, body: kepAdat }); kepek.set(t.id, kepAdat); }
      await hiv(cim(t.id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tip ? { ...t, kepTip: tip } : t) });
    }),
    get: async id => { try { return kepes(await (await hiv(cim(id))).json()); } catch (x) { if (x.status === 404) return undefined; throw x; } },
    getAll: async () => (await (await hiv(api)).json()).map(kepes),
    delete: id => sorban(async () => { await hiv(cim(id), { method: 'DELETE' }); kepek.delete(id); })
  };
})();
