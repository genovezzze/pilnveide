"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { Download, FileUp, Pencil, Plus, Power, Search, X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form-controls";
import { DataTable, Td } from "@/components/ui/table";
import type { TeacherInput, UserProfile } from "@/types";

const emptyTeacher: TeacherInput = {
  fullName: "",
  email: "",
  institutions: [],
  subjects: [],
  educationStages: [],
  roles: ["Pedagogs"],
  phone: "",
};

function normalizeHeader(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("lv-LV")
    .replaceAll("_", " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCsv(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function findColumn(headers: string[], aliases: string[]) {
  return headers.findIndex((header) => aliases.includes(normalizeHeader(header)));
}

function splitValues(value: string) {
  return value.split(/[|,]/).map((item) => item.trim()).filter(Boolean);
}

function parseRoles(value: string, availableRoles: string[]) {
  const roles = splitValues(value).map((role) =>
    availableRoles.find((available) => normalizeHeader(available) === normalizeHeader(role)) ?? role,
  );
  return Array.from(new Set(["Pedagogs", ...roles]));
}

export function TeacherManager() {
  const { teachers, referenceData, addTeachers, updateTeacher } = useApp();
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<TeacherInput>(emptyTeacher);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const visible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("lv-LV");
    return teachers.filter((teacher) => !normalized || [
      teacher.fullName,
      teacher.email,
      ...(teacher.institutions ?? [teacher.institution]),
      ...(teacher.subjects ?? [teacher.subject]),
      ...(teacher.educationStages ?? [teacher.educationStage]),
      ...(teacher.roles ?? ["Pedagogs"]),
    ].some((value) => value.toLocaleLowerCase("lv-LV").includes(normalized)));
  }, [query, teachers]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyTeacher,
      institutions: referenceData.institutions[0] ? [referenceData.institutions[0]] : [],
      subjects: referenceData.subjects[0] ? [referenceData.subjects[0]] : [],
      educationStages: referenceData.stages[0] ? [referenceData.stages[0]] : [],
      roles: ["Pedagogs"],
    });
    setError("");
    setMessage("");
    setFormOpen(true);
  };

  const openEdit = (teacher: UserProfile) => {
    setEditing(teacher);
    setForm({
      fullName: teacher.fullName,
      email: teacher.email,
      institutions: teacher.institutions ?? [teacher.institution].filter(Boolean),
      subjects: teacher.subjects ?? [teacher.subject].filter(Boolean),
      educationStages: teacher.educationStages ?? [teacher.educationStage].filter(Boolean),
      roles: teacher.roles ?? ["Pedagogs"],
      phone: teacher.phone ?? "",
    });
    setError("");
    setMessage("");
    setFormOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editing) {
        await updateTeacher({ ...form, id: editing.id, isActive: editing.isActive !== false });
        setMessage("Pedagoga dati saglabāti.");
      } else {
        await addTeachers([form]);
        setMessage("Pedagogs pievienots.");
      }
      setFormOpen(false);
      setEditing(null);
      setForm(emptyTeacher);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās saglabāt pedagogu");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (teacher: UserProfile) => {
    setError("");
    setMessage("");
    try {
      await updateTeacher({
        id: teacher.id,
        fullName: teacher.fullName,
        email: teacher.email,
        institutions: teacher.institutions ?? [teacher.institution].filter(Boolean),
        subjects: teacher.subjects ?? [teacher.subject].filter(Boolean),
        educationStages: teacher.educationStages ?? [teacher.educationStage].filter(Boolean),
        roles: teacher.roles ?? ["Pedagogs"],
        phone: teacher.phone,
        isActive: teacher.isActive === false,
      });
      setMessage(teacher.isActive === false ? "Pedagogs aktivizēts." : "Pedagogs deaktivizēts.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās mainīt pedagoga statusu");
    }
  };

  const importCsv = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const rows = parseCsv((await file.text()).replace(/^\uFEFF/, ""));
      if (rows.length < 2) throw new Error("CSV failā nav pedagogu datu");
      const headers = rows[0];
      const columns = {
        fullName: findColumn(headers, ["vards uzvards", "pilns vards", "pedagogs", "full name", "fullname"]),
        email: findColumn(headers, ["e-pasts", "epasts", "email"]),
        institution: findColumn(headers, ["iestade", "institution"]),
        subject: findColumn(headers, ["prieksmets", "subject"]),
        educationStage: findColumn(headers, ["izglitibas posms", "posms", "education stage"]),
        roles: findColumn(headers, ["lomas", "papildu lomas", "roles"]),
        phone: findColumn(headers, ["talrunis", "telefons", "phone"]),
      };
      if ([columns.fullName, columns.email, columns.institution, columns.subject, columns.educationStage].some((index) => index < 0)) {
        throw new Error("CSV nepieciešamas kolonnas: Vārds Uzvārds, E-pasts, Iestāde, Priekšmets, Izglītības posms");
      }
      const imported = rows.slice(1).map((row): TeacherInput => ({
        fullName: row[columns.fullName]?.trim() ?? "",
        email: row[columns.email]?.trim() ?? "",
        institutions: splitValues(row[columns.institution] ?? ""),
        subjects: splitValues(row[columns.subject] ?? ""),
        educationStages: splitValues(row[columns.educationStage] ?? ""),
        roles: columns.roles >= 0 ? parseRoles(row[columns.roles] ?? "", referenceData.professionalRoles) : ["Pedagogs"],
        phone: columns.phone >= 0 ? row[columns.phone]?.trim() ?? "" : "",
      })).filter((teacher) => teacher.fullName || teacher.email);
      if (!imported.length) throw new Error("CSV failā nav neviena pedagoga");
      await addTeachers(imported);
      setMessage(`Importēti vai atjaunināti ${imported.length} pedagogi.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās importēt CSV");
    } finally {
      setSaving(false);
    }
  };

  const downloadTemplate = () => {
    const content = "\uFEFFVārds Uzvārds;E-pasts;Iestāde;Priekšmets;Izglītības posms;Lomas;Tālrunis\n";
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "pedagogu-importa-paraugs.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return <div>
    <PageHeader
      eyebrow="Cilvēki"
      title="Pedagogi"
      description="Pedagogu kontaktinformācija, iestādes un profesionālās pilnveides statuss."
      action={<div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={downloadTemplate}><Download size={16} /> CSV paraugs</Button>
        <label className="inline-flex">
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={importCsv} disabled={saving} />
          <span className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold hover:bg-slate-50"><FileUp size={16} /> Importēt CSV</span>
        </label>
        <Button onClick={openCreate}><Plus size={17} /> Pievienot pedagogu</Button>
      </div>}
    />

    {message && <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
    {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

    {formOpen && <Card className="mb-5">
      <CardHeader>
        <CardTitle>{editing ? "Rediģēt pedagogu" : "Pievienot pedagogu"}</CardTitle>
        <Button variant="ghost" size="icon" onClick={() => setFormOpen(false)} aria-label="Aizvērt"><X size={18} /></Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Vārds un uzvārds"><Input value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required /></Field>
          <Field label="Oficiālais e-pasts"><Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></Field>
          <Field label="Tālrunis"><Input value={form.phone ?? ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></Field>
          <div className="md:col-span-2 xl:col-span-3"><div className="mb-2 text-sm font-medium">Iestādes</div><div className="flex flex-wrap gap-2">{referenceData.institutions.map((institution) => { const selected = form.institutions.includes(institution); return <button type="button" key={institution} onClick={() => setForm({ ...form, institutions: selected ? form.institutions.filter((value) => value !== institution) : [...form.institutions, institution] })} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${selected ? "border-primary bg-primary-50 text-primary" : "bg-white text-slate-500"}`}>{institution}</button>; })}</div></div>
          <div className="md:col-span-2 xl:col-span-3"><div className="mb-2 text-sm font-medium">Mācību priekšmeti</div><div className="flex flex-wrap gap-2">{referenceData.subjects.map((subject) => { const selected = form.subjects.includes(subject); return <button type="button" key={subject} onClick={() => setForm({ ...form, subjects: selected ? form.subjects.filter((value) => value !== subject) : [...form.subjects, subject] })} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${selected ? "border-primary bg-primary-50 text-primary" : "bg-white text-slate-500"}`}>{subject}</button>; })}</div></div>
          <div className="md:col-span-2 xl:col-span-3"><div className="mb-2 text-sm font-medium">Izglītības posmi</div><div className="flex flex-wrap gap-2">{referenceData.stages.map((stage) => { const selected = form.educationStages.includes(stage); return <button type="button" key={stage} onClick={() => setForm({ ...form, educationStages: selected ? form.educationStages.filter((value) => value !== stage) : [...form.educationStages, stage] })} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${selected ? "border-primary bg-primary-50 text-primary" : "bg-white text-slate-500"}`}>{stage}</button>; })}</div></div>
          <div className="md:col-span-2 xl:col-span-3"><div className="mb-2 text-sm font-medium">Lomas</div><div className="flex flex-wrap gap-4 rounded-lg border p-3">{referenceData.professionalRoles.map((role) => <label key={role} className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.roles.includes(role)} disabled={role === "Pedagogs"} onChange={(event) => setForm({ ...form, roles: event.target.checked ? [...form.roles, role] : form.roles.filter((value) => value !== role) })} className="h-4 w-4 accent-primary" />{role}</label>)}</div></div>
          <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Atcelt</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saglabā…" : "Saglabāt"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>}

    <Card className="overflow-hidden">
      <div className="border-b p-4">
        <div className="relative max-w-sm"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Meklēt pedagogu…" /></div>
      </div>
      <DataTable headers={["Pedagogs", "Iestāde", "Priekšmets", "Posmi", "Lomas", "Stundas", "Statuss", "Darbības"]}>
        {visible.map((teacher) => <tr key={teacher.id} className={teacher.isActive === false ? "bg-slate-50 text-slate-400" : ""}>
          <Td><div className="font-semibold text-ink">{teacher.fullName}</div><div className="text-xs text-slate-400">{teacher.email}</div></Td>
          <Td>{(teacher.institutions ?? [teacher.institution]).join(", ")}</Td>
          <Td>{(teacher.subjects ?? [teacher.subject]).join(", ")}</Td>
          <Td>{(teacher.educationStages ?? [teacher.educationStage]).join(", ")}</Td>
          <Td><div className="flex flex-wrap gap-1">{(teacher.roles ?? ["Pedagogs"]).map((role) => <Badge key={role}>{role}</Badge>)}</div></Td>
          <Td>{teacher.completedHours} h</Td>
          <Td><Badge>{teacher.isActive === false ? "Neaktīvs" : "Aktīvs"}</Badge></Td>
          <Td><div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEdit(teacher)} aria-label="Rediģēt pedagogu"><Pencil size={16} /></Button>
            <Button variant="ghost" size="icon" onClick={() => toggleActive(teacher)} aria-label={teacher.isActive === false ? "Aktivizēt pedagogu" : "Deaktivizēt pedagogu"}><Power size={16} className={teacher.isActive === false ? "text-emerald-600" : "text-red-500"} /></Button>
          </div></Td>
        </tr>)}
      </DataTable>
      {!visible.length && <div className="border-t p-10 text-center text-sm text-slate-500">Pedagogi nav atrasti.</div>}
    </Card>
  </div>;
}
