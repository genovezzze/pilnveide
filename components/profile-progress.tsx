"use client";

import Link from "next/link";
import { Award, CheckCircle2, Clock3, ExternalLink } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export function ProfileProgress() {
  const { user, teachers, registrations, certificates, settings } = useApp();
  const databaseTeacher = teachers.find(
    (teacher) => teacher.email.toLocaleLowerCase("lv-LV") === user.email.toLocaleLowerCase("lv-LV"),
  );
  const completedCourses = registrations.filter(
    (registration) => registration.userId === databaseTeacher?.id && registration.status === "Pabeigts",
  );
  const myCertificates = certificates.filter((certificate) => certificate.userId === databaseTeacher?.id);
  const completedHours = databaseTeacher?.completedHours ?? 0;
  const percentage = Math.round(completedHours / settings.annualMinimum * 100);

  return (
    <div>
      <PageHeader
        eyebrow="Profesionālā izaugsme"
        title="Mans progress"
        description="Pabeigtās mācības, uzkrātās stundas un apliecinājumi."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pabeigtās stundas" value={`${completedHours} h`} note="Ieskaitītās stundas" icon={Clock3} tone="green" />
        <StatCard label="Pabeigti kursi" value={completedCourses.length} note="Ar apstiprinātu dalību" icon={CheckCircle2} />
        <StatCard label="Apliecinājumi" value={myCertificates.length} note="Pieejami apskatei un drukāšanai" icon={Award} tone="amber" />
      </div>

      <Card className="mt-5">
        <CardHeader><CardTitle>Gada minimuma izpilde</CardTitle></CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm"><span>Uzkrāts {completedHours} no {settings.annualMinimum} stundām</span><b>{percentage}%</b></div>
          <div className="mt-3 h-4 rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, percentage)}%` }} /></div>
          <p className="mt-3 text-xs text-slate-500">Līdz minimumam atlikušas {Math.max(0, settings.annualMinimum - completedHours)} stundas.</p>
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader><CardTitle>Apliecinājumi</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {myCertificates.map((certificate) => (
            <div key={certificate.id} className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600"><Award size={20} /></div>
                <div>
                  <div className="font-semibold">{certificate.courseTitle}</div>
                  <div className="mt-1 text-xs text-slate-500">{certificate.hours} stundas · {formatDate(certificate.completedAt, true)}</div>
                  <div className="mt-1 text-[11px] text-slate-400">Nr. {certificate.id}</div>
                </div>
              </div>
              <Link href={`/certificates/${certificate.id}`}>
                <Button variant="outline" size="sm"><ExternalLink size={15} /> Atvērt apliecinājumu</Button>
              </Link>
            </div>
          ))}
          {!myCertificates.length && (
            <div className="py-10 text-center">
              <Award className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">Apliecinājumi parādīsies pēc kursa obligātā stundu apjoma izpildes.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
