"use client";
import Link from "next/link";
import { BookOpen, Download, MoreHorizontal, Plus } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, Td } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { downloadCsv } from "@/lib/utils";
export function AdminCourseList() {
  const { courses } = useApp();
  return <div><PageHeader eyebrow="Administrēšana" title="Kursu plānošana" description="Veidojiet kursus, pārvaldiet moduļus un ieplānojiet nodarbības." action={<div className="flex gap-2"><Button variant="outline" onClick={() => downloadCsv("kursi.csv", courses.map((c) => ({ Nosaukums: c.title, Veids: c.type, Stundas: c.totalHours, Statuss: c.status })))}><Download size={16} /> Eksportēt</Button><Link href="/admin/courses/new"><Button><Plus size={17} /> Jauns kurss</Button></Link></div>} />
    <Card className="overflow-hidden"><DataTable headers={["Kurss", "Veids", "Stundas", "Moduļi", "Pieteikumi", "Statuss", ""]}>{courses.map((c) => <tr key={c.id} className="hover:bg-slate-50"><Td><Link href={`/courses/${c.id}`} className="font-semibold text-ink hover:text-primary">{c.title}</Link><div className="mt-1 text-xs text-slate-400">{c.provider}</div></Td><Td>{c.type}</Td><Td>{c.totalHours} h</Td><Td>{c.modules.length}</Td><Td>{c.registered} / {c.capacity}</Td><Td><Badge>{c.status}</Badge></Td><Td><Link href={`/admin/courses/${c.id}`}><Button variant="ghost" size="icon"><MoreHorizontal size={18} /></Button></Link></Td></tr>)}</DataTable></Card>
  </div>;
}
