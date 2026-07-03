# Ventspils pedagogu profesionālās pilnveides platforma

Prezentējams un paplašināms MVP vienotai pedagogu profesionālās pilnveides plānošanai. Saskarne ir latviešu valodā un pielāgota administratoram, pedagogam un kursu vadītājam.

## Iespējas

- kursu katalogs ar meklēšanu un kombinējamiem filtriem;
- kursi, moduļi, norises, vietu limiti un apstiprināšanas plūsma;
- lomu skati: administrators, pedagogs, kursu vadītājs;
- mēneša kalendārs un norises informācijas panelis;
- laika, vadītāja, mērķauditorijas, telpas un moduļu konfliktu noteikšana;
- pieteikumu apstiprināšana un katras nodarbības apmeklējuma atzīmēšana Neon datubāzē;
- reāli Neon datubāzē saglabāti pieteikumi, vietu kontrole un automātiska gaidīšanas rinda;
- pedagogu pievienošana, rediģēšana, deaktivizēšana un CSV imports;
- automātiska pabeigto stundu un gada minimuma uzskaite;
- visi 14 analītiskie skati ar filtriem un CSV eksportu;
- Neon/PostgreSQL shēma un sākuma dati;
- izstrādes lomu priekšskatījums administratoram, pedagogam un kursu vadītājam.

## Tehnoloģijas

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui principos veidoti komponenti, React Hook Form, Zod, Recharts un Neon PostgreSQL.

## Lokālā palaišana

Nepieciešams Node.js 20 vai jaunāks.

```bash
npm install
copy .env.example .env.local
npm run dev
```

Atveriet `http://localhost:3000`. Kursi, moduļi, norises un klasifikatori tiek ielādēti no Neon datubāzes. Augšējā joslā ar lauku **Skats** izstrādes laikā var pārslēgt lomu. Izvēloties pedagoga vai kursu vadītāja skatu, laukā **Persona** izvēlas īstu, aktīvu Neon profilu; pieteikumi, progress un apliecinājumi tiek rādīti šai personai.

Pieteikšanās prezentācijas lapa ir pieejama adresē `/login`. Demo lietotāji:

| Loma | E-pasts |
|---|---|
| Administrators | `admin@ventspils.lv` |
| Pedagogs | izvēlas no Neon reģistrētajiem pedagogiem |
| Kursu vadītājs | izvēlas no pedagogiem ar lomu “Kursu vadītājs” |

Demo režīmā parole netiek pārbaudīta.

Administratora sadaļā **Pieteikumi** var pieteikt pedagogu kursam, apstiprināt vai noraidīt pieteikumu un atcelt dalību. Ja kurss ir pilns, jaunais pieteikums nonāk gaidīšanas rindā; atbrīvojoties vietai, pirmais rindā tiek virzīts tālāk automātiski. Pedagoga pašpieteikšanās tiek sasaistīta ar datubāzes profilu pēc oficiālā e-pasta.

Kursu vadītāja sadaļā **Apmeklējums** var izvēlēties kursu un konkrētu nodarbību, pēc tam katram apstiprinātajam dalībniekam atzīmēt klātbūtni. Ieskaitāmās stundas serveris aprēķina no nodarbības ilguma. Sasniedzot kursa obligāto stundu apjomu, dalība un apliecinājums tiek pabeigti automātiski; kļūdainu atzīmi izlabojot, aprēķins tiek atjaunots.

Pedagoga sadaļā **Mans progress** redzami no Neon ielādēti pabeigtie kursi, stundas un apliecinājumi. Katram apliecinājumam ir unikāls numurs un atsevišķs A4 ainavas skats, ko pārlūkā var drukāt vai saglabāt PDF formātā.

Augšējās joslas zvaniņš rāda Neon saglabātus paziņojumus. Administrators saņem ziņu par jaunu kursa pieteikumu, pedagogs — par pieteikuma saņemšanu, gaidīšanas rindu, statusa maiņu un kursa pabeigšanu. Atverot paziņojumu, tā lasītais statuss saglabājas.

Kursu vadītāja sadaļā **Dalībnieki** pieejams atsevišķs kursa dalībnieku, statusu, apmeklēto nodarbību un ieskaitīto stundu kopsavilkums ar CSV eksportu. Konfliktu analīze automātiski salīdzina Neon norises pēc laika, vadītāja, telpas, kursa moduļiem un mērķauditorijas, bet atrisinājuma statuss tiek saglabāts.

