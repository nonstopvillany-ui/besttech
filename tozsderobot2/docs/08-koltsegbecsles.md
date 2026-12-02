# 08 – Erőforrás- és üzemeltetési költségbecslés

> **Előzetes becslés.** A pontos értékek a Proxmox-felmérés, a választott modellek és adatforrások,
> valamint a tényleges használat mérése után adhatók meg. Az árak változnak – rendelés előtt a szolgáltatók
> aktuális árlistáját kell ellenőrizni.

## 1. Erőforrásigény (2. fázis, mért alap nélkül becsülve)

| Szolgáltatás | RAM-korlát | CPU-korlát | Megjegyzés |
|---|---|---|---|
| PostgreSQL/Timescale | 2 GB | 1,5 | 3. fázistól nő (idősoros adatok) |
| Redis | 384 MB | – | |
| LiteLLM | 1 GB | – | |
| API | 768 MB | 1 | |
| Worker | 1 GB | 1 | |
| Claude Code-futás (egyszerre 1) | 4 GB | 2 | csak futás közben |
| Caddy | 256 MB | – | |
| **Összesen (csúcs)** | **≈ 9,5 GB** | | a 12 GB-os VM-be belefér; a 4. fázis tanításához újramérés kell |

Lemez: rendszer + image-ek ≈ 15 GB, adatbázis a 2. fázisban < 1 GB; a 3. fázistól a gyertyaadatok
(20 piac × 4 idősík) Timescale-tömörítéssel várhatóan néhány GB/év. A 100 GB induláshoz elegendő.

## 2. Havi üzemeltetési költségek – tételek

| Tétel | Típus | Becslési mód / javasolt keret |
|---|---|---|
| OpenAI API | használatalapú | Fejlesztési elemzésenként jellemzően néhány ezer token. **Javasolt induló keret: 20–50 USD/hó** (`TR_AI_MONTHLY_BUDGET_USD`, LiteLLM-keret). |
| Anthropic API (automatizált Claude Code) | használatalapú | Egy közepes fejlesztési feladat a futás hosszától függően jellemzően néhány dollár nagyságrendű lehet. **Javasolt induló keret: 50–150 USD/hó**, futásszám-korláttal (havi 200 futás az alapérték, induláskor javasolt 30–50). |
| Claude Code interaktív használat (tulajdonos) | előfizetés | a tulajdonos meglévő előfizetése szerint |
| LiteLLM | saját üzemeltetés | 0 (a modellhívások díja ettől függetlenül fizetendő) |
| XGBoost, River | nyílt forrású | 0 |
| Piaci adatszolgáltatás (3. fázis) | előfizetés | 0-tól (korlátozott ingyenes API-k) a havi több tíz–száz USD-ig; licenc- és limitfüggő – külön döntés (18/4.) |
| Áram | rezsi | `átlagos fogyasztás (kW) × 720 óra × áramár (Ft/kWh)`; a TR2 VM a meglévő szerver fogyasztását csak mérsékelten növeli – a felméréskor mérendő (PDU/UPS). |
| Internet | meglévő | statikus IP vagy DDNS szükséges lehet |
| Domain | éves | néhány ezer Ft/év |
| Külső mentés | tárhely | NAS esetén egyszeri; felhőtár esetén ~100 GB-os nagyságrend havi néhány USD |
| UPS | egyszeri | ha nincs: a szerver teljesítménye alapján méretezendő |
| GPU (opcionális, később) | egyszeri | csak a 4. fázis mérései után, ha a CPU-s tanítás nem elég |

## 3. Költségvédelem a rendszerben

- Kétszintű keret (LiteLLM + backend), a backend a hívás **előtt** tilt.
- Futásszám-korlát feladatonként (2) és havonta (szabályzatban).
- Minden hívás költsége látható: Rendszerfelügyelet → AI-költségek.
- Javasolt: LiteLLM-riasztás 80%-os keretkihasználtságnál (e-mail/Slack webhook).
