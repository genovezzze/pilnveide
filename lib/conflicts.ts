import type { CourseSession, Conflict } from "@/types";

export function sessionsOverlap(a: Pick<CourseSession, "start" | "end">, b: Pick<CourseSession, "start" | "end">) {
  return new Date(a.start) < new Date(b.end) && new Date(a.end) > new Date(b.start);
}

export function detectSessionConflicts(newSession: CourseSession, existing: CourseSession[]): Conflict[] {
  const conflicts: Conflict[] = [];
  existing.filter((s) => s.id !== newSession.id && sessionsOverlap(newSession, s)).forEach((s) => {
    const push = (type: Conflict["type"], severity: Conflict["severity"], description: string) =>
      conflicts.push({ id: `${newSession.id}-${s.id}-${type}`, type, severity, sessionId: newSession.id, relatedSessionId: s.id, description, resolved: false });
    if (s.instructor === newSession.instructor) push("Vadītājs", "Augsta", `${newSession.instructor} vienlaikus vada citu nodarbību.`);
    if (s.targetAudiences.some((x) => newSession.targetAudiences.includes(x))) push("Mērķauditorija", "Augsta", `Nodarbībām pārklājas mērķauditorija.`);
    if (s.location && s.location === newSession.location) push("Telpa", "Vidēja", `Telpa “${s.location}” jau ir aizņemta.`);
    if (s.courseId === newSession.courseId && s.moduleId !== newSession.moduleId) push("Modulis", "Augsta", "Viena kursa moduļi notiek vienlaikus.");
  });
  return conflicts;
}
