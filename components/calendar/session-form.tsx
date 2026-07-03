"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Save, Trash2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form-controls";
import type { CourseSession, SessionFormat } from "@/types";

function localDateTime(date: Date) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function SessionForm({ id }: { id?: string }) {
  const router = useRouter();
  const { courses, addSession, updateSession, deleteSession } = useApp();
  const existing = useMemo(() => courses.flatMap((course) => course.sessions.map((session) => ({ session, course }))).find((item) => item.session.id === id), [courses, id]);
  const availableCourses = useMemo(
    () => courses.filter((course) => !["Pabeigts", "Atcelts"].includes(course.status) || course.id === existing?.course.id),
    [courses, existing],
  );
  const initialStart = useMemo(() => {
    const date = new Date();
    date.setHours(9, 0, 0, 0);
    return localDateTime(date);
  }, []);
  const initialEnd = useMemo(() => {
    const date = new Date();
    date.setHours(11, 0, 0, 0);
    return localDateTime(date);
  }, []);
  const [courseId, setCourseId] = useState(availableCourses[0]?.id ?? "");
  const selectedCourse = availableCourses.find((course) => course.id === courseId) ?? availableCourses[0];
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [format, setFormat] = useState<SessionFormat>("Klātienē");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<CourseSession["status"]>("Plānots");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!existing) return;
    setCourseId(existing.course.id);
    setTitle(existing.session.title);
    setStart(localDateTime(new Date(existing.session.start)));
    setEnd(localDateTime(new Date(existing.session.end)));
    setFormat(existing.session.format);
    setLocation(existing.session.location);
    setStatus(existing.session.status);
  }, [existing]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCourse) return setError("Izvēlieties kursu");
    if (new Date(end) <= new Date(start)) return setError("Beigu laikam jābūt vēlākam par sākuma laiku");
    if (title.trim().length < 3 || location.trim().length < 2) return setError("Aizpildiet norises nosaukumu un vietu");

    const session: CourseSession = {
      id: existing?.session.id ?? crypto.randomUUID(),
      courseId: selectedCourse.id,
      title: title.trim(),
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      location: location.trim(),
      format,
      capacity: selectedCourse.capacity,
      instructor: selectedCourse.instructor,
      targetAudiences: selectedCourse.targetAudiences,
      status,
    };
    setSaving(true);
    setError("");
    try {
      if (existing) await updateSession(session, selectedCourse.title);
      else await addSession(session, selectedCourse.title);
      router.push("/calendar");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās saglabāt norisi");
      setSaving(false);
    }
  };
  const removeSession = async () => {
    if (!existing || !window.confirm(`Vai neatgriezeniski dzēst norisi “${existing.session.title}”?`)) return;
    setSaving(true);
    setError("");
    try {
      await deleteSession(existing.session.id);
      router.push("/calendar");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās dzēst norisi");
      setSaving(false);
    }
  };

  return <form onSubmit={submit}>
    <button type="button" onClick={() => router.back()} className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16} /> Atpakaļ</button>
    <PageHeader eyebrow="Vienotais plāns" title={existing ? "Rediģēt norisi" : "Pievienot norisi kalendāram"} description="Izvēlieties kursu, datumu, laiku un norises vietu." action={<div className="flex gap-2">{existing && <Button type="button" variant="outline" onClick={removeSession} disabled={saving}><Trash2 size={16} className="text-red-500" /> Dzēst</Button>}<Button type="submit" disabled={saving || !selectedCourse}><Save size={17} /> {saving ? "Saglabā…" : "Saglabāt norisi"}</Button></div>} />
    {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <Card>
        <CardHeader><CardTitle>Norises informācija</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Kurss" className="md:col-span-2"><Select value={courseId} onChange={(event) => { setCourseId(event.target.value); setTitle(""); }} required><option value="">Izvēlieties kursu</option>{availableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</Select></Field>
          <Field label="Norises nosaukums" className="md:col-span-2"><Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={selectedCourse?.title ?? "Nodarbības nosaukums"} required /></Field>
          <Field label="Sākums"><Input type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} required /></Field>
          <Field label="Beigas"><Input type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} required /></Field>
          <Field label="Formāts"><Select value={format} onChange={(event) => setFormat(event.target.value as SessionFormat)}><option>Klātienē</option><option>Tiešsaistē</option><option>Hibrīds</option></Select></Field>
          <Field label={format === "Tiešsaistē" ? "Tiešsaistes saite" : "Norises vieta"}><Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder={format === "Tiešsaistē" ? "https://…" : "Adrese vai telpa"} required /></Field>
          {existing && <Field label="Statuss"><Select value={status} onChange={(event) => setStatus(event.target.value as CourseSession["status"])}><option>Plānots</option><option>Apstiprināts</option><option>Pabeigts</option><option>Atcelts</option></Select></Field>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Kopsavilkums</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary-50 text-primary"><CalendarPlus /></div>
          <div><div className="text-xs text-slate-400">Kursu vadītājs</div><div className="font-semibold">{selectedCourse?.instructor || "—"}</div></div>
          <div><div className="text-xs text-slate-400">Vietu skaits</div><div className="font-semibold">{selectedCourse?.capacity ?? "—"}</div></div>
          <div><div className="text-xs text-slate-400">Mērķauditorija</div><div className="font-semibold">{selectedCourse?.targetAudiences.join(", ") || "—"}</div></div>
        </CardContent>
      </Card>
    </div>
  </form>;
}
