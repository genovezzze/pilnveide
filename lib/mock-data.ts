import type { Conflict, Course, Registration, UserProfile } from "@/types";

export const institutions = [
  "Ventspils Valsts 1. ģimnāzija", "Ventspils Tehnoloģiju vidusskola", "Ventspils 4. vidusskola",
  "Ventspils 6. vidusskola", "Ventspils 1. pamatskola", "Ventspils Krišjaņa Valdemāra pamatskola", "Ventspils Centra sākumskola",
  "PII “Saulīte”", "PII “Varavīksne”", "PII “Vāverīte”", "PII “Zvaigznīte”",
  "PII “Bitīte”", "PII “Rūķitis”", "PII “Eglīte”",
];
export const subjects = ["Latviešu valoda", "Matemātika", "Angļu valoda", "Dabaszinības", "Vēsture", "Sports", "Mūzika", "Vizuālā māksla", "Datorika", "Sociālās zinības", "Klases audzināšana", "Atbalsta personāls", "Vadība un līderība", "Digitālās prasmes", "Iekļaujošā izglītība"];
export const stages = ["Pirmsskola", "Sākumskola", "Pamatskola", "Vidusskola", "Interešu izglītība", "Atbalsta personāls", "Vadība"];
export const audiences = ["Pirmsskola", "Pirmsskola + sākumskola", "Sākumskola", "Pamatskola", "Vidusskola", "Atbalsta personāls", "Interešu izglītība", "Vadības komandas", "Jauktas grupas"];
export const providers = ["Ventspils Izglītības pārvalde", "Ventspils Digitālais centrs", "Latvijas Universitāte", "Metodiskais centrs “Izaugsme”"];
export const professionalRoles = ["Pedagogs", "Metodiķis", "Kursu vadītājs", "Mācību jomas vadītājs"];

export const users: UserProfile[] = [
  { id: "u-admin", fullName: "Irīna Lučina", email: "ilze.berzina@ventspils.lv", role: "administrators", institution: "Ventspils Izglītības pārvalde", subject: "Vadība un līderība", educationStage: "Vadība", completedHours: 42 },
  { id: "u-teacher", fullName: "Baiba Vītola", email: "baiba.vitola@ventspils.lv", role: "pedagogs", institution: "Ventspils Centra sākumskola", subject: "Matemātika", educationStage: "Sākumskola", completedHours: 28 },
  { id: "u-instructor", fullName: "Sandra Ozola", email: "sandra.ozola@metodcentrs.lv", role: "kursu_vaditajs", institution: "Metodiskais centrs “Izaugsme”", subject: "Digitālās prasmes", educationStage: "Jauktas grupas", completedHours: 0 },
  { id: "u-4", fullName: "Mārtiņš Liepa", email: "martins@ventspils.lv", role: "pedagogs", institution: institutions[0], subject: "Datorika", educationStage: "Vidusskola", completedHours: 38 },
  { id: "u-5", fullName: "Līga Kalniņa", email: "liga@ventspils.lv", role: "pedagogs", institution: institutions[4], subject: "Latviešu valoda", educationStage: "Pamatskola", completedHours: 16 },
  { id: "u-6", fullName: "Dace Jansone", email: "dace@ventspils.lv", role: "pedagogs", institution: institutions[6], subject: "Klases audzināšana", educationStage: "Pirmsskola", completedHours: 24 },
  { id: "u-7", fullName: "Jānis Krūmiņš", email: "janis@ventspils.lv", role: "pedagogs", institution: institutions[1], subject: "Dabaszinības", educationStage: "Vidusskola", completedHours: 8 },
];

const s = (id: string, courseId: string, title: string, start: string, end: string, location: string, format: "Klātienē" | "Tiešsaistē" | "Hibrīds", capacity: number, instructor: string, targetAudiences: string[], moduleId?: string) => ({
  id, courseId, moduleId, title, start, end, location, format, capacity, instructor, targetAudiences, status: "Plānots" as const,
});

