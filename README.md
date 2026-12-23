# Látványtervek

A kezdőoldal (`index.html`) a tervek menüje, minden terv külön mappában van.

| Mappa | Mi van benne |
|---|---|
| `gardrob/` | Gardróbszoba és hálószoba 3D látványterve |
| `kepek/` | a menü képei és az ikon |

A kezdőoldal és a tervek egyszerű jelszót kérnek (`KULCS` az `index.html`-ben és a `gardrob/src/sablon.html`-ben). Ez csak a véletlen látogatókat tartja távol, a tároló tartalma nyilvános.

Vendégek: a Beállítások oldalon készül nekik saját link és jelszó. A jogosultság a linkben utazik, ezért utólag nem vonható vissza, és a lista csak a készítő böngészőjében van meg.

Új terv felvétele: új mappa saját `index.html` fájllal, benne a `sablon.html` eleji belépés-ellenőrzés a mappa nevével, majd egy új `<li data-terv="mappanév">` kártya a kezdőoldalon.
