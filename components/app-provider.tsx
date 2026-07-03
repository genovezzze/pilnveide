"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { audiences, institutions, professionalRoles, providers, stages, subjects, users } from "@/lib/mock-data";
import type { AppNotification, AttendanceRecord, Certificate, Conflict, Course, CourseSession, PlatformSettings, ReferenceData, ReferenceKind, Registration, Role, TeacherInput, UserProfile } from "@/types";

type AppState = {
  role: Role; user: UserProfile; setRole: (role: Role) => void;
  selectedProfileId: string; setSelectedProfileId: (id: string) => void;
  courses: Course[]; registrations: Registration[];
  conflicts: Conflict[]; register: (courseId: string, userId?: string) => Promise<void>; cancelRegistration: (courseId: string, userId?: string) => Promise<void>;
  updateRegistration: (id: string, status: Registration["status"]) => Promise<void>; addCourse: (course: Course) => Promise<void>;
  updateCourse: (course: Course) => Promise<void>; deleteCourse: (id: string) => Promise<void>;
  attendanceRecords: AttendanceRecord[];
  certificates: Certificate[];
  notifications: AppNotification[];
  markNotificationRead: (id: string) => Promise<void>;
  settings: PlatformSettings;
  updateSettings: (settings: PlatformSettings) => Promise<void>;
  markAttendance: (userId: string, sessionId: string, attended: boolean) => Promise<void>;
  resolveConflict: (id: string) => Promise<void>;
  addSession: (session: CourseSession, courseTitle: string) => Promise<void>;
  updateSession: (session: CourseSession, courseTitle: string) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  referenceData: ReferenceData; addReferenceValue: (kind: ReferenceKind, name: string) => Promise<void>;
  updateReferenceValue: (kind: ReferenceKind, oldName: string, name: string) => Promise<void>;
  deleteReferenceValue: (kind: ReferenceKind, name: string) => Promise<void>;
  teachers: UserProfile[]; addTeachers: (teachers: TeacherInput[]) => Promise<void>;
  updateTeacher: (teacher: TeacherInput & { id: string; isActive: boolean }) => Promise<void>;
};
const Context = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>("administrators");
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({ annualMinimum: 36, conflictDetection: true, emailNotifications: false, checkedQuestions: [] });
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [referenceData, setReferenceData] = useState<ReferenceData>({ institutions, subjects, stages, audiences, providers, professionalRoles });
  const previewProfiles = role === "kursu_vaditajs"
    ? teachers.filter((teacher) => teacher.isActive !== false && teacher.roles?.includes("Kursu vadītājs"))
    : teachers.filter((teacher) => teacher.isActive !== false);
  const databasePreviewUser = previewProfiles.find((teacher) => teacher.id === selectedProfileId) ?? previewProfiles[0];
  const user = role === "administrators"
    ? users.find((item) => item.role === "administrators") ?? users[0]
    : databasePreviewUser ?? users.find((item) => item.role === role) ?? users[0];
  const reloadCourses = async () => {
    const response = await fetch("/api/courses");
    const result = await response.json() as { courses?: Course[]; mode?: "demo" | "database"; message?: string };
    if (!response.ok || result.mode !== "database" || !result.courses) {
      throw new Error(result.message ?? "Neizdevās ielādēt kursus");
    }
    setCourses(result.courses);
  };
  const reloadRegistrations = async () => {
    const response = await fetch("/api/registrations");
    const result = await response.json() as { registrations?: Registration[]; message?: string };
    if (!response.ok || !result.registrations) {
      throw new Error(result.message ?? "Neizdevās ielādēt pieteikumus");
    }
    setRegistrations(result.registrations);
  };
  const reloadNotifications = async () => {
    const response = await fetch("/api/notifications");
    const result = await response.json() as { notifications?: AppNotification[]; message?: string };
    if (!response.ok || !result.notifications) {
      throw new Error(result.message ?? "Neizdevās ielādēt paziņojumus");
    }
    setNotifications(result.notifications);
  };
  const reloadConflicts = async () => {
    const response = await fetch("/api/conflicts");
    const result = await response.json() as { conflicts?: Conflict[]; message?: string };
    if (!response.ok || !result.conflicts) throw new Error(result.message ?? "Neizdevās ielādēt konfliktus");
    setConflicts(result.conflicts);
  };
  useEffect(() => {
    let active = true;
    fetch("/api/courses")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt kursus");
        return response.json() as Promise<{ courses: Course[]; mode: "demo" | "database" }>;
      })
      .then(({ courses: databaseCourses, mode }) => {
        if (!active || mode !== "database") return;
        setCourses(databaseCourses);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt iestatījumus");
        return response.json() as Promise<{ settings: PlatformSettings }>;
      })
      .then(({ settings: databaseSettings }) => { if (active) setSettings(databaseSettings); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/conflicts")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt konfliktus");
        return response.json() as Promise<{ conflicts: Conflict[] }>;
      })
      .then(({ conflicts: databaseConflicts }) => { if (active) setConflicts(databaseConflicts); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/notifications")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt paziņojumus");
        return response.json() as Promise<{ notifications: AppNotification[] }>;
      })
      .then(({ notifications: databaseNotifications }) => { if (active) setNotifications(databaseNotifications); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/registrations")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt pieteikumus");
        return response.json() as Promise<{ registrations: Registration[] }>;
      })
      .then(({ registrations: databaseRegistrations }) => { if (active) setRegistrations(databaseRegistrations); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/attendance")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt apmeklējumu");
        return response.json() as Promise<{ attendance: AttendanceRecord[] }>;
      })
      .then(({ attendance }) => { if (active) setAttendanceRecords(attendance); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/certificates")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt apliecinājumus");
        return response.json() as Promise<{ certificates: Certificate[] }>;
      })
      .then(({ certificates: databaseCertificates }) => { if (active) setCertificates(databaseCertificates); })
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
  useEffect(() => {
    let active = true;
    fetch("/api/teachers")
      .then(async (response) => {
        if (!response.ok) throw new Error("Neizdevās ielādēt pedagogus");
        return response.json() as Promise<{ teachers: UserProfile[] }>;
      })
      .then(({ teachers: databaseTeachers }) => { if (active) setTeachers(databaseTeachers); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const setRole = (r: Role) => {
    setRoleState(r);
    setSelectedProfileId("");
  };
  const register = async (courseId: string, userId?: string) => {
    const databaseUserId = userId ?? teachers.find((teacher) => teacher.email.toLocaleLowerCase("lv-LV") === user.email.toLocaleLowerCase("lv-LV"))?.id;
    if (!databaseUserId) throw new Error("Pedagoga profils datubāzē nav atrasts");
    const response = await fetch("/api/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, userId: databaseUserId }),
    });
    const result = await response.json() as { registrations?: Registration[]; message?: string };
    if (!response.ok || !result.registrations) throw new Error(result.message ?? "Neizdevās izveidot pieteikumu");
    setRegistrations(result.registrations);
    await Promise.all([reloadCourses(), reloadNotifications()]);
  };
  const cancelRegistration = async (courseId: string, userId?: string) => {
    const databaseUserId = userId ?? teachers.find((teacher) => teacher.email.toLocaleLowerCase("lv-LV") === user.email.toLocaleLowerCase("lv-LV"))?.id;
    const registration = registrations.find((item) => item.courseId === courseId && item.userId === databaseUserId);
    if (!registration) throw new Error("Pieteikums nav atrasts");
    await updateRegistration(registration.id, "Atcelts");
  };
  const updateRegistration = async (id: string, status: Registration["status"]) => {
    const response = await fetch("/api/registrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const result = await response.json() as { registrations?: Registration[]; message?: string };
    if (!response.ok || !result.registrations) throw new Error(result.message ?? "Neizdevās atjaunināt pieteikumu");
    setRegistrations(result.registrations);
    await Promise.all([reloadCourses(), reloadNotifications()]);
  };
  const addCourse = async (course: Course) => {
    const response = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(course),
    });
    const result = await response.json() as { course?: Course; message?: string };
    if (!response.ok || !result.course) throw new Error(result.message ?? "Neizdevās saglabāt kursu");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const updateCourse = async (course: Course) => {
    const response = await fetch("/api/courses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(course),
    });
    const result = await response.json() as { id?: string; message?: string };
    if (!response.ok || !result.id) throw new Error(result.message ?? "Neizdevās atjaunināt kursu");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const deleteCourse = async (id: string) => {
    const response = await fetch(`/api/courses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const result = await response.json() as { id?: string; message?: string };
    if (!response.ok || !result.id) throw new Error(result.message ?? "Neizdevās dzēst kursu");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const addSession = async (session: CourseSession, courseTitle: string) => {
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...session, courseTitle }),
    });
    const result = await response.json() as { session?: CourseSession; message?: string };
    if (!response.ok || !result.session) throw new Error(result.message ?? "Neizdevās saglabāt norisi");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const updateSession = async (session: CourseSession, courseTitle: string) => {
    const response = await fetch("/api/sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...session, courseTitle }),
    });
    const result = await response.json() as { id?: string; message?: string };
    if (!response.ok || !result.id) throw new Error(result.message ?? "Neizdevās atjaunināt norisi");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const deleteSession = async (id: string) => {
    const response = await fetch(`/api/sessions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const result = await response.json() as { id?: string; message?: string };
    if (!response.ok || !result.id) throw new Error(result.message ?? "Neizdevās dzēst norisi");
    await Promise.all([reloadCourses(), reloadConflicts()]);
  };
  const markAttendance = async (userId: string, sessionId: string, attended: boolean) => {
    const response = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, sessionId, attended }),
    });
    const result = await response.json() as { attendance?: AttendanceRecord[]; message?: string };
    if (!response.ok || !result.attendance) throw new Error(result.message ?? "Neizdevās saglabāt apmeklējumu");
    setAttendanceRecords(result.attendance);
    await Promise.all([
      reloadRegistrations(),
      fetch("/api/teachers")
        .then(async (teachersResponse) => {
          const teachersResult = await teachersResponse.json() as { teachers?: UserProfile[]; message?: string };
          if (!teachersResponse.ok || !teachersResult.teachers) throw new Error(teachersResult.message ?? "Neizdevās atjaunināt pedagogu stundas");
          setTeachers(teachersResult.teachers);
        }),
      fetch("/api/certificates")
        .then(async (certificatesResponse) => {
          const certificatesResult = await certificatesResponse.json() as { certificates?: Certificate[]; message?: string };
          if (!certificatesResponse.ok || !certificatesResult.certificates) throw new Error(certificatesResult.message ?? "Neizdevās atjaunināt apliecinājumus");
          setCertificates(certificatesResult.certificates);
        }),
      reloadNotifications(),
    ]);
  };
  const markNotificationRead = async (id: string) => {
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isRead: true }),
    });
    const result = await response.json() as { notifications?: AppNotification[]; message?: string };
    if (!response.ok || !result.notifications) throw new Error(result.message ?? "Neizdevās atjaunināt paziņojumu");
    setNotifications(result.notifications);
  };
  const updateSettings = async (nextSettings: PlatformSettings) => {
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSettings),
    });
    const result = await response.json() as { settings?: PlatformSettings; message?: string };
    if (!response.ok || !result.settings) throw new Error(result.message ?? "Neizdevās saglabāt iestatījumus");
    setSettings(result.settings);
  };
  const resolveConflict = async (id: string) => {
    const response = await fetch("/api/conflicts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, resolved: true }),
    });
    const result = await response.json() as { conflicts?: Conflict[]; message?: string };
    if (!response.ok || !result.conflicts) throw new Error(result.message ?? "Neizdevās atrisināt konfliktu");
    setConflicts(result.conflicts);
  };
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
  const updateReferenceValue = async (kind: ReferenceKind, oldName: string, name: string) => {
    const response = await fetch("/api/reference-data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, oldName, name }),
    });
    const result = await response.json() as { message?: string };
    if (!response.ok) throw new Error(result.message ?? "Neizdevās labot vērtību");
    const replace = (value: string) => value === oldName ? name : value;
    setReferenceData((current) => ({
      ...current,
      [kind]: current[kind].map(replace).sort((a, b) => a.localeCompare(b, "lv")),
    }));
    setCourses((current) => current.map((course) => ({
      ...course,
      provider: kind === "providers" ? replace(course.provider) : course.provider,
      subjects: kind === "subjects" ? course.subjects.map(replace) : course.subjects,
      educationStages: kind === "stages" ? course.educationStages.map(replace) : course.educationStages,
      targetAudiences: kind === "audiences" ? course.targetAudiences.map(replace) : course.targetAudiences,
    })));
    setTeachers((current) => current.map((teacher) => ({
      ...teacher,
      institution: kind === "institutions" ? replace(teacher.institution) : teacher.institution,
      subject: kind === "subjects" ? replace(teacher.subject) : teacher.subject,
      educationStage: kind === "stages" ? replace(teacher.educationStage) : teacher.educationStage,
      institutions: kind === "institutions" ? teacher.institutions?.map(replace) : teacher.institutions,
      subjects: kind === "subjects" ? teacher.subjects?.map(replace) : teacher.subjects,
      educationStages: kind === "stages" ? teacher.educationStages?.map(replace) : teacher.educationStages,
      roles: kind === "professionalRoles" ? teacher.roles?.map(replace) : teacher.roles,
    })));
  };
  const deleteReferenceValue = async (kind: ReferenceKind, name: string) => {
    const response = await fetch("/api/reference-data", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name }),
    });
    const result = await response.json() as { message?: string };
    if (!response.ok) throw new Error(result.message ?? "Neizdevās dzēst vērtību");
    setReferenceData((current) => ({
      ...current,
      [kind]: current[kind].filter((value) => value !== name),
    }));
  };
  const addTeachers = async (items: TeacherInput[]) => {
    const response = await fetch("/api/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teachers: items }),
    });
    const result = await response.json() as { teachers?: UserProfile[]; message?: string };
    if (!response.ok || !result.teachers) throw new Error(result.message ?? "Neizdevās saglabāt pedagogus");
    setTeachers((current) => {
      const byId = new Map(current.map((teacher) => [teacher.id, teacher]));
      result.teachers!.forEach((teacher) => byId.set(teacher.id, teacher));
      return [...byId.values()].sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.fullName.localeCompare(b.fullName, "lv"));
    });
  };
  const updateTeacher = async (teacher: TeacherInput & { id: string; isActive: boolean }) => {
    const response = await fetch("/api/teachers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(teacher),
    });
    const result = await response.json() as { teacher?: UserProfile; message?: string };
    if (!response.ok || !result.teacher) throw new Error(result.message ?? "Neizdevās saglabāt pedagogu");
    setTeachers((current) => current
      .map((item) => item.id === result.teacher!.id ? result.teacher! : item)
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.fullName.localeCompare(b.fullName, "lv")));
  };
  const value = useMemo(() => ({ role, user, setRole, selectedProfileId, setSelectedProfileId, courses, registrations, attendanceRecords, certificates, notifications, markNotificationRead, settings, updateSettings, conflicts, register, cancelRegistration, updateRegistration, addCourse, updateCourse, deleteCourse, markAttendance, resolveConflict, addSession, updateSession, deleteSession, referenceData, addReferenceValue, updateReferenceValue, deleteReferenceValue, teachers, addTeachers, updateTeacher }), [role, user, selectedProfileId, courses, registrations, attendanceRecords, certificates, notifications, settings, conflicts, referenceData, teachers]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useApp() { const value = useContext(Context); if (!value) throw new Error("useApp jāizmanto AppProvider ietvarā"); return value; }
