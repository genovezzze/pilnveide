"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { audiences, initialConflicts, initialCourses, initialRegistrations, institutions, providers, stages, subjects, users } from "@/lib/mock-data";
import type { Conflict, Course, CourseSession, ReferenceData, ReferenceKind, Registration, Role, UserProfile } from "@/types";

type AppState = {
  role: Role; user: UserProfile; setRole: (role: Role) => void; courses: Course[]; registrations: Registration[];
  conflicts: Conflict[]; register: (courseId: string) => void; cancelRegistration: (courseId: string) => void;
  updateRegistration: (id: string, status: Registration["status"]) => void; addCourse: (course: Course) => Promise<void>;
  updateCourse: (course: Course) => Promise<void>; markAttendance: (userId: string, courseId: string, attended: boolean, hours: number) => void;
  resolveConflict: (id: string) => void;
  addSession: (session: CourseSession, courseTitle: string) => Promise<void>;
  referenceData: ReferenceData; addReferenceValue: (kind: ReferenceKind, name: string) => Promise<void>;
};
const Context = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>("administrators");
  const [courses, setCourses] = useState(initialCourses);
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [conflicts, setConflicts] = useState(initialConflicts);
  const [referenceData, setReferenceData] = useState<ReferenceData>({ institutions, subjects, stages, audiences, providers });
  const user = users.find((x) => x.role === role) ?? users[0];
  useEffect(() => {
    let active = true;
    fetch("/api/courses")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt kursus");
        return response.json() as Promise<{ courses: Course[]; mode: "demo" | "database" }>;
      })
      .then(({ courses: databaseCourses, mode }) => {
        if (!active || mode !== "database") return;
        const databaseByTitle = new Map(databaseCourses.map((course) => [course.title, course]));
        const hydratedDemo = initialCourses.map((demoCourse) => {
          const databaseCourse = databaseByTitle.get(demoCourse.title);
          if (!databaseCourse) return demoCourse;
          const demoSessionIds = new Set(demoCourse.sessions.map((session) => session.id));
          const persistedSessions = databaseCourse.sessions
            .filter((session) => !demoSessionIds.has(session.id))
            .map((session) => ({ ...session, courseId: demoCourse.id }));
          return { ...demoCourse, sessions: [...demoCourse.sessions, ...persistedSessions] };
        });
        const demoTitles = new Set(initialCourses.map((course) => course.title));
        setCourses([...hydratedDemo, ...databaseCourses.filter((course) => !demoTitles.has(course.title))]);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/reference-data")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt klasifikatorus");
        return response.json() as Promise<{ data: ReferenceData }>;
      })
      .then(({ data }) => { if (active) setReferenceData(data); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const setRole = (r: Role) => setRoleState(r);
  const register = (courseId: string) => {
    const course = courses.find((x) => x.id === courseId);
    const previous = registrations.find((x) => x.courseId === courseId && x.userId === user.id);
    if (!course || course.approved >= course.capacity || (previous && !["Atcelts", "Noraidīts"].includes(previous.status))) return;
    const status: Registration["status"] = course.approvalRequired ? "Gaida apstiprinājumu" : "Apstiprināts";
    setRegistrations((items) => previous
      ? items.map((item) => item.id === previous.id ? { ...item, status, registeredAt: new Date().toISOString() } : item)
      : [...items, { id: crypto.randomUUID(), courseId, userId: user.id, status, registeredAt: new Date().toISOString() }]);
    setCourses((items) => items.map((x) => x.id === courseId ? { ...x, registered: x.registered + 1, approved: x.approved + (course.approvalRequired ? 0 : 1) } : x));
  };
  const cancelRegistration = (courseId: string) => {
    const registration = registrations.find((item) => item.courseId === courseId && item.userId === user.id);
    if (!registration || registration.status === "Atcelts") return;
    setRegistrations((items) => items.map((item) => item.id === registration.id ? { ...item, status: "Atcelts" } : item));
    setCourses((items) => items.map((course) => course.id === courseId ? {
      ...course,
      registered: Math.max(0, course.registered - 1),
      approved: Math.max(0, course.approved - (["Apstiprināts", "Pabeigts"].includes(registration.status) ? 1 : 0)),
    } : course));
  };
  const updateRegistration = (id: string, status: Registration["status"]) => {
    const registration = registrations.find((item) => item.id === id);
    if (!registration || registration.status === status) return;
    const wasApproved = ["Apstiprināts", "Pabeigts"].includes(registration.status);
    const willBeApproved = ["Apstiprināts", "Pabeigts"].includes(status);
    const wasActive = !["Atcelts", "Noraidīts"].includes(registration.status);
    const willBeActive = !["Atcelts", "Noraidīts"].includes(status);
    setRegistrations((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    setCourses((items) => items.map((course) => course.id === registration.courseId ? {
      ...course,
      registered: Math.max(0, course.registered + Number(willBeActive) - Number(wasActive)),
      approved: Math.max(0, course.approved + Number(willBeApproved) - Number(wasApproved)),
    } : course));
  };
  const addCourse = async (course: Course) => {
    const response = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(course),
    });
    const result = await response.json() as { course?: Course; message?: string };
    if (!response.ok || !result.course) throw new Error(result.message ?? "Neizdevās saglabāt kursu");
    setCourses((items) => [result.course!, ...items]);
  };
  const updateCourse = async (course: Course) => {
    setCourses((items) => items.map((item) => item.id === course.id ? course : item));
  };
  const addSession = async (session: CourseSession, courseTitle: string) => {
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...session, courseTitle }),
    });
    const result = await response.json() as { session?: CourseSession; message?: string };
    if (!response.ok || !result.session) throw new Error(result.message ?? "Neizdevās saglabāt norisi");
    setCourses((items) => items.map((course) => course.id === session.courseId
      ? { ...course, sessions: [...course.sessions, result.session!] }
      : course));
  };
  const markAttendance = (userId: string, courseId: string, attended: boolean, hours: number) => setRegistrations((items) => items.map((r) => r.userId === userId && r.courseId === courseId ? { ...r, attended, hoursCounted: attended ? hours : 0, status: attended ? "Pabeigts" : "Apstiprināts" } : r));
  const resolveConflict = (id: string) => setConflicts((items) => items.map((conflict) => conflict.id === id ? { ...conflict, resolved: true } : conflict));
  const addReferenceValue = async (kind: ReferenceKind, name: string) => {
    const response = await fetch("/api/reference-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name }),
    });
    const result = await response.json() as { message?: string };
    if (!response.ok) throw new Error(result.message ?? "Neizdevās pievienot vērtību");
    setReferenceData((current) => ({
      ...current,
      [kind]: Array.from(new Set([...current[kind], name])).sort((a, b) => a.localeCompare(b, "lv")),
    }));
  };
  const value = useMemo(() => ({ role, user, setRole, courses, registrations, conflicts, register, cancelRegistration, updateRegistration, addCourse, updateCourse, markAttendance, resolveConflict, addSession, referenceData, addReferenceValue }), [role, user, courses, registrations, conflicts, referenceData]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useApp() { const value = useContext(Context); if (!value) throw new Error("useApp jāizmanto AppProvider ietvarā"); return value; }
