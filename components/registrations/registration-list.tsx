"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Download, Plus, Search, X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form-controls";
import { downloadCsv, formatDate } from "@/lib/utils";

export function RegistrationList() {
  const { registrations, courses, teachers, register, updateRegistration } = useApp();
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [teacherId, setTeacherId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const activeTeachers = teachers.filter((teacher) => teacher.isActive !== false);
  const availableCourses = courses.filter((course) => !["Pabeigts", "Atcelts"].includes(course.status));
  const normalizedQuery = query.trim().toLocaleLowerCase("lv");

  const visible = useMemo(() => registrations.filter((registration) => {
    const teacher = teachers.find((item) => item.id === registration.userId);
    const course = courses.find((item) => item.id === registration.courseId);
    return !normalizedQuery || [
      teacher?.fullName,
      teacher?.email,
      ...(teacher?.institutions ?? [teacher?.institution]),
      course?.title,
      registration.status,
    ].some((value) => value?.toLocaleLowerCase("lv").includes(normalizedQuery));
  }), [courses, normalizedQuery, registrations, teachers]);

  const createRegistration = async () => {
    const selectedTeacherId = teacherId || activeTeachers[0]?.id;
    const selectedCourseId = courseId || availableCourses[0]?.id;
    if (!selectedTeacherId || !selectedCourseId) return setError("Izvēlieties pedagogu un kursu");
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await register(selectedCourseId, selectedTeacherId);
      setMessage("Pieteikums izveidots.");
      setFormOpen(false);
      setTeacherId("");
      setCourseId("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās izveidot pieteikumu");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id: string, status: Parameters<typeof updateRegistration>[1]) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateRegistration(id, status);
      setMessage("Pieteikuma statuss atjaunināts.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās atjaunināt pieteikumu");
    } finally {
      setSaving(false);
    }
  };

  const exportRows = visible.map((registration) => {
    const teacher = teachers.find((item) => item.id === registration.userId);
    const course = courses.find((item) => item.id === registration.courseId);
    return {
      Pedagogs: teacher?.fullName,
      "E-pasts": teacher?.email,
      Iestādes: teacher?.institutions?.join(", ") ?? teacher?.institution,
      Kurss: course?.title,
      Pieteikts: formatDate(registration.registeredAt),
      Statuss: registration.status,
    };
  });

  return <div>
    <PageHeader
      eyebrow="Dalībnieku pārvaldība"
      title="Pieteikumi"
      description="Izskatiet pedagogu pieteikumus un pārvaldiet dalības statusus."
      action={<div className="flex gap-2">
        <Button variant="outline" onClick={() => downloadCsv("pieteikumi.csv", exportRows)}><Download size={16} /> Eksportēt CSV</Button>
        <Button onClick={() => setFormOpen((value) => !value)}><Plus size={16} /> Pievienot pieteikumu</Button>
      </div>}
    />

    {message && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
    {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

    {formOpen && <Card className="mb-4">
      <CardContent className="grid gap-3 p-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <label className="grid gap-1.5 text-sm font-medium">Pedagogs<Select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">Izvēlieties pedagogu</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName} · {teacher.email}</option>)}</Select></label>
        <label className="grid gap-1.5 text-sm font-medium">Kurss<Select value={courseId} onChange={(event) => setCourseId(event.target.value)}><option value="">Izvēlieties kursu</option>{availableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</Select></label>
        <Button onClick={createRegistration} disabled={saving || !activeTeachers.length || !availableCourses.length}>{saving ? "Saglabā…" : "Pievienot"}</Button>
      </CardContent>
    </Card>}

    <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {["Gaida apstiprinājumu", "Apstiprināts", "Gaidīšanas rindā", "Pabeigts"].map((status) => <Card key={status} className="p-4"><div className="text-xs font-medium text-slate-500">{status}</div><div className="mt-1 text-2xl font-bold">{registrations.filter((registration) => registration.status === status).length}</div></Card>)}
    </div>

    <Card className="overflow-hidden">
      <div className="border-b p-4"><div className="relative max-w-sm"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Meklēt pedagogu vai kursu…" /></div></div>
      <DataTable headers={["Pedagogs", "Iestādes", "Kurss", "Pieteikts", "Statuss", "Darbības"]}>
        {visible.map((registration) => {
          const teacher = teachers.find((item) => item.id === registration.userId);
          const course = courses.find((item) => item.id === registration.courseId);
          const awaitingDecision = ["Gaida apstiprinājumu", "Gaidīšanas rindā"].includes(registration.status);
          return <tr key={registration.id}>
            <Td><div className="font-semibold text-ink">{teacher?.fullName}</div><div className="text-xs text-slate-400">{teacher?.email}</div></Td>
            <Td>{teacher?.institutions?.join(", ") ?? teacher?.institution}</Td>
            <Td><div className="max-w-xs font-medium text-ink">{course?.title}</div><div className="text-xs text-slate-400">{course?.totalHours} h</div></Td>
            <Td>{formatDate(registration.registeredAt)}</Td>
            <Td><Badge>{registration.status}</Badge></Td>
            <Td><div className="flex flex-wrap gap-1">
              {awaitingDecision && <Button size="sm" disabled={saving} onClick={() => changeStatus(registration.id, "Apstiprināts")}><Check size={14} /> Apstiprināt</Button>}
              {awaitingDecision && <Button variant="ghost" size="icon" disabled={saving} onClick={() => changeStatus(registration.id, "Noraidīts")} aria-label="Noraidīt pieteikumu"><X size={16} className="text-red-600" /></Button>}
              {registration.status === "Apstiprināts" && <Button variant="ghost" size="sm" disabled={saving} onClick={() => changeStatus(registration.id, "Atcelts")}>Atcelt</Button>}
              {course && <Link href={`/courses/${course.id}`}><Button size="sm" variant="ghost">Skatīt</Button></Link>}
            </div></Td>
          </tr>;
        })}
      </DataTable>
      {!visible.length && <div className="border-t p-10 text-center text-sm text-slate-500">Neviens pieteikums neatbilst meklējumam.</div>}
    </Card>
  </div>;
}