Vispārīgie iestatījumi, gada stundu minimums un ieviešanas lēmumi tiek glabāti Neon. Kalendārs pedagogam un kursu vadītājam piedāvā sava darba, visu publicēto kursu, konkrēta kursa un mērķauditorijas filtrus.

Iepriekšējie demonstrācijas kursi ir saglabāti kā pastāvīgi Neon ieraksti. Atkārtotai, drošai migrācijas palaišanai bez dublikātiem izmantojiet:

```bash
npm run db:migrate-demo
```

## Pedagogu pievienošana

Administratora sadaļā **Pedagogi** var pievienot vienu pedagogu manuāli vai importēt vairākus no CSV faila. CSV failā nepieciešamas kolonnas:

```text
Vārds Uzvārds;E-pasts;Iestāde;Priekšmets;Izglītības posms;Lomas;Tālrunis
```

Vairākas iestādes, priekšmetus, izglītības posmus un lomas vienā CSV laukā atdala ar `|`, piemēram, `Matemātika|Datorika`, `Sākumskola|Pamatskola` un `Pedagogs|Metodiķis|Kursu vadītājs|Mācību jomas vadītājs`. Nosaukumiem jāsakrīt ar platformas klasifikatoros pieejamajām vērtībām. Citas lomas var pievienot sadaļā **Iestatījumi → Pārvaldīt sarakstus → Pedagogu lomas**. Sadaļā var lejupielādēt gatavu CSV paraugu.

Piešķirot pedagogam lomu **Kursu vadītājs**, sistēma automātiski izveido sasaistītu vadītāja profilu. Kursa formā var izvēlēties tikai aktīvu, reģistrētu kursu vadītāju; brīva teksta vadītājus izveidot nevar.

## Neon pieslēgšana

1. Izveidojiet Neon projektu un sadaļā **Connect** nokopējiet pooled savienojuma virkni.
2. Nokopējiet `.env.example` uz `.env.local` un norādiet:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

3. Izveidojiet shēmu un sākuma datus:

```bash
npm run db:setup
```

To pašu var izdarīt Neon SQL Editor, secīgi izpildot [database/schema.sql](database/schema.sql) un [database/seed.sql](database/seed.sql).

Savienojums tiek veidots tikai servera pusē ar `@neondatabase/serverless`; `DATABASE_URL` nedrīkst izmantot `NEXT_PUBLIC_` prefiksu. Pieslēgumu var pārbaudīt adresē `/api/health/database`. Lietotāju autorizācija un lomu pārbaude jāveic servera darbībās/API, nevis klienta komponentos.

## Konfliktu loģika

`detectSessionConflicts(newSession, existingSessions)` atrod norises, kurām:

```text
new.start < existing.end AND new.end > existing.start
```

Augsta prioritāte: viens vadītājs, kopīga mērķauditorija vai viena kursa moduļi. Vidēja: viena telpa. Klienta utilīta atrod konfliktus pirms saglabāšanas; SQL funkcija `find_session_conflicts` dod to pašu laika pārklāšanās pamatu servera pusē.

## Kvalitātes pārbaude

```bash
npm run typecheck
npm run build
```

## Izvietošana Vercel

1. Pirms pirmās izvietošanas izveidojiet Neon shēmu ar `npm run db:setup` vai Neon SQL Editor.
2. Publicējiet projektu Git repozitorijā un importējiet to Vercel.
3. **Project Settings → Environment Variables** pievienojiet `DATABASE_URL` Production, Preview un Development vidēm.
4. Atstājiet Vercel automātiski noteikto **Next.js** ietvaru. Build komanda ir `npm run build`, output direktoriju nav jānorāda.
5. Izvietojiet projektu un pārbaudiet `https://JŪSU-DOMĒNS/api/health/database`. Sagaidāmā atbilde satur `"ok": true` un `"schema_ready": true`.

Projektam vajadzīgs Node.js 20.9 vai jaunāks. `.env.local` un Neon parole ir izslēgti no Git; tos nedrīkst commitot.

## Struktūra

```text
app/                  App Router lapas
components/           izkārtojums, UI un domēna komponenti
lib/                  demo dati, Neon klients, aprēķini, konflikti
types/                TypeScript domēna tipi
database/schema.sql   Neon/PostgreSQL shēma
database/seed.sql     atsauces un kursu sākuma dati
```

Iepriekšējā Express/Prisma prototipa faili mapēs `src/` un `prisma/` ir saglabāti kā vēsturisks references materiāls, bet netiek iekļauti Next.js būvē.
