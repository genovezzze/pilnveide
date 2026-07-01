"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Tags } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import type { ReferenceKind } from "@/types";

const sections: Array<{ kind: ReferenceKind; title: string; placeholder: string }> = [
  { kind: "subjects", title: "Mācību priekšmeti", placeholder: "Piemēram, Dizains un tehnoloģijas" },
  { kind: "stages", title: "Izglītības posmi", placeholder: "Jauns izglītības posms" },
  { kind: "audiences", title: "Mērķauditorijas", placeholder: "Jauna mērķauditorija" },
  { kind: "providers", title: "Kursu nodrošinātāji", placeholder: "Organizācijas nosaukums" },
  { kind: "institutions", title: "Izglītības iestādes", placeholder: "Iestādes nosaukums" },
];

export function ReferenceDataManager() {
  const { referenceData, addReferenceValue } = useApp();
  const [values, setValues] = useState<Record<ReferenceKind, string>>({
    institutions: "", subjects: "", stages: "", audiences: "", providers: "",
  });
  const [saving, setSaving] = useState<ReferenceKind | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const add = async (event: FormEvent, kind: ReferenceKind) => {
    event.preventDefault();
    const name = values[kind].trim();
    if (name.length < 2) return;
    setSaving(kind);
    setError("");
    setMessage("");
    try {
      await addReferenceValue(kind, name);
      setValues((current) => ({ ...current, [kind]: "" }));
      setMessage(`“${name}” pievienots.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās pievienot vērtību");
    } finally {
      setSaving(null);
    }
  };

  return <div>
    <Link href="/settings" className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16} /> Atpakaļ uz iestatījumiem</Link>
    <PageHeader eyebrow="Sistēmas pārvaldība" title="Lejupkrītošo sarakstu pārvaldība" description="Pievienotās vērtības tiek saglabātas Neon un uzreiz kļūst pieejamas kursu filtros un formās." />
    {message && <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
    {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <div className="grid gap-5 lg:grid-cols-2">
      {sections.map(({ kind, title, placeholder }) => <Card key={kind}>
        <CardHeader><div className="flex items-center gap-2"><Tags size={18} className="text-primary" /><CardTitle>{title}</CardTitle></div></CardHeader>
        <CardContent>
          <form onSubmit={(event) => add(event, kind)} className="flex gap-2">
            <Input value={values[kind]} onChange={(event) => setValues((current) => ({ ...current, [kind]: event.target.value }))} placeholder={placeholder} />
            <Button type="submit" disabled={saving === kind || values[kind].trim().length < 2}><Plus size={16} /> Pievienot</Button>
          </form>
          <div className="mt-4 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
            {referenceData[kind].map((value) => <span key={value} className="rounded-full border bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">{value}</span>)}
          </div>
        </CardContent>
      </Card>)}
    </div>
  </div>;
}
