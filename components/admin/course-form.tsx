"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import type { Course, CourseModule } from "@/types";

const schema = z.object({ title: z.string().min(4, "Ievadiet vismaz 4 rakstzīmes"), description: z.string().min(20, "Aprakstam jābūt vismaz 20 rakstzīmes garam"), type: z.enum(["Pilnais kurss", "Obligātais minimums", "Modulis", "Atsevišķs kurss"]), totalHours: z.coerce.number().min(1), minimumHours: z.coerce.number().min(0), provider: z.string().min(1), instructor: z.string().min(2), capacity: z.coerce.number().min(1), status: z.enum(["Melnraksts", "Plānots", "Publicēts", "Pabeigts", "Atcelts"]), approvalRequired: z.boolean() });
type Values = z.infer<typeof schema>;
export function CourseForm({ id }: { id?: string }) {
  const router = useRouter(); const { courses, addCourse, updateCourse, deleteCourse, referenceData, teachers } = useApp(); const { audiences, providers, stages, subjects } = referenceData; const existing = courses.find((x) => x.id === id);
  const courseLeaders = teachers.filter((teacher) => teacher.isActive !== false && teacher.roles?.includes("Kursu vadītājs"));
  const [modules, setModules] = useState<CourseModule[]>(existing?.modules ?? []); const [targets, setTargets] = useState<string[]>(existing?.targetAudiences ?? ["Jauktas grupas"]); const [selectedStages, setSelectedStages] = useState<string[]>(existing?.educationStages ?? ["Pamatskola"]); const [selectedSubjects, setSelectedSubjects] = useState<string[]>(existing?.subjects ?? ["Digitālās prasmes"]); const [saved, setSaved] = useState(false); const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: existing ? { ...existing } : { title: "", description: "", type: "Atsevišķs kurss", totalHours: 8, minimumHours: 8, provider: providers[0], instructor: "", capacity: 24, status: "Melnraksts", approvalRequired: true } });
  useEffect(() => {
    if (!existing) return;
    reset({
      title: existing.title,
      description: existing.description,
      type: existing.type,
      totalHours: existing.totalHours,
      minimumHours: existing.minimumHours,
      provider: existing.provider,
      instructor: existing.instructor,
      capacity: existing.capacity,
      status: existing.status,
      approvalRequired: existing.approvalRequired,
    });
    setModules(existing.modules);
    setTargets(existing.targetAudiences);
    setSelectedStages(existing.educationStages);
    setSelectedSubjects(existing.subjects);
  }, [existing, reset]);
  const onSubmit = async (v: Values) => {
    const course: Course = { id: existing?.id ?? `c-${Date.now()}`, ...v, registered: existing?.registered ?? 0, approved: existing?.approved ?? 0, targetAudiences: targets, educationStages: selectedStages, subjects: selectedSubjects, modules, sessions: existing?.sessions ?? [], color: existing?.color ?? "#2d72a8" };
    setSaveError("");
    setSaving(true);
    try {
      if (existing) await updateCourse(course); else await addCourse(course);
      setSaved(true);
      setTimeout(() => router.push("/admin/courses"), 600);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Neizdevās saglabāt kursu");
      setSaving(false);
    }
  };
  const removeCourse = async () => {
    if (!existing || !window.confirm(`Vai neatgriezeniski dzēst kursu “${existing.title}”?`)) return;
    setSaving(true);
    setSaveError("");
    try {
      await deleteCourse(existing.id);
      router.push("/admin/courses");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Neizdevās dzēst kursu");
      setSaving(false);
    }
  };
  const tags = (items: string[], value: string[], set: (v: string[]) => void) => <div className="flex flex-wrap gap-2">{items.map((x) => <button type="button" key={x} onClick={() => set(value.includes(x) ? value.filter((v) => v !== x) : [...value, x])} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${value.includes(x) ? "border-primary bg-primary-50 text-primary" : "bg-white text-slate-500 hover:bg-slate-50"}`}>{x}</button>)}</div>;
  return <form onSubmit={handleSubmit(onSubmit)}><button type="button" onClick={() => router.back()} className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16} /> Atpakaļ</button><PageHeader eyebrow="Kursu plānošana" title={existing ? "Rediģēt kursu" : "Izveidot jaunu kursu"} description="Norādiet kursa pamatinformāciju, auditoriju un mācību saturu." action={<div className="flex gap-2">{existing && <Button type="button" variant="outline" onClick={removeCourse} disabled={saving}><Trash2 size={16} className="text-red-500" /> Dzēst</Button>}<Button type="submit" disabled={saving}><Save size={17} /> {saved ? "Saglabāts!" : saving ? "Saglabā…" : "Saglabāt kursu"}</Button></div>} />{saveError && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{saveError}</div>}
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]"><div className="space-y-5"><Card><CardHeader><CardTitle>Pamatinformācija</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><Field label="Kursa nosaukums" error={errors.title?.message} className="md:col-span-2"><Input {...register("title")} placeholder="Piemēram, Mācīšanās stratēģijas…" /></Field><Field label="Apraksts" error={errors.description?.message} className="md:col-span-2"><Textarea {...register("description")} /></Field><Field label="Kursa veids" error={errors.type?.message}><Select {...register("type")}><option>Pilnais kurss</option><option>Obligātais minimums</option><option>Modulis</option><option>Atsevišķs kurss</option></Select></Field><Field label="Statuss" error={errors.status?.message}><Select {...register("status")}><option>Melnraksts</option><option>Plānots</option><option>Publicēts</option><option>Pabeigts</option><option>Atcelts</option></Select></Field><Field label="Kopējais stundu skaits" error={errors.totalHours?.message}><Input type="number" min="1" {...register("totalHours")} /></Field><Field label="Obligātais minimums" error={errors.minimumHours?.message}><Input type="number" min="0" {...register("minimumHours")} /></Field></CardContent></Card>
      <Card><CardHeader><CardTitle>Organizēšana</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><Field label="Nodrošinātājs" error={errors.provider?.message}><Select {...register("provider")}>{providers.map((x) => <option key={x}>{x}</option>)}</Select></Field><Field label="Kursu vadītājs" error={errors.instructor?.message}><Select {...register("instructor")}><option value="">Izvēlieties reģistrētu kursu vadītāju</option>{existing?.instructor && !courseLeaders.some((teacher) => teacher.fullName === existing.instructor) && <option value={existing.instructor} disabled>{existing.instructor} — nav reģistrēts</option>}{courseLeaders.map((teacher) => <option key={teacher.id} value={teacher.fullName}>{teacher.fullName} · {teacher.email}</option>)}</Select>{!courseLeaders.length && <p className="mt-1 text-xs text-amber-700">Vispirms sadaļā “Pedagogi” pievienojiet personai lomu “Kursu vadītājs”.</p>}</Field><Field label="Vietu skaits" error={errors.capacity?.message}><Input type="number" min="1" {...register("capacity")} /></Field><label className="flex items-center gap-3 self-end rounded-lg border p-3 text-sm font-medium"><input type="checkbox" {...register("approvalRequired")} className="h-4 w-4 accent-primary" /> Vajadzīgs apstiprinājums</label></CardContent></Card>
      <Card><CardHeader><div><CardTitle>Moduļi</CardTitle><p className="mt-1 text-xs text-slate-500">Moduļu stundas kopā: {modules.reduce((s, x) => s + x.hours, 0)} h</p></div><Button type="button" variant="outline" size="sm" onClick={() => setModules([...modules, { id: crypto.randomUUID(), title: "Jauns modulis", description: "", hours: 4, order: modules.length + 1, canBeCombined: false }])}><Plus size={15} /> Pievienot</Button></CardHeader><CardContent className="space-y-3">{modules.length ? modules.map((m, i) => <div key={m.id} className="grid gap-3 rounded-lg border p-4 md:grid-cols-[1fr_100px_auto]"><Input value={m.title} onChange={(e) => setModules(modules.map((x) => x.id === m.id ? { ...x, title: e.target.value } : x))} /><Input type="number" value={m.hours} onChange={(e) => setModules(modules.map((x) => x.id === m.id ? { ...x, hours: Number(e.target.value) } : x))} /><Button type="button" variant="ghost" size="icon" onClick={() => setModules(modules.filter((x) => x.id !== m.id))}><Trash2 size={16} className="text-red-500" /></Button><label className="flex items-center gap-2 text-xs text-slate-600 md:col-span-3"><input type="checkbox" checked={m.canBeCombined} onChange={(e) => setModules(modules.map((x) => x.id === m.id ? { ...x, canBeCombined: e.target.checked } : x))} /> Moduli var kombinēt ar citiem kursiem</label></div>) : <div className="rounded-lg border border-dashed py-8 text-center text-sm text-slate-500">Šim kursam moduļi nav pievienoti.</div>}</CardContent></Card></div>
      <div className="space-y-5"><Card><CardHeader><CardTitle>Mērķauditorijas</CardTitle></CardHeader><CardContent>{tags(audiences, targets, setTargets)}</CardContent></Card><Card><CardHeader><CardTitle>Izglītības posmi</CardTitle></CardHeader><CardContent>{tags(stages, selectedStages, setSelectedStages)}</CardContent></Card><Card><CardHeader><CardTitle>Mācību priekšmeti</CardTitle></CardHeader><CardContent>{tags(subjects, selectedSubjects, setSelectedSubjects)}</CardContent></Card></div></div>
  </form>;
}
