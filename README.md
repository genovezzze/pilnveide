# Ventspils pedagogu profesionālās pilnveides platforma

Prezentējams un paplašināms MVP vienotai pedagogu profesionālās pilnveides plānošanai. Saskarne ir latviešu valodā un pielāgota administratoram, pedagogam un kursu vadītājam.

## Iespējas

- kursu katalogs ar meklēšanu un kombinējamiem filtriem;
- kursi, moduļi, norises, vietu limiti un apstiprināšanas plūsma;
- lomu skati: administrators, pedagogs, kursu vadītājs;
- mēneša kalendārs un norises informācijas panelis;
- laika, vadītāja, mērķauditorijas, telpas un moduļu konfliktu noteikšana;
- pieteikumu apstiprināšana un apmeklējuma atzīmēšana;
- automātiska pabeigto stundu un gada minimuma uzskaite;
- visi 14 analītiskie skati ar filtriem un CSV eksportu;
- Neon/PostgreSQL shēma un sākuma dati;
- pilnvērtīgs demo režīms bez ārēja datu avota.

## Tehnoloģijas

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui principos veidoti komponenti, React Hook Form, Zod, Recharts un Neon PostgreSQL.

## Lokālā palaišana

Nepieciešams Node.js 20 vai jaunāks.

```bash
npm install
copy .env.example .env.local
npm run dev
```

Atveriet `http://localhost:3000`. Ja `DATABASE_URL` nav norādīts, lietotne izmanto atmiņā glabātus demonstrācijas datus. Augšējā joslā ar lauku **Skats** var pārslēgt lomu.

Pieteikšanās prezentācijas lapa ir pieejama adresē `/login`. Demo lietotāji:

| Loma | E-pasts |
|---|---|
| Administrators | `admin@ventspils.lv` |
| Pedagogs | `baiba.vitola@ventspils.lv` |
| Kursu vadītājs | `sandra.ozola@metodcentrs.lv` |

Demo režīmā parole netiek pārbaudīta.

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
