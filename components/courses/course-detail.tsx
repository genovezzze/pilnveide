"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  MapPin,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { availableSeats } from "@/lib/analytics";
import { formatDate, formatTime } from "@/lib/utils";

export function CourseDetail({ id }: { id: string }) {
  const router = useRouter();
  const { courses, role, user, teachers, registrations, register, cancelRegistration } = useApp();
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const course = courses.find((item) => item.id === id);
  const databaseTeacher = teachers.find(
    (teacher) => teacher.email.toLocaleLowerCase("lv-LV") === user.email.toLocaleLowerCase("lv-LV"),
  );
  const registration = registrations.find(
    (item) => item.courseId === id && item.userId === databaseTeacher?.id,
  );

  if (!course) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-xl font-bold">Kurss nav atrasts</h1>
        <Link href="/courses"><Button className="mt-4">Atpakaļ uz katalogu</Button></Link>
      </div>
    );
  }

  const free = availableSeats(course);
  const submitRegistration = async () => {
    setActionError("");
    setActionLoading(true);
    try {
      await register(course.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Neizdevās izveidot pieteikumu");
    } finally {
      setActionLoading(false);
    }
  };
  const cancel = async () => {
    setActionError("");
    setActionLoading(true);
    try {
      await cancelRegistration(course.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Neizdevās atcelt pieteikumu");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div>
      <button onClick={() => router.back()} className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-primary">
        <ArrowLeft size={17} /> Atpakaļ uz katalogu
      </button>

      <div className="relative overflow-hidden rounded-2xl bg-[#123f69] p-6 text-white md:p-9">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[45px] border-white/5" />
        <div className="relative max-w-4xl">
          <div className="flex flex-wrap gap-2"><Badge>{course.type}</Badge><Badge>{course.status}</Badge></div>
          <h1 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">{course.title}</h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-blue-50/75">{course.description}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-sm text-blue-50/85">
            <span className="flex items-center gap-2"><Clock3 size={17} /> {course.totalHours} stundas</span>
            <span className="flex items-center gap-2"><UsersRound size={17} /> {free} brīvas vietas</span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={17} />
              {course.approvalRequired ? "Nepieciešams apstiprinājums" : "Automātisks apstiprinājums"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Par kursu</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-5 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-slate-500">Nodrošinātājs</dt><dd className="mt-1 font-semibold">{course.provider}</dd></div>
                <div><dt className="text-xs text-slate-500">Kursu vadītājs</dt><dd className="mt-1 font-semibold">{course.instructor}</dd></div>
                <div><dt className="text-xs text-slate-500">Mērķauditorija</dt><dd className="mt-1 flex flex-wrap gap-1">{course.targetAudiences.map((item) => <Badge key={item}>{item}</Badge>)}</dd></div>
                <div><dt className="text-xs text-slate-500">Mācību priekšmeti</dt><dd className="mt-1 flex flex-wrap gap-1">{course.subjects.map((item) => <Badge key={item}>{item}</Badge>)}</dd></div>
              </dl>
            </CardContent>
          </Card>

          {course.modules.length > 0 && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Kursa moduļi</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">{course.modules.length} moduļi · kopā {course.modules.reduce((sum, item) => sum + item.hours, 0)} stundas</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {course.modules.map((module) => (
                  <div className="flex gap-4 rounded-lg border p-4" key={module.id}>
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-white">{module.order}</div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold">{module.title}</div>
                        <span className="text-xs font-semibold text-primary">{module.hours} h</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{module.description}</p>
                      {module.canBeCombined && <div className="mt-2 text-[11px] font-semibold text-emerald-700">Var kombinēt ar citiem kursiem</div>}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Plānotās nodarbības</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {course.sessions.length ? course.sessions.map((session) => (
                <div key={session.id} className="rounded-lg border p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row">
                    <div>
                      <div className="font-semibold">{session.title}</div>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5"><CalendarDays size={15} /> {formatDate(session.start)}</span>
                        <span className="flex items-center gap-1.5"><Clock3 size={15} /> {formatTime(session.start)}–{formatTime(session.end)}</span>
                        <span className="flex items-center gap-1.5"><MapPin size={15} /> {session.location}</span>
                      </div>
                    </div>
                    <Badge>{session.format}</Badge>
                  </div>
                </div>
              )) : <p className="py-5 text-center text-sm text-slate-500">Nodarbību laiki vēl nav publicēti.</p>}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader><CardTitle>Pieteikšanās</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <div className="text-xs text-slate-500">Pieejamās vietas</div>
                  <div className="mt-1 text-2xl font-bold">{free} <small className="text-sm font-normal text-slate-400">no {course.capacity}</small></div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Apjoms</div>
                  <div className="mt-1 font-bold">{course.totalHours} h</div>
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, course.approved / course.capacity * 100)}%` }} />
              </div>

              {role === "pedagogs" && !databaseTeacher && (
                <div className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">Pedagoga profils datubāzē nav atrasts.</div>
              )}
              {role === "pedagogs" && databaseTeacher && registration && registration.status !== "Atcelts" && registration.status !== "Noraidīts" && (
                <>
                  <div className="mt-5 rounded-lg bg-emerald-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><CheckCircle2 size={18} /> Pieteikums ir saglabāts</div>
                    <div className="mt-2"><Badge>{registration.status}</Badge></div>
                  </div>
                  <Button variant="outline" className="mt-3 w-full" disabled={actionLoading} onClick={cancel}>Atcelt pieteikumu</Button>
                </>
              )}
              {role === "pedagogs" && databaseTeacher && (!registration || ["Atcelts", "Noraidīts"].includes(registration.status)) && (
                <Button className="mt-5 w-full" size="lg" disabled={actionLoading} onClick={submitRegistration}>
                  {actionLoading ? "Saglabā…" : free ? "Pieteikties kursam" : "Pievienoties gaidīšanas rindai"}
                </Button>
              )}
              {actionError && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
              {role === "pedagogs" && (
                <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
                  {free === 0
                    ? "Kad atbrīvosies vieta, pirmais gaidīšanas rindā tiks apstiprināts automātiski."
                    : course.approvalRequired
                      ? "Pieteikumu izskatīs administrators. Par lēmumu saņemsiet paziņojumu."
                      : "Pieteikums tiks apstiprināts automātiski."}
                </p>
              )}
              {role === "administrators" && (
                <Link href={`/admin/courses/${course.id}`}>
                  <Button variant="secondary" className="mt-4 w-full"><Edit3 size={16} /> Rediģēt kursu</Button>
                </Link>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
