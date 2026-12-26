// Félrecsukható oldalsáv a 3D-tervekhez: a panel bal szélén lévő fekete nyíl vékony csíkká csukja, onnan visszanyitható.
// Telefonon a panel alul van, ott lefelé és fölfelé csukódik. A 3D-rész mérete a tervek saját ResizeObserverével igazodik.
const CSS = `aside{position:relative}
#savnyil{position:absolute;z-index:4;min-height:0;top:6px;left:-33px;width:33px;height:52px;padding:0;display:grid;place-items:center;border:1px solid var(--vonal);border-right:0;border-radius:10px 0 0 10px;background:#fff;color:#111;cursor:pointer}
#savnyil svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#savnyil:hover{background:#f1eee9}
main.savzart{grid-template-columns:minmax(0,1fr) 22px}
main.savzart aside>:not(#savnyil){display:none}
main.savzart #savnyil{inset:0;width:100%;height:100%;border:0;border-radius:0}
main.savzart #savnyil svg{transform:rotate(180deg)}
@media(max-width:820px){#savnyil{top:-37px;left:10px;width:60px;height:37px;border:1px solid var(--vonal);border-bottom:0;border-radius:10px 10px 0 0}#savnyil svg{transform:rotate(90deg)}
main.savzart{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 30px}main.savzart #savnyil svg{transform:rotate(-90deg)}}`;
export function oldalsav() {
  const main = document.querySelector('main'), sav = main.querySelector('aside'), g = document.createElement('button'), st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  g.id = 'savnyil'; g.type = 'button'; g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  const allit = zart => { main.classList.toggle('savzart', zart); g.setAttribute('aria-expanded', String(!zart)); g.title = zart ? 'Panel megnyitása' : 'Panel elrejtése, nagyobb 3D kép'; g.setAttribute('aria-label', g.title); };
  g.onclick = () => allit(!main.classList.contains('savzart')); allit(false); sav.prepend(g);
}
