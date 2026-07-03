"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { cn } from "@/lib/utils";
import { BarChart3, BookOpen, Building2, CalendarDays, CheckSquare, ClipboardCheck, Gauge, GraduationCap, LayoutDashboard, Settings, ShieldAlert, UserRoundCheck, UsersRound, X } from "lucide-react";

const admin = [
  ["/", "Sākums", LayoutDashboard], ["/courses", "Kursu katalogs", BookOpen], ["/calendar", "Kalendārs", CalendarDays],
  ["/registrations", "Pieteikumi", ClipboardCheck], ["/admin/courses", "Plānošana", CheckSquare],
  ["/analytics", "Skati un analītika", BarChart3], ["/teachers", "Pedagogi", UsersRound], ["/institutions", "Izglītības iestādes", Building2],
  ["/instructor", "Kursu vadītāji", UserRoundCheck], ["/conflicts", "Konfliktu analīze", ShieldAlert], ["/settings", "Iestatījumi", Settings],
] as const;
const teacher = [[ "/", "Sākums", LayoutDashboard], ["/courses", "Kursu katalogs", BookOpen], ["/calendar", "Kalendārs", CalendarDays], ["/my-courses", "Mani kursi", GraduationCap], ["/profile", "Mans progress", Gauge]] as const;
const instructor = [["/", "Sākums", LayoutDashboard], ["/instructor", "Mani vadītie kursi", BookOpen], ["/instructor/participants", "Dalībnieki", UsersRound], ["/instructor/attendance", "Apmeklējums", ClipboardCheck], ["/calendar", "Kalendārs", CalendarDays]] as const;

export function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  const { role, registrations } = useApp(); const path = usePathname();
  const items = role === "administrators" ? admin : role === "pedagogs" ? teacher : instructor;
  const pendingCount = registrations.filter((registration) => registration.status === "Gaida apstiprinājumu").length;
  return <>
    {open && <button className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={close} aria-label="Aizvērt izvēlni" />}
    <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-[#123f69] text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-primary"><GraduationCap size={23} /></div>
        <div className="leading-tight"><div className="font-semibold">Pedagogu pilnveide</div><div className="mt-1 text-xs text-blue-100/70">Ventspils valstspilsēta</div></div>
        <button onClick={close} className="ml-auto lg:hidden"><X /></button>
      </div>
      <nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-blue-200/60">Darba vide</div>
        {items.map(([href, label, Icon]) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return <Link key={href} href={href} onClick={close} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition", active ? "bg-white text-primary shadow-sm" : "text-blue-50/80 hover:bg-white/10 hover:text-white")}><Icon size={18} /><span>{label}</span>{label === "Pieteikumi" && pendingCount > 0 && <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-slate-900">{pendingCount}</span>}</Link>;
        })}
      </nav>
      <div className="border-t border-white/10 p-4 text-xs text-blue-100/65">VPP platforma<br /><span className="text-[10px]">v2.0 · 2026</span></div>
    </aside>
  </>;
}
