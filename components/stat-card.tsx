import type { LucideIcon } from "lucide-react";
import { Card } from "./ui/card";
export function StatCard({ label, value, note, icon: Icon, tone = "blue" }: { label: string; value: string | number; note: string; icon: LucideIcon; tone?: "blue" | "green" | "amber" | "red" }) {
  const colors = { blue: "bg-blue-50 text-blue-700", green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", red: "bg-red-50 text-red-700" };
  return <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-ink">{value}</p><p className="mt-1 text-xs text-slate-500">{note}</p></div><div className={`grid h-11 w-11 place-items-center rounded-xl ${colors[tone]}`}><Icon size={21} /></div></div></Card>;
}
