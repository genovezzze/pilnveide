# Ventspils pedagogu profesionālās pilnveides platforma

Node.js + Express + Prisma + SQLite (izstrādei) / PostgreSQL (izvietošanai). Servera renderēti EJS skati, sesiju autentifikācija ar lomām (pedagogs / administrators / kursu vadītājs).

## 0. Zināms ierobežojums šajā datorā

Šajā (korporatīvi pārvaldītajā) datorā grupas politika bloķē Node.js izpildi, tāpēc kods ir sarakstīts, bet nav vēl palaists/testēts šajā vietā. Lai palaistu:

- **A) IT atbloķē Node.js** šajā datorā (parasti pietiek atļaut `node.exe`/`npm` no lietotāja profila vai instalēt caur uzņēmuma apstiprinātu MSI, ne winget), **VAI**
- **B) izmanto citu (nepārvaldītu) datoru** ar šo pašu kodu (nokopēt `C:\Pilnveide` mapi vai izmantot git), **VAI**
- **C) izmanto GitHub Codespaces** (pārlūkā, bez lokālas instalācijas) — ielādē kodu GitHub repozitorijā un atver Codespace.

Kad ir pieejama strādājoša Node.js vide, turpini ar 1. soli.

## 1. Uzstādīšana lokālai izstrādei

```bash
cd C:\Pilnveide
npm install
copy .env.example .env
npx prisma migrate dev --name init
npm run seed
npm run dev
```

Atver `http://localhost:3000`. Demo lietotāji (parole visiem: `Parole123`):

| Loma | E-pasts |
|---|---|
| Administrators | admin@ventspils.lv |
| Kursu vadītājs | sandra.ozola@metodcentrs.lv |
| Pedagogs | baiba.vitola@izglitiba.ventspils.lv |

Datu bāzi var pārlūkot vizuāli ar `npx prisma studio`.

## 2. Kas ir uzbūvēts

- **Datu modelis** (`prisma/schema.prisma`): kursi, moduļi (kombinējami starp kursiem), norises, pieteikumi, lietotāji/lomas, iestādes, nodrošinātāji, mērķauditorijas, priekšmeti, izglītības posmi.
- **Autentifikācija un lomas** (`src/middleware/auth.js`, `src/services/authService.js`).
- **Katalogs un pieteikšanās** (`/courses`, reģistrācija ar vietu limitu un automātisku/manuālu apstiprināšanu, rinda pārpildes gadījumā).
- **Administrēšana**: kursu/moduļu/norišu CRUD, publicēšana, apstiprināšanas rinda, apmeklējuma atzīmēšana (`/admin/*`).
- **Pārklāšanās (konfliktu) noteikšana**: laika pārklāšanās + kopīga mērķgrupa, brīdinājums (nebloķē), gan formā dzīvajā laikā, gan apkopotā skatā.
- **Visi 14 skati**: pa kursiem, pedagogiem, iestādēm, priekšmetiem, izglītības posmiem, mēnešiem, datumiem, kursu vadītājiem (`/reports/*`), + konfliktu analīze, noslodze, stundu uzskaite, pieprasījuma analīze, nodrošinātāju salīdzinājums, pedagoga ceļa karte (`/my/dashboard`), iestādes vadības pārskats (`/reports/schools/:id`).
- **Demo dati** (`prisma/seed.js`): 5 iestādes, 4 nodrošinātāji, 15 lietotāji, 8 moduļi (t.sk. koplietoti starp kursiem), 6 kursi (visi 4 tipi), ~10 norises (t.sk. 2 apzināti pārklājošies pāri), ~25 pieteikumi ar dažādiem statusiem.

## 3. Izvietošana (Render + Neon Postgres)

1. Izveido bezmaksas kontu [neon.tech](https://neon.tech), izveido datubāzi, nokopē tās `DATABASE_URL`.
2. `prisma/schema.prisma`: nomaini `provider = "sqlite"` uz `provider = "postgresql"`.
3. Izveido bezmaksas kontu [render.com](https://render.com), izveido "Web Service" no šī git repozitorija:
   - **Build Command:** `npm install && npx prisma generate`
   - **Release Command:** `npx prisma migrate deploy`
   - **Start Command:** `node src/server.js`
   - **Environment Variables:** `DATABASE_URL` (no Neon), `SESSION_SECRET` (jauna nejauša virkne), `NORM_HOURS`, `NORM_PERIOD_YEARS`.
4. Pēc pirmās izvietošanas palaid seed datus vienreiz caur Render "Shell" (`npm run seed`) — vai ievadi reālos Ventspils datus caur `/admin` saskarni.

## 4. Nākamie soļi (sk. arī dizaina dokumentu)

- SSO/Entra ID integrācija (šobrīd — e-pasts/parole).
- CSV lietotāju masveida imports.
- Kursu novērtējuma/atsauksmju modulis.
- Lēmumi par atklātajiem jautājumiem — sk. sākotnējā dizaina dokumenta 12. sadaļu "Kas vēl jāizdiskutē ar kolēģiem".