export const initialCourses: Course[] = [
  {
    id: "c1", title: "Digitālie rīki mācību procesā", description: "Praktiska programma digitālo rīku jēgpilnai izmantošanai stundās — no idejas līdz skolēnu iesaistei un novērtēšanai.", type: "Pilnais kurss", totalHours: 48, minimumHours: 24,
    provider: providers[1], instructor: "Sandra Ozola", status: "Publicēts", approvalRequired: true, capacity: 24, registered: 22, approved: 19,
    targetAudiences: ["Sākumskola", "Pamatskola"], educationStages: ["Sākumskola", "Pamatskola"], subjects: ["Digitālās prasmes", "Datorika"], color: "#2d72a8",
    modules: [
      { id: "m1", title: "Digitālā mācību vide", description: "Rīku atlase un droša vide.", hours: 16, order: 1, canBeCombined: true },
      { id: "m2", title: "Interaktīva stunda", description: "Iesaistes metodes un praktiskie scenāriji.", hours: 16, order: 2, canBeCombined: true },
      { id: "m3", title: "Digitālā vērtēšana", description: "Atgriezeniskā saite un datu izmantošana.", hours: 16, order: 3, canBeCombined: false },
    ],
    sessions: [
      s("s1", "c1", "Digitālā mācību vide", "2026-07-08T09:00:00+03:00", "2026-07-08T13:00:00+03:00", "Digitālais centrs, 2. zāle", "Klātienē", 24, "Sandra Ozola", ["Sākumskola", "Pamatskola"], "m1"),
      s("s2", "c1", "Interaktīva stunda", "2026-07-15T09:00:00+03:00", "2026-07-15T13:00:00+03:00", "Tiešsaistē", "Tiešsaistē", 24, "Sandra Ozola", ["Sākumskola", "Pamatskola"], "m2"),
    ],
  },
  {
    id: "c2", title: "Iekļaujošā izglītība klasē", description: "Konkrētas metodes daudzveidīgu skolēnu vajadzību atpazīšanai, mācību procesa pielāgošanai un sadarbībai ar atbalsta komandu.", type: "Obligātais minimums", totalHours: 24, minimumHours: 24,
    provider: providers[2], instructor: "Agnese Ziediņa", status: "Publicēts", approvalRequired: false, capacity: 30, registered: 28, approved: 28,
    targetAudiences: ["Pirmsskola", "Sākumskola", "Pamatskola"], educationStages: ["Pirmsskola", "Sākumskola", "Pamatskola"], subjects: ["Iekļaujošā izglītība"], color: "#65885b",
    modules: [{ id: "m4", title: "Iekļaujošas klases pamati", description: "Vajadzību atpazīšana un rīcība.", hours: 12, order: 1, canBeCombined: true }, { id: "m5", title: "Atbalsta komandas sadarbība", description: "Gadījumu analīze.", hours: 12, order: 2, canBeCombined: true }],
    sessions: [s("s3", "c2", "Iekļaujošas klases pamati", "2026-07-08T10:00:00+03:00", "2026-07-08T14:00:00+03:00", "Ventspils Tehnoloģiju vidusskola, aktu zāle", "Hibrīds", 30, "Agnese Ziediņa", ["Pirmsskola", "Sākumskola", "Pamatskola"], "m4")],
  },
  {
    id: "c3", title: "AI rīki pedagoga ikdienā", description: "Īss un intensīvs modulis par mākslīgā intelekta izmantošanu stundu plānošanā, materiālu veidošanā un administratīvā darba atvieglošanā.", type: "Modulis", totalHours: 8, minimumHours: 8,
    provider: providers[1], instructor: "Sandra Ozola", status: "Publicēts", approvalRequired: false, capacity: 20, registered: 20, approved: 20,
    targetAudiences: ["Jauktas grupas"], educationStages: ["Sākumskola", "Pamatskola", "Vidusskola"], subjects: ["Digitālās prasmes"], color: "#8b65a5", modules: [],
    sessions: [s("s4", "c3", "AI rīki pedagoga ikdienā", "2026-07-22T13:00:00+03:00", "2026-07-22T17:00:00+03:00", "Digitālais centrs, 1. zāle", "Klātienē", 20, "Sandra Ozola", ["Jauktas grupas"])],
  },
  {
    id: "c4", title: "Vadības komandu līderības darbnīca", description: "Darbnīca skolu vadības komandām par pārmaiņu vadību, komandas uzticēšanos un profesionālām sarunām.", type: "Atsevišķs kurss", totalHours: 12, minimumHours: 12,
    provider: providers[3], instructor: "Andris Siliņš", status: "Plānots", approvalRequired: true, capacity: 18, registered: 11, approved: 8,
    targetAudiences: ["Vadības komandas"], educationStages: ["Vadība"], subjects: ["Vadība un līderība"], color: "#b67835", modules: [],
    sessions: [s("s5", "c4", "Līderības darbnīca", "2026-08-12T09:00:00+03:00", "2026-08-12T15:00:00+03:00", "Ventspils Izglītības pārvalde", "Klātienē", 18, "Andris Siliņš", ["Vadības komandas"])],
  },
  {
    id: "c5", title: "Atbalsta personāla sadarbības modelis", description: "Starpdisciplināras sadarbības modelis skolas atbalsta komandai, ar praktiskiem algoritmiem un dokumentācijas paraugiem.", type: "Atsevišķs kurss", totalHours: 16, minimumHours: 16,
    provider: providers[0], instructor: "Agnese Ziediņa", status: "Publicēts", approvalRequired: true, capacity: 24, registered: 14, approved: 12,
    targetAudiences: ["Atbalsta personāls"], educationStages: ["Atbalsta personāls"], subjects: ["Atbalsta personāls", "Iekļaujošā izglītība"], color: "#bc5967", modules: [],
    sessions: [s("s6", "c5", "Sadarbības modelis praksē", "2026-08-19T10:00:00+03:00", "2026-08-19T16:00:00+03:00", "Ventspils Krišjaņa Valdemāra pamatskola", "Klātienē", 24, "Agnese Ziediņa", ["Atbalsta personāls"])],
  },
  {
    id: "c6", title: "Formatīvā vērtēšana matemātikā", description: "Praktiski paņēmieni skolēnu domāšanas izzināšanai un efektīvai atgriezeniskajai saitei matemātikas stundās.", type: "Atsevišķs kurss", totalHours: 12, minimumHours: 12,
    provider: providers[2], instructor: "Juris Vētra", status: "Publicēts", approvalRequired: false, capacity: 26, registered: 13, approved: 13,
    targetAudiences: ["Sākumskola", "Pamatskola"], educationStages: ["Sākumskola", "Pamatskola"], subjects: ["Matemātika"], color: "#357f78", modules: [],
    sessions: [s("s7", "c6", "Formatīvā vērtēšana matemātikā", "2026-09-09T10:00:00+03:00", "2026-09-09T16:00:00+03:00", "Ventspils Centra sākumskola", "Hibrīds", 26, "Juris Vētra", ["Sākumskola", "Pamatskola"])],
  },
];

