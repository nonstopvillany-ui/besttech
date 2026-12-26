// Félrecsukható oldalsáv a 3D-tervekhez: a panel bal szélén lévő fekete nyíl vékony csíkká csukja, onnan visszanyitható.
// A felső menü ugyanígy fölfelé csukódik; a teljes képernyő gomb mindkettőt elrejti, és ahol a böngésző tudja, az egész kijelzőt kéri.
// Telefonon a panel alul van, ott lefelé és fölfelé csukódik. A 3D-rész mérete a tervek saját ResizeObserverével igazodik.
const CSS = `aside{position:relative}
#savnyil{position:absolute;z-index:4;min-height:0;top:6px;left:-33px;width:33px;height:52px;padding:0;display:grid;place-items:center;border:1px solid var(--vonal);border-right:0;border-radius:10px 0 0 10px;background:#fff;color:#111;cursor:pointer}
#savnyil svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#savnyil:hover{background:#f1eee9}
main.savzart{grid-template-columns:minmax(0,1fr) 22px}
main.savzart aside>:not(#savnyil){display:none}
main.savzart #savnyil{inset:0;width:100%;height:100%;border:0;border-radius:0}
main.savzart #savnyil svg{transform:rotate(180deg)}
#fejgombok{position:absolute;z-index:4;top:0;right:46px;display:flex;border:1px solid var(--vonal);border-top:0;border-radius:0 0 10px 10px;overflow:hidden;background:#fff}
#fejgombok button{width:46px;height:36px;padding:0;display:grid;place-items:center;border:0;border-radius:0;background:#fff;color:#111;cursor:pointer}
#fejgombok button:hover,#fejvissza:hover{background:#f1eee9}
#fejgombok svg,#fejvissza svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#fejnyil svg{transform:rotate(-90deg)}#fejvissza svg{transform:rotate(90deg)}
#fejvissza{display:none}
header.fejzart{padding:0}
header.fejzart>:not(#fejvissza){display:none}
header.fejzart #fejvissza{display:grid;place-items:center;width:100%;height:22px;min-height:0;padding:0;border:0;border-radius:0;background:#fff;color:#111;cursor:pointer}
body:has(header.fejzart) #fejnyil{display:none}
@media(max-width:820px){#fejgombok{right:10px}#alnezet{top:44px}header.fejzart #fejvissza{height:30px}#savnyil{top:-37px;left:10px;width:60px;height:37px;border:1px solid var(--vonal);border-bottom:0;border-radius:10px 10px 0 0}#savnyil svg{transform:rotate(90deg)}
main.savzart{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 30px}main.savzart #savnyil svg{transform:rotate(-90deg)}}`;
export function oldalsav() {
  const main = document.querySelector('main'), sav = main.querySelector('aside'), g = document.createElement('button'), st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  g.id = 'savnyil'; g.type = 'button'; g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  const allit = zart => { main.classList.toggle('savzart', zart); g.setAttribute('aria-expanded', String(!zart)); g.title = zart ? 'Panel megnyitása' : 'Panel elrejtése, nagyobb 3D kép'; g.setAttribute('aria-label', g.title); };
  g.onclick = () => allit(!main.classList.contains('savzart')); allit(false); sav.prepend(g);

  const fej = document.querySelector('header'), d = document, el = d.documentElement, gomb = (id, cim, rajz) => { const b = d.createElement('button'); b.id = id; b.type = 'button'; b.title = cim; b.setAttribute('aria-label', cim); b.innerHTML = rajz; return b; };
  const NAGY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>', KICSI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
  const fel = gomb('fejnyil', 'Felső menü elrejtése', g.innerHTML), le = gomb('fejvissza', 'Felső menü megnyitása', g.innerHTML), teljes = gomb('teljes', 'Teljes képernyő', NAGY), hely = d.createElement('div');
  const fejAllit = zart => fej.classList.toggle('fejzart', zart);
  fel.onclick = () => { fejAllit(true); le.focus({ preventScroll: true }); }; le.onclick = () => { fejAllit(false); fel.focus({ preventScroll: true }); };
  let elotte = null;                                           // teljes képernyő előtti állapot: [panel csukva, menü csukva]
  const valt = be => {
    if (be === !!elotte) return;
    if (be) { elotte = [main.classList.contains('savzart'), fej.classList.contains('fejzart')]; allit(true); fejAllit(true); } else { allit(elotte[0]); fejAllit(elotte[1]); elotte = null; }
    teljes.innerHTML = be ? KICSI : NAGY; teljes.title = be ? 'Kilépés a teljes képernyőből' : 'Teljes képernyő'; teljes.setAttribute('aria-label', teljes.title);
  };
  // iPaden és iPhone-on a lefelé húzás kilép a rendszer teljes képernyőjéből, ezért a modell forgatása közben kiugrana: ott csak a két sáv tűnik el
  const alma = /iPad|iPhone|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  const most = () => d.fullscreenElement || d.webkitFullscreenElement;
  teljes.onclick = () => {
    if (elotte) { if (most()) (d.exitFullscreen || d.webkitExitFullscreen).call(d); valt(false); return; }
    valt(true); if (alma) return; try { (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); } catch { /* ahol nincs, ott a két sáv elrejtése marad */ }
  };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(n, () => { if (!most()) valt(false); });
  hely.id = 'fejgombok'; hely.append(fel, teljes); main.querySelector('#ter').append(hely); fej.append(le);
}
