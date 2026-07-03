"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ListPlus, Save } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlatformSettings } from "@/types";

const questions = [
  "Vai pedagogi var paši pieteikties visiem kursiem, vai daļai vajag vadības apstiprinājumu?",
  "Kas nosaka obligāto minimumu — stundas gadā vai konkrētā periodā?",
  "Vai moduļus drīkst kombinēt starp dažādiem kursiem?",
  "Kā tiks apstiprināta kursu apmeklēšana?",
  "Vai būs apliecinājumu ģenerēšana?",
  "Kādas atskaites vajadzīgas Ventspils pilsētas līmenī?",
  "Vai skolu vadībai būs atsevišķs skats?",
  "Kā definēt konflikta gadījumus, kurus sistēma bloķē?",
  "Vai ārējiem kursu vadītājiem būs piekļuve sistēmai?",
  "Vai dati jāsinhronizē ar esošām pašvaldības sistēmām?",
  "Kādi personas datu aizsardzības ierobežojumi jāievēro?",
  "Cik detalizēti jāuzskaita pedagogu stundas?",
];

export function SettingsView() {
  const { settings, updateSettings } = useApp();
  const [draft, setDraft] = useState<PlatformSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => setDraft(settings), [settings]);

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await updateSettings(draft);
      setMessage("Iestatījumi saglabāti Neon datubāzē.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Neizdevās saglabāt iestatījumus");
    } finally {
      setSaving(false);
    }
  };

  const toggleQuestion = (index: number) => setDraft((current) => ({
    ...current,
    checkedQuestions: current.checkedQuestions.includes(index)
      ? current.checkedQuestions.filter((item) => item !== index)
      : [...current.checkedQuestions, index],
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Sistēmas pārvaldība"
        title="Iestatījumi"
        description="Platformas darbības noteikumi un ieviešanas lēmumi."
        action={<div className="flex gap-2">
          <Link href="/settings/references"><Button variant="outline"><ListPlus size={16} /> Pārvaldīt sarakstus</Button></Link>
          <Button onClick={save} disabled={saving}><Save size={16} /> {saving ? "Saglabā…" : "Saglabāt"}</Button>
        </div>}
      />
      {message && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader><div><CardTitle>Ieviešanas lēmumi</CardTitle><p className="mt-1 text-xs text-slate-500">Atzīmējiet jautājumus, par kuriem pieņemts kopīgs lēmums.</p></div></CardHeader>
          <CardContent className="space-y-2">
            {questions.map((question, index) => {
              const done = draft.checkedQuestions.includes(index);
              return <button key={question} onClick={() => toggleQuestion(index)} className={`flex w-full gap-3 rounded-lg border p-3 text-left text-sm transition ${done ? "border-emerald-200 bg-emerald-50/50 text-slate-500" : "hover:border-primary/30"}`}>
                {done ? <CheckCircle2 className="shrink-0 text-emerald-600" size={19} /> : <Circle className="shrink-0 text-slate-300" size={19} />}
                <span className={done ? "line-through" : ""}>{question}</span>
              </button>;
            })}
          </CardContent>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Virzība</CardTitle></CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{draft.checkedQuestions.length} <small className="text-sm font-normal text-slate-400">no {questions.length}</small></div>
              <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${draft.checkedQuestions.length / questions.length * 100}%` }} /></div>
              <p className="mt-3 text-xs text-slate-500">Atrisināti ieviešanas jautājumi</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Vispārīgie iestatījumi</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <label className="flex items-center justify-between gap-3">
                <span>Gada minimums</span>
                <div className="flex items-center gap-2"><input type="number" min="1" max="1000" value={draft.annualMinimum} onChange={(event) => setDraft((current) => ({ ...current, annualMinimum: Number(event.target.value) }))} className="w-20 rounded border p-2 text-right" /><span>h</span></div>
              </label>
              <label className="flex items-center justify-between"><span>Konfliktu pārbaude</span><input type="checkbox" checked={draft.conflictDetection} onChange={(event) => setDraft((current) => ({ ...current, conflictDetection: event.target.checked }))} className="h-4 w-4 accent-primary" /></label>
              <label className="flex items-center justify-between"><span>E-pasta paziņojumi</span><input type="checkbox" checked={draft.emailNotifications} onChange={(event) => setDraft((current) => ({ ...current, emailNotifications: event.target.checked }))} className="h-4 w-4 accent-primary" /></label>
              <p className="text-xs leading-5 text-slate-400">E-pasta izvēle tiek saglabāta; sūtīšana sāks darboties pēc e-pasta pakalpojuma pieslēgšanas.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
