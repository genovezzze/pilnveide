"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, Download, UsersRound } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/form-controls";
import { DataTable, Td } from "@/components/ui/table";
import { downloadCsv } from "@/lib/utils";

export function ParticipantsView() {
  const { user, role, courses, registrations, teachers, attendanceRecords } = useApp();
  const [courseId, setCourseId] = useState("");
  const availableCourses = role === "administrators"
    ? courses
    : courses.filter((course) => course.instructor === user.fullName);
  const course = availableCourses.find((item) => item.id === courseId) ?? availableCourses[0];
  const participants = registrations
    .filter((registration) => registration.courseId === course?.id && !["Atcelts", "Noraidīts"].includes(registration.status))
    .map((registration) => {
      const teacher = teachers.find((item) => item.id === registration.userId);
      const attendance = attendanceRecords.filter((item) => item.courseId === course?.id && item.userId === registration.userId);
      return {
        registration,
        teacher,
        attendedSessions: attendance.filter((item) => item.attended).length,
        countedHours: attendance.reduce((sum, item) => sum + item.hoursCounted, 0),
      };
    })
    .filter((item) => item.teacher);
  const approved = participants.filter((item) => ["Apstiprināts", "Pabeigts"].includes(item.registration.status)).length;
  const completed = participants.filter((item) => item.registration.status === "Pabeigts").length;

  const exportRows = participants.map(({ registration, teacher, attendedSessions, countedHours }) => ({
    Pedagogs: teacher?.fullName,
    "E-pasts": teacher?.email,
    Iestādes: (teacher?.institutions ?? [teacher?.institution]).filter(Boolean).join(", "),
    Statuss: registration.status,
    "Apmeklētās nodarbības": attendedSessions,
    "Ieskaitītās stundas": countedHours,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Kursu vadītāja rīki"
        title="Dalībnieki"
        description="Kursam pieteiktie pedagogi, dalības statuss un uzkrātais apmeklējums."
        action={<Button variant="outline" onClick={() => downloadCsv("kursa-dalibnieki.csv", exportRows)} disabled={!participants.length}><Download size={16} /> Eksportēt CSV</Button>}
      />
      <Card className="mb-4 p-4">
        <label className="grid max-w-xl gap-1.5 text-sm font-medium">
          Kurss
          <Select value={course?.id ?? ""} onChange={(event) => setCourseId(event.target.value)}>
            {!availableCourses.length && <option value="">Nav piešķirtu kursu</option>}
            {availableCourses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Select>
        </label>
      </Card>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Pieteikumi" value={participants.length} note="Aktīvie pieteikumi" icon={UsersRound} />
        <StatCard label="Apstiprināti" value={approved} note="Var piedalīties nodarbībās" icon={CheckCircle2} tone="green" />
        <StatCard label="Pabeiguši" value={completed} note="Sasniegts obligātais apjoms" icon={Clock3} tone="amber" />
      </div>
      <Card className="overflow-hidden">
        <DataTable headers={["Pedagogs", "Iestādes", "Dalības statuss", "Apmeklētās nodarbības", "Ieskaitītās stundas"]}>
          {participants.map(({ registration, teacher, attendedSessions, countedHours }) => (
            <tr key={registration.id}>
              <Td><div className="font-semibold text-ink">{teacher?.fullName}</div><div className="text-xs text-slate-400">{teacher?.email}</div></Td>
              <Td>{(teacher?.institutions ?? [teacher?.institution]).filter(Boolean).join(", ")}</Td>
              <Td><Badge>{registration.status}</Badge></Td>
              <Td>{attendedSessions} no {course?.sessions.length ?? 0}</Td>
              <Td>{countedHours} h</Td>
            </tr>
          ))}
        </DataTable>
        {!participants.length && <div className="border-t p-10 text-center text-sm text-slate-500">Izvēlētajam kursam vēl nav aktīvu dalībnieku.</div>}
      </Card>
    </div>
  );
}