export const initialRegistrations: Registration[] = [
  { id: "r1", courseId: "c1", userId: "u-teacher", status: "Apstiprināts", registeredAt: "2026-06-10" },
  { id: "r2", courseId: "c2", userId: "u-teacher", status: "Pabeigts", registeredAt: "2026-04-12", attended: true, hoursCounted: 24 },
  { id: "r3", courseId: "c4", userId: "u-4", status: "Gaida apstiprinājumu", registeredAt: "2026-06-28" },
  { id: "r4", courseId: "c1", userId: "u-5", status: "Gaida apstiprinājumu", registeredAt: "2026-06-29" },
  { id: "r5", courseId: "c5", userId: "u-6", status: "Gaida apstiprinājumu", registeredAt: "2026-06-30" },
  { id: "r6", courseId: "c3", userId: "u-7", status: "Apstiprināts", registeredAt: "2026-06-15" },
];

export const initialConflicts: Conflict[] = [
  { id: "cf1", type: "Mērķauditorija", severity: "Augsta", sessionId: "s1", relatedSessionId: "s3", description: "Sākumskolas un pamatskolas pedagogiem vienlaikus plānotas divas nodarbības.", resolved: false },
  { id: "cf2", type: "Vadītājs", severity: "Augsta", sessionId: "s2", relatedSessionId: "s4", description: "Kursu vadītājai Sandrai Ozolai daļēji pārklājas nodarbību sagatavošanas laiks.", resolved: true },
  { id: "cf3", type: "Telpa", severity: "Vidēja", sessionId: "s1", relatedSessionId: "s4", description: "Digitālā centra 2. zāle rezervēta citam pasākumam.", resolved: false },
];
