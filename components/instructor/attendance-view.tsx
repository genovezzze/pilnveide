"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/form-controls";
import { DataTable, Td } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

export function AttendanceView() {
  const { user, role, courses, registrations, teachers, attendanceRecords, markAttendance } = useApp();
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [saving, setSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const availableCourses = role === "administrators"
    ? courses
    : courses.filter((course) => course.instructor === user.fullName);
  const course = availableCourses.find((item) => item.id === selectedCourseId) ?? availableCourses[0];
  const sessions = [...(course?.sessions ?? [])].sort((a, b) => a.start.localeCompare(b.start));
  const session = sessions.find((item) => item.id === selectedSessionId) ?? sessions[0];
  const participants = registrations.filter(
    (registration) => registration.courseId === course?.id
      && ["Apstiprināts", "Pabeigts"].includes(registration.status),
  );
  const sessionHours = session
    ? Math.max(0, (new Date(session.end).getTime() - new Date(session.start).getTime()) / 3_600_000)
    : 0;

  const save = async (userId: string, attended: boolean) => {
    if (!session) return;
    const key = `${session.id}:${userId}`;
    setSaving(key);
    setMessage("");
    setError("");
    try {
      await markAttendance(userId, session.id, attended);
      setMessage("Apmeklējums un pedagoga stundas saglabātas.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās saglabāt apmeklējumu");
    } finally {
      setSaving("");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Kursu vadītāja rīki"
        title="Apmeklējuma uzskaite"
        description="Atzīmējiet dalībnieku klātbūtni katrai nodarbībai. Stundas un kursa pabeigšana tiek pārrēķināta automātiski."
      />
      {message && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <Card className="mb-4 grid gap-4 p-4 md:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          Kurss
          <Select
            value={course?.id ?? ""}
            onChange={(event) => {
              setSelectedCourseId(event.target.value);
              setSelectedSessionId("");
            }}
          >
            {!availableCourses.length && <option value="">Nav piešķirtu kursu</option>}
            {availableCourses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Nodarbība
          <Select value={session?.id ?? ""} onChange={(event) => setSelectedSessionId(event.target.value)} disabled={!sessions.length}>
            {!sessions.length && <option value="">Nav ieplānotu nodarbību</option>}
            {sessions.map((item) => (
              <option key={item.id} value={item.id}>{formatDate(item.start, true)} · {item.title}</option>
            ))}
          </Select>
        </label>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b p-5">
          <h2 className="font-semibold">{session?.title ?? course?.title ?? "Kurss nav izvēlēts"}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {session ? `${formatDate(session.start, true)} · ${session.location} · ${sessionHours.toLocaleString("lv-LV")} h` : "Norise nav ieplānota"}
          </p>
        </div>
        <DataTable headers={["Dalībnieks", "Iestāde", "Statuss", "Ieskaitāmās stundas", "Apmeklējums"]}>
          {participants.map((registration) => {
            const participant = teachers.find((teacher) => teacher.id === registration.userId);
            if (!participant || !session) return null;
            const attendance = attendanceRecords.find(
              (record) => record.sessionId === session.id && record.userId === participant.id,
            );
            const busy = saving === `${session.id}:${participant.id}`;
            return (
              <tr key={registration.id}>
                <Td><div className="font-semibold text-ink">{participant.fullName}</div><div className="text-xs text-slate-400">{participant.email}</div></Td>
                <Td>{(participant.institutions ?? [participant.institution]).join(", ")}</Td>
                <Td><Badge>{attendance ? attendance.attended ? "Piedalījās" : "Nebija" : "Nav atzīmēts"}</Badge></Td>
                <Td>{attendance?.hoursCounted ?? 0} / {sessionHours.toLocaleString("lv-LV")} h</Td>
                <Td>
                  <div className="flex gap-2">
                    <Button size="sm" variant={attendance?.attended === true ? "default" : "outline"} disabled={busy} onClick={() => save(participant.id, true)}>
                      <Check size={14} /> Piedalījās
                    </Button>
                    <Button size="sm" variant={attendance?.attended === false ? "secondary" : "ghost"} disabled={busy} onClick={() => save(participant.id, false)}>
                      <X size={14} /> Nebija
                    </Button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </DataTable>
        {!session && <div className="border-t p-10 text-center text-sm text-slate-500">Izvēlētajam kursam nav ieplānotu nodarbību.</div>}
        {session && !participants.length && <div className="border-t p-10 text-center text-sm text-slate-500">Šim kursam nav apstiprinātu dalībnieku.</div>}
      </Card>
    </div>
  );
}
