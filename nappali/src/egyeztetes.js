// Gyártás előtt tisztázandó pontok: [mi, miért, a tervben most]
export const PONTOK = e => [
  ['Sarok illesztése', 'A műszaki rajz nyitva hagyta, melyik oldal megy be a sarokba. A két oldal polcai sok helyen más magasságban vannak, ezért egymásba nem nyúlhatnak.', `${e.sarok === 'bal' ? 'a bal oldal megy a sarokig, a jobb oldal annak az elejéhez ér' : 'a jobb oldal megy a sarokig, a bal oldal annak az elejéhez ér'}; így a bal falon ${e.veg.B}, a jobb falon ${e.veg.J} mm-ig ér el`],
  ...(e.keret.some(q => q.nyit !== undefined) ? [['Elöl nyitott keretek', 'Ezeknél a sarokban nincs végig elülső oszlop, a polclapot a szemben lévő polchoz csavarozott rész és a hátsó szárból kinyúló kar tartja. A merevítést és a teherbírást lakatosnak kell megnéznie.', e.keret.filter(q => q.nyit !== undefined).map(q => q.nyit ? `${q.n}. keret: az elülső szár ${q.nyit} mm, a ${q.oldalP}. polclaphoz rögzítve` : `${q.n}. keret: elülső szár nélkül`).join('; ')]] : []),
  ['Belső keretek helye', 'A rajz szerint a 2., 5., 8., 11., 14., 15., 17., 20., 22. és 24. keret vízszintes helye csak becsült. Ettől függ az 5–9. polclap hossza is.', 'a rajzról lemérve, a Polc fülön átírható'],
  ['Palló valódi mérete', 'A kereskedelmi 5 × 20 cm-es palló gyalulás után rendszerint vékonyabb és keskenyebb. Ha vékonyabb, a teljes magasság is kisebb lesz.', `${e.M.pv} × ${e.M.mely / 2} mm, két szál összeragasztva ${e.M.mely} mm`],
  ['Fafaj és felület', 'A rajzon csak a barna szín van megadva. A száradás, az ár és a teherbírás is ettől függ.', 'fafaj nincs megadva, a szín csak látvány'],
  ['Zártszelvény falvastagsága', 'A hegesztéshez és a súlyhoz kell, a rajz nem írja.', `${String(e.M.fv).replace('.', ',')} mm, feltételezés`],
  ['Fém színe', 'A rajzon fekete. A hegesztés és minden furat után festeni vagy porszórni kell.', 'matt fekete'],
  ['Fal anyaga', 'A magas, nyitott polcot a falhoz kell rögzíteni, különben felborulhat. A tipli a fal anyagától függ, a strukturált felületnél a felfekvést is nézd meg.', `${e.keret.filter(k => k.fal).length} keret van a falhoz csavarozva`],
  ['Fal és padló egyenessége', 'Ha a sarok nem derékszögű vagy a padló lejt, a polc nem fekszik fel.', '90°-os sarok, vízszintes padló'],
  ['Szegélyléc', 'A fotón a fal alján lábazat fut. A keretek hátsó szára a falhoz simul, ezért a polc mögött a lábazatot ki kell venni, vagy az egész polc előrébb kerül.', 'a polc mögött nincs lábazat'],
  ['Kanapék helye', 'A jobb oldali kanapé most majdnem a sarokig ér, a polc helyéről el kell tolni.', `a jobb falon ${e.veg.J} mm után kezdődik, a kanapék mérete becslés`],
  ['LED-ek tápja', 'A 24 V-os tápegység helyét és a dugaljat el kell dönteni, a vezeték a keretek mögött futhat.', e.led.length ? `${e.led.length} szakasz, a táp helye nincs kijelölve` : 'nincs LED'],
  ['Terhelés', 'A teherbírást nem számoltuk ki. Nehéz tárgyakhoz a csavarokat, a tipliket és a hegesztést szakember nézze át.', `a polc maga kb. ${Math.round((e.suly.fa + e.suly.fem) / 10) * 10} kg keményfából (fa ${Math.round(e.suly.fa)}, fém ${Math.round(e.suly.fem)} kg)`],
];
