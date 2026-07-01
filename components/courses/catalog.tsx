"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, LayoutGrid, List, ListPlus, Plus, Search } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { CourseCard } from "./course-card";
import { Input, Select } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";

export function Catalog() {
  const { courses, role, referenceData } = useApp(); const { providers, stages, subjects } = referenceData; const [search, setSearch] = useState(""); const [type, setType] = useState(""); const [stage, setStage] = useState(""); const [subject, setSubject] = useState(""); const [provider, setProvider] = useState(""); const [available, setAvailable] = useState(false);
  const filtered = useMemo(() => courses.filter((c) => (!search || `${c.title} ${c.description}`.toLowerCase().includes(search.toLowerCase())) && (!type || c.type === type) && (!stage || c.educationStages.includes(stage)) && (!subject || c.subjects.includes(subject)) && (!provider || c.provider === provider) && (!available || c.approved < c.capacity)), [courses, search, type, stage, subject, provider, available]);
  const reset = () => { setSearch(""); setType(""); setStage(""); setSubject(""); setProvider(""); setAvailable(false); };
  return <div><PageHeader eyebrow="Mācību iespējas" title="Kursu katalogs" description="Atrodiet profesionālās pilnveides kursus pēc tēmas, izglītības posma, norises laika un formāta." action={role === "administrators" ? <div className="flex flex-wrap gap-2"><Link href="/settings/references"><Button variant="outline"><ListPlus size={17} /> Pārvaldīt sarakstus</Button></Link><Link href="/admin/courses/new"><Button><Plus size={17} /> Jauns kurss</Button></Link></div> : undefined} />
    <div className="rounded-xl border bg-white p-4 shadow-card">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]"><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={18} /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Meklēt pēc nosaukuma…" className="pl-10" /></div><Select value={type} onChange={(e) => setType(e.target.value)}><option value="">Visi kursu veidi</option>{["Pilnais kurss", "Obligātais minimums", "Modulis", "Atsevišķs kurss"].map((x) => <option key={x}>{x}</option>)}</Select><Select value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Visi izglītības posmi</option>{stages.map((x) => <option key={x}>{x}</option>)}</Select><Select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Visi mācību priekšmeti</option>{subjects.map((x) => <option key={x}>{x}</option>)}</Select><Select value={provider} onChange={(e) => setProvider(e.target.value)}><option value="">Visi nodrošinātāji</option>{providers.map((x) => <option key={x}>{x}</option>)}</Select></div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><label className="flex items-center gap-2 text-xs font-medium text-slate-600"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="h-4 w-4 rounded accent-primary" /> Tikai ar brīvām vietām</label><button onClick={reset} className="text-xs font-semibold text-primary">Notīrīt filtrus</button></div>
    </div>
    <div className="my-5 flex items-center justify-between"><div className="text-sm text-slate-500">Atrasti <b className="text-ink">{filtered.length}</b> kursi</div><div className="flex rounded-lg border bg-white p-1"><button className="rounded-md bg-slate-100 p-1.5 text-primary"><LayoutGrid size={17} /></button><button className="p-1.5 text-slate-400"><List size={17} /></button></div></div>
    {filtered.length ? <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{filtered.map((c) => <CourseCard key={c.id} course={c} />)}</div> : <div className="rounded-xl border border-dashed bg-white py-16 text-center"><Filter className="mx-auto text-slate-300" size={36} /><h3 className="mt-3 font-semibold">Neviens kurss neatbilst filtriem</h3><p className="mt-1 text-sm text-slate-500">Pamēģiniet mainīt vai notīrīt izvēlētos filtrus.</p><Button className="mt-4" variant="outline" onClick={reset}>Notīrīt filtrus</Button></div>}
  </div>;
}
