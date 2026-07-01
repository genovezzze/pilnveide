"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ListPlus, Save } from "lucide-react";
import { PageHeader } from "./page-header";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
const questions = [
  "Vai pedagogi var paši pieteikties visiem kursiem, vai daļai vajag vadības apstiprinājumu?",
  "Kas nosaka obligāto minimumu — stundas gadā vai konkrētā periodā?",
  "Vai moduļus drīkst kombinēt starp dažādiem kursiem?",
  "Kā tiks apstiprināta kursu apmeklēšana?",
  "Vai būs sertifikātu ģenerēšana?",
  "Kādas atskaites vajadzīgas Ventspils pilsētas līmenī?",
  "Vai skolu vadībai būs atsevišķs skats?",
  "Kā definēt konflikta gadījumus, kurus sistēma bloķē?",
  "Vai ārējiem kursu vadītājiem būs piekļuve sistēmai?",
  "Vai dati jāsinhronizē ar esošām pašvaldības sistēmām?",
  "Kādi personas datu aizsardzības ierobežojumi jāievēro?",
  "Cik detalizēti jāuzskaita pedagogu stundas?",
];
export function SettingsView() {
  const [checked, setChecked] = useState([1, 3]); const [saved, setSaved] = useState(false);
  return <div><PageHeader eyebrow="Sistēmas pārvaldība" title="Iestatījumi" description="Platformas darbības noteikumi un ieviešanas lēmumi." action={<div className="flex gap-2"><Link href="/settings/references"><Button variant="outline"><ListPlus size={16} /> Pārvaldīt sarakstus</Button></Link><Button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 1500); }}><Save size={16} /> {saved ? "Saglabāts" : "Saglabāt"}</Button></div>} /><div className="grid gap-5 xl:grid-cols-[1fr_340px]"><Card><CardHeader><div><CardTitle>Kas vēl jāizdiskutē ar kolēģiem</CardTitle><p className="mt-1 text-xs text-slate-500">Atzīmējiet jautājumus, par kuriem pieņemts kopīgs lēmums.</p></div></CardHeader><CardContent className="space-y-2">{questions.map((q, i) => { const done = checked.includes(i); return <button key={q} onClick={() => setChecked(done ? checked.filter(x => x !== i) : [...checked, i])} className={`flex w-full gap-3 rounded-lg border p-3 text-left text-sm transition ${done ? "border-emerald-200 bg-emerald-50/50 text-slate-500" : "hover:border-primary/30"}`}>{done ? <CheckCircle2 className="shrink-0 text-emerald-600" size={19} /> : <Circle className="shrink-0 text-slate-300" size={19} />}<span className={done ? "line-through" : ""}>{q}</span></button>})}</CardContent></Card><div className="space-y-5"><Card><CardHeader><CardTitle>Virzība</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{checked.length} <small className="text-sm font-normal text-slate-400">no {questions.length}</small></div><div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${checked.length / questions.length * 100}%` }} /></div><p className="mt-3 text-xs text-slate-500">Atrisināti ieviešanas jautājumi</p></CardContent></Card><Card><CardHeader><CardTitle>Vispārīgie iestatījumi</CardTitle></CardHeader><CardContent className="space-y-4 text-sm"><label className="flex items-center justify-between"><span>Gada minimums</span><input className="w-20 rounded border p-2 text-right" defaultValue="36 h" /></label><label className="flex items-center justify-between"><span>Konfliktu pārbaude</span><input type="checkbox" defaultChecked className="h-4 w-4 accent-primary" /></label><label className="flex items-center justify-between"><span>E-pasta paziņojumi</span><input type="checkbox" defaultChecked className="h-4 w-4 accent-primary" /></label></CardContent></Card></div></div></div>;
}
