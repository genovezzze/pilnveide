"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Download, Search, X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { users } from "@/lib/mock-data";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/form-controls";
import { downloadCsv, formatDate } from "@/lib/utils";
export function RegistrationList() {
  const { registrations, courses, updateRegistration } = useApp();
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("lv");
  const visible = registrations.filter((registration) => {
    const user = users.find((item) => item.id === registration.userId);
    const course = courses.find((item) => item.id === registration.courseId);
    return !normalizedQuery || [user?.fullName, user?.email, user?.institution, course?.title, registration.status]
      .some((value) => value?.toLocaleLowerCase("lv").includes(normalizedQuery));
  });
  return <div><PageHeader eyebrow="Dalībnieku pārvaldība" title="Pieteikumi" description="Izskatiet pedagogu pieteikumus un pārvaldiet dalības statusus." action={<Button variant="outline" onClick={() => downloadCsv("pieteikumi.csv", visible.map((r) => ({ ...r })))}><Download size={16} /> Eksportēt CSV</Button>} /><div className="mb-4 grid gap-4 sm:grid-cols-3">{["Gaida apstiprinājumu", "Apstiprināts", "Pabeigts"].map((x) => <Card key={x} className="p-4"><div className="text-xs font-medium text-slate-500">{x}</div><div className="mt-1 text-2xl font-bold">{registrations.filter((r) => r.status === x).length}</div></Card>)}</div><Card className="overflow-hidden"><div className="border-b p-4"><div className="relative max-w-sm"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Meklēt pedagogu vai kursu…" /></div></div><DataTable headers={["Pedagogs", "Iestāde", "Kurss", "Pieteikts", "Statuss", "Darbības"]}>{visible.map((r) => { const user = users.find((x) => x.id === r.userId); const course = courses.find((x) => x.id === r.courseId); return <tr key={r.id}><Td><div className="font-semibold text-ink">{user?.fullName}</div><div className="text-xs text-slate-400">{user?.email}</div></Td><Td>{user?.institution}</Td><Td><div className="max-w-xs font-medium text-ink">{course?.title}</div><div className="text-xs text-slate-400">{course?.totalHours} h</div></Td><Td>{formatDate(r.registeredAt)}</Td><Td><Badge>{r.status}</Badge></Td><Td>{r.status === "Gaida apstiprinājumu" ? <div className="flex gap-1"><Button size="sm" onClick={() => updateRegistration(r.id, "Apstiprināts")}><Check size={14} /> Apstiprināt</Button><Button variant="ghost" size="icon" onClick={() => updateRegistration(r.id, "Noraidīts")} aria-label="Noraidīt pieteikumu"><X size={16} className="text-red-600" /></Button></div> : course ? <Link href={`/courses/${course.id}`}><Button size="sm" variant="ghost">Skatīt</Button></Link> : null}</Td></tr>})}</DataTable>{!visible.length && <div className="border-t p-10 text-center text-sm text-slate-500">Neviens pieteikums neatbilst meklējumam.</div>}</Card></div>;
}
