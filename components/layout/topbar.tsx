"use client";
import { Bell, ChevronDown, Menu, Search } from "lucide-react";
import { useApp } from "@/components/app-provider";
import type { Role } from "@/types";

const roleNames: Record<Role, string> = { administrators: "Administrators", pedagogs: "Pedagogs", kursu_vaditajs: "Kursu vadītājs" };
export function Topbar({ openMenu }: { openMenu: () => void }) {
  const { role, setRole, user } = useApp();
  return <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-border bg-white/95 px-4 backdrop-blur md:px-7">
    <button className="grid h-10 w-10 place-items-center rounded-lg border lg:hidden" onClick={openMenu}><Menu size={20} /></button>
    <div className="relative hidden max-w-md flex-1 md:block"><Search className="absolute left-3 top-2.5 text-slate-400" size={18} /><input className="h-10 w-full rounded-lg bg-slate-100 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Meklēt kursus, pedagogus, iestādes…" /></div>
    <div className="ml-auto flex items-center gap-2">
      <div className="hidden items-center rounded-lg border bg-slate-50 px-2 sm:flex">
        <span className="pl-2 text-xs text-slate-500">Skats:</span>
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="h-9 bg-transparent px-2 text-xs font-semibold outline-none" aria-label="Mainīt demonstrācijas lomu">
          <option value="administrators">Administrators</option><option value="pedagogs">Pedagogs</option><option value="kursu_vaditajs">Kursu vadītājs</option>
        </select>
      </div>
      <button className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Bell size={19} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" /></button>
      <div className="h-9 w-px bg-border" />
      <div className="flex items-center gap-2">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-primary-100 text-sm font-bold text-primary">{user.fullName.split(" ").map((x) => x[0]).join("")}</div>
        <div className="hidden leading-tight md:block"><div className="text-sm font-semibold">{user.fullName}</div><div className="text-xs text-slate-500">{roleNames[role]}</div></div><ChevronDown size={15} className="hidden text-slate-400 md:block" />
      </div>
    </div>
  </header>;
}
