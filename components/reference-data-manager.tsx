"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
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
  { kind: "professionalRoles", title: "Pedagogu lomas", placeholder: "Piemēram, STEM koordinators" },
];

export function ReferenceDataManager() {
  const { referenceData, addReferenceValue, updateReferenceValue, deleteReferenceValue } = useApp();
  const [values, setValues] = useState<Record<ReferenceKind, string>>({
    institutions: "", subjects: "", stages: "", audiences: "", providers: "", professionalRoles: "",
  });
  const [saving, setSaving] = useState<ReferenceKind | null>(null);
  const [editing, setEditing] = useState<{ kind: ReferenceKind; name: string } | null>(null);
  const [editedName, setEditedName] = useState("");
  const [mutationBusy, setMutationBusy] = useState("");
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

  const saveEdit = async (kind: ReferenceKind, oldName: string) => {
    const name = editedName.trim();
    if (name.length < 2 || name === oldName) {
      setEditing(null);
      return;
    }
    setMutationBusy(`${kind}:${oldName}`);
    setError("");
    setMessage("");
    try {
      await updateReferenceValue(kind, oldName, name);
      setEditing(null);
      setMessage(`“${oldName}” mainīts uz “${name}”.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās labot vērtību");
    } finally {
      setMutationBusy("");
    }
  };

  const remove = async (kind: ReferenceKind, name: string) => {
    if (!window.confirm(`Vai tiešām dzēst “${name}”?`)) return;
    setMutationBusy(`${kind}:${name}`);
    setError("");
    setMessage("");
    try {
      await deleteReferenceValue(kind, name);
      if (editing?.kind === kind && editing.name === name) setEditing(null);
      setMessage(`“${name}” izdzēsts.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās dzēst vērtību");
    } finally {
      setMutationBusy("");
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
          <div className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1">
            {referenceData[kind].map((value) => {
              const isEditing = editing?.kind === kind && editing.name === value;
              const busy = mutationBusy === `${kind}:${value}`;
              return <div key={value} className="flex min-h-10 items-center gap-2 rounded-lg border bg-slate-50 px-2 py-1.5">
                {isEditing ? <>
                  <Input
                    autoFocus
                    value={editedName}
                    onChange={(event) => setEditedName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void saveEdit(kind, value);
                      if (event.key === "Escape") setEditing(null);
                    }}
                    className="h-8 flex-1 bg-white text-xs"
                  />
                  <Button size="icon" className="h-7 w-7" disabled={busy || editedName.trim().length < 2} onClick={() => saveEdit(kind, value)} aria-label="Saglabāt"><Check size={14} /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" disabled={busy} onClick={() => setEditing(null)} aria-label="Atcelt labošanu"><X size={14} /></Button>
                </> : <>
                  <span className="min-w-0 flex-1 truncate px-1 text-xs font-medium text-slate-600" title={value}>{value}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={Boolean(mutationBusy)}
                    onClick={() => { setEditing({ kind, name: value }); setEditedName(value); }}
                    aria-label={`Labot ${value}`}
                  ><Pencil size={13} /></Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={Boolean(mutationBusy)}
                    onClick={() => remove(kind, value)}
                    aria-label={`Dzēst ${value}`}
                  ><Trash2 size={13} /></Button>
                </>}
              </div>;
            })}
            {!referenceData[kind].length && <p className="py-3 text-center text-xs text-slate-400">Saraksts ir tukšs.</p>}
          </div>
        </CardContent>
      </Card>)}
    </div>
  </div>;
}
