"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bell, BookOpen, Building2, ChevronDown, Menu, Search, UserRound } from "lucide-react";
import { useApp } from "@/components/app-provider";
import type { Role } from "@/types";

const roleNames: Record<Role, string> = { administrators: "Administrators", pedagogs: "Pedagogs", kursu_vaditajs: "Kursu vadītājs" };
type SearchResult = { id: string; title: string; description: string; href: string; type: "course" | "teacher" | "institution" };

export function Topbar({ openMenu }: { openMenu: () => void }) {
  const { role, setRole, user, selectedProfileId, setSelectedProfileId, courses, referenceData, teachers, notifications, markNotificationRead } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const normalizedQuery = query.trim().toLocaleLowerCase("lv-LV");
  const previewProfiles = role === "kursu_vaditajs"
    ? teachers.filter((teacher) => teacher.isActive !== false && teacher.roles?.includes("Kursu vadītājs"))
    : teachers.filter((teacher) => teacher.isActive !== false);
  const relevantNotifications = notifications.filter((notification) => role === "administrators"
    ? notification.recipientRole === "administrators"
    : notification.userId === user.id);
  const unreadCount = relevantNotifications.filter((notification) => !notification.isRead).length;
  const searchResults = useMemo<SearchResult[]>(() => {
    if (!normalizedQuery) return [];
    const courseResults: SearchResult[] = courses
      .filter((course) => [
        course.title,
        course.description,
        course.provider,
        course.instructor,
        ...course.subjects,
      ].some((value) => value.toLocaleLowerCase("lv-LV").includes(normalizedQuery)))
      .slice(0, 5)
      .map((course) => ({
        id: `course-${course.id}`,
        title: course.title,
        description: `${course.provider} · ${course.totalHours} h`,
        href: `/courses/${course.id}`,
        type: "course",
      }));
    const teacherResults: SearchResult[] = teachers
      .filter((teacher) => teacher.isActive !== false && [
        teacher.fullName,
        teacher.email,
        ...(teacher.institutions ?? [teacher.institution]),
        ...(teacher.subjects ?? [teacher.subject]),
      ].some((value) => value.toLocaleLowerCase("lv-LV").includes(normalizedQuery)))
      .slice(0, 4)
      .map((teacher) => ({
        id: `teacher-${teacher.id}`,
        title: teacher.fullName,
        description: `${(teacher.institutions ?? [teacher.institution]).join(", ")} · ${(teacher.subjects ?? [teacher.subject]).join(", ")}`,
        href: "/teachers",
        type: "teacher",
      }));
    const institutionResults: SearchResult[] = referenceData.institutions
      .filter((institution) => institution.toLocaleLowerCase("lv-LV").includes(normalizedQuery))
      .slice(0, 4)
      .map((institution) => ({
        id: `institution-${institution}`,
        title: institution,
        description: "Izglītības iestāde",
        href: "/institutions",
        type: "institution",
      }));
    return [...courseResults, ...teacherResults, ...institutionResults].slice(0, 8);
  }, [courses, normalizedQuery, referenceData.institutions, teachers]);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  return <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-border bg-white/95 px-4 backdrop-blur md:px-7">
    <button className="grid h-10 w-10 place-items-center rounded-lg border lg:hidden" onClick={openMenu}><Menu size={20} /></button>
    <div className="relative hidden max-w-md flex-1 md:block">
      <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={18} />
      <input
        value={query}
        onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
        onFocus={() => setSearchOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setSearchOpen(false);
          if (event.key === "Enter" && searchResults[0]) {
            router.push(searchResults[0].href);
            closeSearch();
          }
        }}
        className="h-10 w-full rounded-lg bg-slate-100 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/15"
        placeholder="Meklēt kursus, pedagogus, iestādes…"
        aria-label="Meklēt platformā"
        aria-expanded={searchOpen && Boolean(normalizedQuery)}
      />
      {searchOpen && normalizedQuery && <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border bg-white shadow-xl">
        {searchResults.length ? <div className="max-h-[420px] overflow-y-auto py-2">
          {searchResults.map((result) => {
            const Icon = result.type === "course" ? BookOpen : result.type === "teacher" ? UserRound : Building2;
            return <Link key={result.id} href={result.href} onClick={closeSearch} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary"><Icon size={17} /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{result.title}</span>
                <span className="block truncate text-xs text-slate-500">{result.description}</span>
              </span>
            </Link>;
          })}
        </div> : <div className="px-4 py-6 text-center text-sm text-slate-500">Nekas netika atrasts.</div>}
      </div>}
    </div>
    <div className="ml-auto flex items-center gap-2">
      <div className="hidden items-center rounded-lg bg-slate-50 px-2 sm:flex">
        <span className="pl-2 text-xs text-slate-500">Skats:</span>
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="h-9 bg-transparent px-2 text-xs font-semibold outline-none" aria-label="Mainīt demonstrācijas lomu">
          <option value="administrators">Administrators</option><option value="pedagogs">Pedagogs</option><option value="kursu_vaditajs">Kursu vadītājs</option>
        </select>
      </div>
      {role !== "administrators" && <div className="hidden items-center rounded-lg bg-slate-50 px-2 xl:flex">
        <span className="pl-2 text-xs text-slate-500">Persona:</span>
        <select
          value={selectedProfileId || previewProfiles[0]?.id || ""}
          onChange={(event) => setSelectedProfileId(event.target.value)}
          className="h-9 max-w-56 bg-transparent px-2 text-xs font-semibold outline-none"
          aria-label="Izvēlēties reālu platformas lietotāju"
        >
          {!previewProfiles.length && <option value="">Nav atbilstošu profilu</option>}
          {previewProfiles.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}
        </select>
      </div>}
      <div className="relative">
        <button
          className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          onClick={() => setNotificationOpen((value) => !value)}
          aria-label={`Paziņojumi${unreadCount ? `, ${unreadCount} nelasīti` : ""}`}
        >
          <Bell size={19} />
          {unreadCount > 0 && <span className="absolute right-1 top-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">{unreadCount > 9 ? "9+" : unreadCount}</span>}
        </button>
        {notificationOpen && <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border bg-white shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div className="font-semibold">Paziņojumi</div>
            <div className="text-xs text-slate-400">{unreadCount} nelasīti</div>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {relevantNotifications.slice(0, 20).map((notification) => (
              <Link
                key={notification.id}
                href={notification.href}
                onClick={() => {
                  setNotificationOpen(false);
                  if (!notification.isRead) void markNotificationRead(notification.id);
                }}
                className={`block border-b px-4 py-3 last:border-0 hover:bg-slate-50 ${notification.isRead ? "" : "bg-blue-50/60"}`}
              >
                <div className="flex items-start gap-2">
                  {!notification.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{notification.title}</div>
                    <div className="mt-1 text-xs leading-5 text-slate-500">{notification.message}</div>
                    <div className="mt-1 text-[10px] text-slate-400">{new Date(notification.createdAt).toLocaleString("lv-LV", { dateStyle: "medium", timeStyle: "short" })}</div>
                  </div>
                </div>
              </Link>
            ))}
            {!relevantNotifications.length && <div className="px-4 py-10 text-center text-sm text-slate-500">Paziņojumu vēl nav.</div>}
          </div>
        </div>}
      </div>
      <div className="h-9 w-px bg-border" />
      <div className="flex items-center gap-2">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-primary-100 text-sm font-bold text-primary">{user.fullName.split(" ").map((x) => x[0]).join("")}</div>
        <div className="hidden leading-tight md:block"><div className="text-sm font-semibold">{user.fullName}</div><div className="text-xs text-slate-500">{roleNames[role]}</div></div><ChevronDown size={15} className="hidden text-slate-400 md:block" />
      </div>
    </div>
  </header>;
}
