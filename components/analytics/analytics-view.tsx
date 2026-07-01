"use client";
import { useMemo, useState } from "react";
import { BarChart3, Download, Filter, TrendingUp, UsersRound } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { institutions, stages, subjects, users } from "@/lib/mock-data";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable, Td } from "@/components/ui/table";
import { Select } from "@/components/ui/form-controls";
import { capacityPercentage, demandLevel, remainingHours, workloadLevel } from "@/lib/analytics";
import { downloadCsv, formatDate } from "@/lib/utils";

const tabs = ["Pa kursiem", "Pa pedagogiem", "Pa iestādēm", "Pa priekšmetiem", "Pa posmiem", "Pa mēnešiem", "Pa datumiem", "Pa vadītājiem", "Noslodze", "Konflikti", "Stundu uzskaite", "Pieprasījums", "Vietu aizpildījums", "Pilsētas kopskats"] as const;
const help: Record<typeof tabs[number], string> = {
  "Pa kursiem": "Kursu piedāvājumu, dalībnieku un pieejamo vietu kopsavilkumu.",
  "Pa pedagogiem": "Katra pedagoga dalību, pabeigtās stundas un atlikušo minimumu.",
  "Pa iestādēm": "Iestāžu iesaisti un pedagogu profesionālās pilnveides progresu.",
  "Pa priekšmetiem": "Pieprasījumu un kursu piedāvājuma pārklājumu mācību jomās.",
  "Pa posmiem": "Kursu pieejamību un noslodzi katram izglītības posmam.",
  "Pa mēnešiem": "Mācību gada plāna intensitāti un sezonālos pīķus.",
  "Pa datumiem": "Precīzu nodarbību plānu, vietas un iespējamos konfliktus.",
  "Pa vadītājiem": "Kursu vadītāju noslodzi, auditoriju un tuvākās norises.",
  "Noslodze": "Pārslogotus periodus un resursu sadalījumu.",
  "Konflikti": "Neatrisinātas laika, telpu un mērķauditoriju pārklāšanās.",
  "Stundu uzskaite": "Apstiprinātās mācību stundas un sertifikātu statusu.",
  "Pieprasījums": "Populārākos kursus un jomas, kurās trūkst piedāvājuma.",
  "Vietu aizpildījums": "Kursu kapacitāti, gaidīšanas rindas un brīvās vietas.",
  "Pilsētas kopskats": "Galvenos pilsētas līmeņa profesionālās pilnveides rādītājus.",
};
export function AnalyticsView() {
  const { courses, registrations, conflicts } = useApp(); const [tab, setTab] = useState<typeof tabs[number]>("Pa kursiem"); const [period, setPeriod] = useState("2026");
  const rows = useMemo(() => makeRows(tab, courses, registrations, conflicts), [tab, courses, registrations, conflicts]);
  return <div><PageHeader eyebrow="Lēmumu atbalsts" title="Skati un analītika" description="Izvēlieties skatījumu, salīdziniet datus un eksportējiet rezultātus turpmākai analīzei." action={<Button variant="outline" onClick={() => downloadCsv(`analitika-${tab}.csv`, rows.data)}><Download size={16} /> Eksportēt CSV</Button>} />
    <div className="scrollbar-thin mb-5 flex gap-1 overflow-x-auto rounded-xl border bg-white p-2">{tabs.map((x) => <button key={x} onClick={() => setTab(x)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${tab === x ? "bg-primary text-white shadow-sm" : "text-slate-500 hover:bg-slate-100"}`}>{x}</button>)}</div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label={rows.stats[0][0]} value={rows.stats[0][1]} note={rows.stats[0][2]} icon={BarChart3} /><StatCard label={rows.stats[1][0]} value={rows.stats[1][1]} note={rows.stats[1][2]} icon={UsersRound} tone="green" /><StatCard label={rows.stats[2][0]} value={rows.stats[2][1]} note={rows.stats[2][2]} icon={TrendingUp} tone="amber" /><StatCard label={rows.stats[3][0]} value={rows.stats[3][1]} note={rows.stats[3][2]} icon={Filter} tone={Number(rows.stats[3][1]) > 0 ? "red" : "blue"} /></div>
    <Card className="mt-5"><CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"><div><div className="text-sm font-semibold">Ko šajā skatā var redzēt</div><p className="mt-1 text-xs text-slate-500">{help[tab]}</p></div><div className="flex gap-2"><Select value={period} onChange={(e) => setPeriod(e.target.value)}><option>2026</option><option>2025</option></Select><Select><option>Visi statusi</option><option>Publicēts</option><option>Plānots</option></Select><Button variant="secondary"><Filter size={15} /> Filtrēt</Button></div></CardContent></Card>
    <Card className="mt-5 overflow-hidden"><div className="border-b p-5"><h2 className="font-semibold">{tab}</h2><p className="mt-1 text-xs text-slate-500">Dati par izvēlēto periodu: {period}. gads</p></div><DataTable headers={rows.headers}>{rows.data.map((row, i) => <tr key={i} className="hover:bg-slate-50">{rows.headers.map((h) => <Td key={h} className={h === rows.headers[0] ? "font-semibold text-ink" : ""}>{h.includes("Status") || h.includes("Līmen") || h.includes("Konflikt") ? <Badge>{String(row[h])}</Badge> : String(row[h] ?? "—")}</Td>)}</tr>)}</DataTable></Card>
  </div>;
}
type AnyCourse = ReturnType<typeof useApp>["courses"]; type AnyReg = ReturnType<typeof useApp>["registrations"]; type AnyConflict = ReturnType<typeof useApp>["conflicts"];
function makeRows(tab: typeof tabs[number], courses: AnyCourse, regs: AnyReg, conflicts: AnyConflict): { headers: string[]; data: Record<string, unknown>[]; stats: [string, string | number, string][] } {
  const defaults: [string, string | number, string][] = [["Kopā", courses.length, "Izvēlētajā periodā"], ["Dalībnieki", 108, "Unikālie pedagogi"], ["Pabeigtās stundas", "1 936 h", "+18% pret iepriekšējo gadu"], ["Konflikti", conflicts.filter(x => !x.resolved).length, "Neatrisināti"]];
  if (tab === "Pa kursiem" || tab === "Vietu aizpildījums" || tab === "Pieprasījums") {
    const data = courses.map(c => ({ Kurss: c.title, Veids: c.type, Stundas: `${c.totalHours} h`, Vadītājs: c.instructor, Pieteikumi: c.registered, Apstiprināti: c.approved, "Brīvas vietas": c.capacity - c.approved, Aizpildījums: `${capacityPercentage(c)}%`, "Pieprasījuma līmenis": demandLevel(capacityPercentage(c)), Statuss: c.status }));
    const headers = tab === "Vietu aizpildījums" ? ["Kurss", "Pieteikumi", "Apstiprināti", "Brīvas vietas", "Aizpildījums", "Statuss"] : tab === "Pieprasījums" ? ["Kurss", "Veids", "Pieteikumi", "Aizpildījums", "Pieprasījuma līmenis"] : ["Kurss", "Veids", "Stundas", "Vadītājs", "Pieteikumi", "Brīvas vietas", "Statuss"];
    return { headers, data, stats: defaults };
  }
  if (tab === "Pa pedagogiem" || tab === "Stundu uzskaite") {
    const data = users.filter(u => u.role === "pedagogs").map(u => ({ Pedagogs: u.fullName, Iestāde: u.institution, Priekšmets: u.subject, Posms: u.educationStage, "Pabeigtās stundas": `${u.completedHours} h`, "Atlikušās stundas": `${remainingHours(u.completedHours)} h`, Statuss: u.completedHours >= 36 ? "Pabeigts" : "Plānots", Sertifikāts: u.completedHours ? "Pieejams" : "Nav" }));
    return { headers: tab === "Stundu uzskaite" ? ["Pedagogs", "Iestāde", "Pabeigtās stundas", "Atlikušās stundas", "Sertifikāts", "Statuss"] : ["Pedagogs", "Iestāde", "Priekšmets", "Posms", "Pabeigtās stundas", "Atlikušās stundas"], data, stats: defaults };
  }
  if (tab === "Pa iestādēm") { const data = institutions.map((x, i) => ({ Iestāde: x, Pedagogi: 18 + i * 3, "Reģistrēti pedagogi": 12 + i * 2, "Pabeigtās stundas": `${280 + i * 34} h`, "Vidēji pedagogam": `${14 + i} h`, "Dalības procents": `${64 + i * 3}%` })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Pa priekšmetiem") { const data = subjects.slice(0, 10).map((x, i) => ({ Priekšmets: x, Kursi: 1 + i % 4, Pedagogi: 8 + i * 2, Pieteikumi: 12 + i * 3, "Pieprasījuma līmenis": i % 3 === 0 ? "Augsts" : i % 3 === 1 ? "Vidējs" : "Zems", "Pabeigtās stundas": `${64 + i * 12} h` })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Pa posmiem") { const data = stages.map((x, i) => ({ "Izglītības posms": x, Kursi: 2 + i, Norises: 4 + i * 2, Pieteikumi: 24 + i * 6, Aizpildījums: `${52 + i * 6}%`, "Pieprasījuma līmenis": i > 3 ? "Augsts" : "Vidējs", Konflikti: i % 3 })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Pa mēnešiem" || tab === "Noslodze") { const data = ["Janvāris", "Februāris", "Marts", "Aprīlis", "Maijs", "Jūnijs", "Jūlijs", "Augusts", "Septembris"].map((x, i) => ({ Mēnesis: x, Kursi: 3 + i % 4, Norises: 6 + i, "Plānotās stundas": `${28 + i * 5} h`, Pieteikumi: 42 + i * 8, "Noslodzes līmenis": workloadLevel(8 + i * 5), Konflikti: i % 4 === 2 ? 2 : 0 })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Pa datumiem") { const data = courses.flatMap(c => c.sessions.map(s => ({ Datums: formatDate(s.start), Laiks: new Date(s.start).toLocaleTimeString("lv-LV", { hour: "2-digit", minute: "2-digit" }), Kurss: c.title, Vadītājs: s.instructor, Vieta: s.location, Dalībnieki: c.approved, Konflikts: conflicts.some(x => !x.resolved && (x.sessionId === s.id || x.relatedSessionId === s.id)) ? "Augsta" : "Nav" }))); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Pa vadītājiem") { const names = [...new Set(courses.map(c => c.instructor))]; const data = names.map((x, i) => ({ "Kursu vadītājs": x, Nodrošinātājs: courses.find(c => c.instructor === x)?.provider, Kursi: courses.filter(c => c.instructor === x).length, Norises: courses.filter(c => c.instructor === x).flatMap(c => c.sessions).length, "Mācību stundas": `${12 + i * 8} h`, Dalībnieki: 19 + i * 14, "Noslodzes līmenis": workloadLevel(12 + i * 8) })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  if (tab === "Konflikti") { const data = conflicts.map(x => ({ Veids: x.type, "Smaguma līmenis": x.severity, Apraksts: x.description, Statuss: x.resolved ? "Atrisināts" : "Neatrisināts" })); return { headers: Object.keys(data[0]), data, stats: defaults }; }
  const data = [{ Rādītājs: "Kursi", Vērtība: courses.length, Izmaiņa: "+12%" }, { Rādītājs: "Norises", Vērtība: courses.flatMap(c => c.sessions).length, Izmaiņa: "+8%" }, { Rādītājs: "Dalībnieki", Vērtība: 108, Izmaiņa: "+16%" }, { Rādītājs: "Pabeigtās stundas", Vērtība: "1 936 h", Izmaiņa: "+18%" }, { Rādītājs: "Iesaistītās iestādes", Vērtība: 8, Izmaiņa: "0%" }];
  return { headers: Object.keys(data[0]), data, stats: defaults };
}
