"use client";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, Clock3, Gauge, UsersRound } from "lucide-react";
import { useApp } from "./app-provider";
import { StatCard } from "./stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { formatDate } from "@/lib/utils";
import { availableSeats } from "@/lib/analytics";

export function Dashboard() {
  const { role, user, courses, registrations, conflicts } = useApp();
  if (role === "pedagogs") return <TeacherDashboard />;
  if (role === "kursu_vaditajs") return <InstructorDashboard />;
  const sessions = courses.flatMap((x) => x.sessions);
  const now = new Date();
  const currentMonth = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Europe/Riga" }).format(now);
  const currentMonthSessions = sessions.filter((session) => session.start.startsWith(currentMonth));
  const currentMonthHours = currentMonthSessions.reduce((sum, session) => sum + Math.max(0, (new Date(session.end).getTime() - new Date(session.start).getTime()) / 3_600_000), 0);
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mai", "Jūn", "Jūl", "Aug", "Sep", "Okt", "Nov", "Dec"];
  const trend = monthNames.map((month, index) => ({
    m: month,
    stundas: sessions
      .filter((session) => new Date(session.end) <= now && new Date(session.start).getFullYear() === now.getFullYear() && new Date(session.start).getMonth() === index)
      .reduce((sum, session) => sum + Math.max(0, (new Date(session.end).getTime() - new Date(session.start).getTime()) / 3_600_000), 0),
  }));
  const upcomingSessions = sessions.filter((session) => new Date(session.start) >= now).sort((a, b) => a.start.localeCompare(b.start));
  const pendingCount = registrations.filter((item) => item.status === "Gaida apstiprinājumu").length;
  const activeConflictCount = conflicts.filter((item) => !item.resolved).length;
  const currentDate = new Intl.DateTimeFormat("lv-LV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Riga",
  }).format(new Date());
  const currentDateLabel = currentDate.charAt(0).toUpperCase() + currentDate.slice(1);
  return <div>
    <div className="mb-6"><div className="text-xs font-bold uppercase tracking-[.14em] text-primary">{currentDateLabel}</div><h1 className="mt-1 text-2xl font-bold md:text-[28px]">Labdien, {user.fullName.split(" ")[0]}!</h1><p className="mt-1 text-sm text-slate-500">Te ir svarīgākais par profesionālās pilnveides norisi pilsētā.</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Publicētie kursi" value={courses.filter((x) => x.status === "Publicēts").length} note={`${courses.length} kursi kopā`} icon={BookOpen} />
      <StatCard label="Norises šomēnes" value={currentMonthSessions.length} note={`${currentMonthHours.toLocaleString("lv-LV")} plānotās stundas`} icon={CalendarDays} tone="green" />
      <StatCard label="Gaida apstiprinājumu" value={pendingCount} note={pendingCount ? "Nepieciešama jūsu darbība" : "Nav neizskatītu pieteikumu"} icon={Clock3} tone="amber" />
      <StatCard label="Aktīvie konflikti" value={activeConflictCount} note={activeConflictCount ? `${conflicts.filter((x) => x.severity === "Augsta" && !x.resolved).length} ar augstu prioritāti` : "Konflikti nav atrasti"} icon={AlertTriangle} tone="red" />
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
      <Card><CardHeader><div><CardTitle>Novadītās mācību stundas</CardTitle><p className="mt-1 text-xs text-slate-500">{now.getFullYear()}. gada faktiskā dinamika</p></div><Badge>No norisēm</Badge></CardHeader><CardContent className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ left: -20, right: 10 }}><defs><linearGradient id="fillBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2d72a8" stopOpacity={.28} /><stop offset="100%" stopColor="#2d72a8" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf2" /><XAxis dataKey="m" axisLine={false} tickLine={false} fontSize={12} /><YAxis axisLine={false} tickLine={false} fontSize={12} /><Tooltip /><Area type="monotone" dataKey="stundas" stroke="#2d72a8" strokeWidth={2.5} fill="url(#fillBlue)" /></AreaChart></ResponsiveContainer></CardContent></Card>
      <Card><CardHeader><CardTitle>Tuvākās norises</CardTitle><Link href="/calendar" className="text-xs font-semibold text-primary">Skatīt kalendāru</Link></CardHeader><CardContent className="space-y-4">{upcomingSessions.slice(0, 4).map((s) => <div key={s.id} className="flex gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary-50 text-center text-xs font-bold text-primary"><span>{new Date(s.start).getDate()}<small className="block text-[9px] uppercase">{new Intl.DateTimeFormat("lv-LV", { month: "short" }).format(new Date(s.start))}</small></span></div><div className="min-w-0"><div className="truncate text-sm font-semibold">{s.title}</div><div className="mt-1 text-xs text-slate-500">{new Date(s.start).toLocaleTimeString("lv-LV", { hour: "2-digit", minute: "2-digit" })} · {s.location}</div></div></div>)}{!upcomingSessions.length && <p className="py-6 text-center text-sm text-slate-500">Tuvāko norišu nav.</p>}</CardContent></Card>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Kursu aizpildījums</CardTitle><Link href="/analytics" className="text-xs font-semibold text-primary">Detalizēts skats</Link></CardHeader><CardContent className="space-y-4">{courses.slice(0, 4).map((c) => <div key={c.id}><div className="mb-1.5 flex justify-between gap-4 text-sm"><span className="truncate font-medium">{c.title}</span><span className="shrink-0 text-slate-500">{c.approved}/{c.capacity}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, c.approved / c.capacity * 100)}%` }} /></div></div>)}</CardContent></Card>
      <Card><CardHeader><CardTitle>Nepieciešama uzmanība</CardTitle></CardHeader><CardContent className="space-y-3"><Link href="/conflicts" className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50/60 p-3"><AlertTriangle className="text-red-600" size={19} /><div className="flex-1"><div className="text-sm font-semibold">{activeConflictCount} neatrisināti konflikti</div><div className="text-xs text-slate-500">{activeConflictCount ? conflicts.find((item) => !item.resolved)?.description : "Plānošanas konflikti nav atrasti"}</div></div><ArrowRight size={16} /></Link><Link href="/registrations" className="flex items-center gap-3 rounded-lg border border-amber-100 bg-amber-50/60 p-3"><Clock3 className="text-amber-600" size={19} /><div className="flex-1"><div className="text-sm font-semibold">{pendingCount} pieteikumi gaida lēmumu</div><div className="text-xs text-slate-500">{pendingCount ? "Atveriet pieteikumu sarakstu lēmuma pieņemšanai" : "Visi pieteikumi ir izskatīti"}</div></div><ArrowRight size={16} /></Link></CardContent></Card>
    </div>
  </div>;
}
function TeacherDashboard() {
  const { user, teachers, courses, registrations, settings } = useApp();
  const databaseTeacher = teachers.find((teacher) => teacher.email.toLocaleLowerCase("lv-LV") === user.email.toLocaleLowerCase("lv-LV"));
  const completedHours = databaseTeacher?.completedHours ?? 0;
  const mine = registrations.filter((x) => x.userId === databaseTeacher?.id);
  const myCourses = mine.map((r) => ({ r, c: courses.find((x) => x.id === r.courseId)! })).filter((x) => x.c);
  return <div><div className="mb-6"><div className="text-xs font-bold uppercase tracking-[.14em] text-primary">Mans mācību ceļš</div><h1 className="mt-1 text-2xl font-bold">Sveika, {user.fullName.split(" ")[0]}!</h1><p className="mt-1 text-sm text-slate-500">Turpini profesionālo izaugsmi — līdz gada minimumam atlikušas {Math.max(0, settings.annualMinimum - completedHours)} stundas.</p></div>
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Pabeigtās stundas" value={`${completedHours} h`} note={`No ${settings.annualMinimum} h gada minimuma`} icon={CheckCircle2} tone="green" /><StatCard label="Tuvākie kursi" value={myCourses.filter((x) => x.r.status === "Apstiprināts").length} note="Apstiprinātās dalības" icon={CalendarDays} /><StatCard label="Pieteikumu statuss" value={mine.length} note="Visi pieteikumi vienuviet" icon={Gauge} tone="amber" /></div>
    <Card className="mt-5 overflow-hidden"><div className="grid md:grid-cols-[1fr_240px]"><div className="p-6"><div className="text-sm font-semibold">Obligātais profesionālās pilnveides minimums</div><div className="mt-4 flex items-end justify-between"><span className="text-3xl font-bold">{completedHours} <small className="text-base font-medium text-slate-400">/ {settings.annualMinimum} h</small></span><span className="text-sm font-semibold text-primary">{Math.round(completedHours / settings.annualMinimum * 100)}%</span></div><div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, completedHours / settings.annualMinimum * 100)}%` }} /></div></div><div className="flex items-center justify-center bg-primary-50 p-6"><Link href="/courses"><Button>Atrast piemērotu kursu <ArrowRight size={16} /></Button></Link></div></div></Card>
    <div className="mt-5 grid gap-5 lg:grid-cols-2"><Card><CardHeader><CardTitle>Mani tuvākie kursi</CardTitle></CardHeader><CardContent className="space-y-3">{myCourses.map(({ r, c }) => <Link href={`/courses/${c.id}`} key={r.id} className="block rounded-lg border p-4 hover:border-primary/40"><div className="flex justify-between gap-3"><div className="font-semibold">{c.title}</div><Badge>{r.status}</Badge></div><div className="mt-2 text-xs text-slate-500">{c.sessions[0] ? formatDate(c.sessions[0].start, true) : "Datums tiks precizēts"}</div></Link>)}</CardContent></Card><Card><CardHeader><CardTitle>Ieteikts tieši jums</CardTitle></CardHeader><CardContent className="space-y-3">{courses.filter((c) => c.subjects.includes("Matemātika") || c.educationStages.includes(user.educationStage)).slice(-2).map((c) => <Link href={`/courses/${c.id}`} key={c.id} className="flex gap-3 rounded-lg border p-4"><div className="h-12 w-1 rounded-full" style={{ background: c.color }} /><div><div className="font-semibold">{c.title}</div><div className="mt-1 text-xs text-slate-500">{c.totalHours} h · {availableSeats(c)} brīvas vietas</div></div></Link>)}</CardContent></Card></div>
  </div>;
}
function InstructorDashboard() {
  const { user, courses, registrations, attendanceRecords } = useApp();
  const assigned = courses.filter((x) => x.instructor === user.fullName);
  const now = new Date();
  const assignedSessions = assigned.flatMap((course) => course.sessions.map((session) => ({ course, session })));
  const attendanceTasks = assignedSessions.filter(({ course, session }) =>
    new Date(session.end) < now
    && registrations.some((registration) => registration.courseId === course.id
      && ["Apstiprināts", "Pabeigts"].includes(registration.status)
      && !attendanceRecords.some((attendance) => attendance.sessionId === session.id && attendance.userId === registration.userId)),
  ).length;
  const upcoming = assignedSessions.filter(({ session }) => new Date(session.start) >= now).sort((a, b) => a.session.start.localeCompare(b.session.start));
  return <div><div className="mb-6"><div className="text-xs font-bold uppercase tracking-[.14em] text-primary">Kursu vadītāja darba vide</div><h1 className="mt-1 text-2xl font-bold">Labdien, {user.fullName.split(" ")[0]}!</h1><p className="mt-1 text-sm text-slate-500">Jūsu vadītie kursi, dalībnieki un tuvākie darbi.</p></div><div className="grid gap-4 sm:grid-cols-3"><StatCard label="Piešķirtie kursi" value={assigned.length} note={`${assigned.filter((course) => !["Pabeigts", "Atcelts"].includes(course.status)).length} aktīvi`} icon={BookOpen} /><StatCard label="Dalībnieki" value={assigned.reduce((s, x) => s + x.approved, 0)} note="Apstiprinātie dalībnieki" icon={UsersRound} tone="green" /><StatCard label="Apmeklējuma uzdevumi" value={attendanceTasks} note={attendanceTasks ? "Pabeigtām norisēm trūkst atzīmju" : "Visas atzīmes ir ievadītas"} icon={ClipboardCheck} tone="amber" /></div><Card className="mt-5"><CardHeader><CardTitle>Tuvākās vadītās nodarbības</CardTitle></CardHeader><CardContent className="space-y-3">{upcoming.map(({ course, session }) => <div key={session.id} className="flex flex-col justify-between gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"><div><div className="font-semibold">{session.title}</div><div className="mt-1 text-xs text-slate-500">{formatDate(session.start, true)} · {session.location} · {course.approved} dalībnieki</div></div><Link href="/instructor/participants"><Button variant="outline" size="sm">Dalībnieku saraksts</Button></Link></div>)}{!upcoming.length && <p className="py-8 text-center text-sm text-slate-500">Tuvāko nodarbību nav.</p>}</CardContent></Card></div>;
}
