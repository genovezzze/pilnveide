"use client";
import Link from "next/link";
import { CalendarDays, Clock3, MapPin, UsersRound } from "lucide-react";
import type { Course } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { availableSeats } from "@/lib/analytics";
import { formatDate } from "@/lib/utils";
export function CourseCard({ course }: { course: Course }) {
  const next = course.sessions[0]; const free = availableSeats(course);
  return <div className="group flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
    <div className="h-1.5" style={{ background: course.color }} />
    <div className="flex flex-1 flex-col p-5">
      <div className="flex items-center justify-between gap-2"><Badge>{course.type}</Badge><Badge>{course.status}</Badge></div>
      <Link href={`/courses/${course.id}`} className="mt-4 text-lg font-bold leading-snug group-hover:text-primary">{course.title}</Link>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{course.description}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">{course.targetAudiences.slice(0, 2).map((x) => <span key={x} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{x}</span>)}</div>
      <div className="mt-5 space-y-2.5 border-t pt-4 text-xs text-slate-500"><div className="flex items-center gap-2"><Clock3 size={15} /> {course.totalHours} stundas {course.minimumHours < course.totalHours && `· minimums ${course.minimumHours} h`}</div>{next && <><div className="flex items-center gap-2"><CalendarDays size={15} /> {formatDate(next.start, true)}</div><div className="flex items-center gap-2"><MapPin size={15} /> <span className="truncate">{next.location}</span></div></>}<div className="flex items-center gap-2"><UsersRound size={15} /> <span className={free === 0 ? "font-semibold text-red-600" : ""}>{free ? `${free} brīvas vietas` : "Vietu nav"}</span></div></div>
      <div className="mt-5 flex items-center justify-between gap-3"><div><div className="text-[11px] text-slate-400">Kursu vadītājs</div><div className="text-xs font-semibold">{course.instructor}</div></div><Link href={`/courses/${course.id}`}><Button variant="secondary" size="sm">Apskatīt</Button></Link></div>
    </div>
  </div>;
}
