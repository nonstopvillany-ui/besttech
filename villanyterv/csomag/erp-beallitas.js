// Az ERP egyetlen saját fájlja ebben a mappában: csak ezt kell kitölteni, frissítéskor ezt kell megtartani.
(() => {
  const BEALLITAS = {
    'terv-api': '',       // a mentés címe, például '/api/villanytervek'; üresen a böngészőbe ment
    'terv-fooldal': '',   // hova visz a Főoldal gomb, például '/modulok'
    'csrf-token': ''      // ha az ERP kéri; süti alapján itt kódból is kitölthető
  };
  for (const [n, v] of Object.entries(BEALLITAS)) if (v) { let m = document.querySelector(`meta[name="${n}"]`); if (!m) document.head.append(m = Object.assign(document.createElement('meta'), { name: n })); m.content = v; }
})();
