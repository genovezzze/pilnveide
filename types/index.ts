export type Role = "pedagogs" | "administrators" | "kursu_vaditajs";
export type CourseType = "Pilnais kurss" | "Obligātais minimums" | "Modulis" | "Atsevišķs kurss";
export type CourseStatus = "Melnraksts" | "Plānots" | "Publicēts" | "Pabeigts" | "Atcelts";
export type RegistrationStatus = "Gaida apstiprinājumu" | "Apstiprināts" | "Noraidīts" | "Atcelts" | "Pabeigts";
export type SessionFormat = "Klātienē" | "Tiešsaistē" | "Hibrīds";
export type ReferenceKind = "institutions" | "subjects" | "stages" | "audiences" | "providers";

export interface ReferenceData {
  institutions: string[];
  subjects: string[];
  stages: string[];
  audiences: string[];
  providers: string[];
}

export interface UserProfile {
  id: string; fullName: string; email: string; role: Role; institution: string;
  subject: string; educationStage: string; phone?: string; completedHours: number;
}
export interface CourseModule {
  id: string; title: string; description: string; hours: number; order: number;
  canBeCombined: boolean; relatedCourseId?: string;
}
export interface CourseSession {
  id: string; courseId: string; moduleId?: string; title: string; start: string; end: string;
  location: string; format: SessionFormat; capacity: number; instructor: string;
  targetAudiences: string[]; status: "Plānots" | "Apstiprināts" | "Pabeigts" | "Atcelts";
}
export interface Course {
  id: string; title: string; description: string; type: CourseType; totalHours: number;
  minimumHours: number; provider: string; instructor: string; status: CourseStatus;
  approvalRequired: boolean; capacity: number; registered: number; approved: number;
  targetAudiences: string[]; educationStages: string[]; subjects: string[];
  modules: CourseModule[]; sessions: CourseSession[]; color: string;
}
export interface Registration {
  id: string; courseId: string; userId: string; status: RegistrationStatus;
  registeredAt: string; note?: string; attended?: boolean; hoursCounted?: number;
}
export interface Conflict {
  id: string; type: "Vadītājs" | "Mērķauditorija" | "Telpa" | "Modulis" | "Pedagogs";
  severity: "Augsta" | "Vidēja" | "Zema"; sessionId: string; relatedSessionId: string;
  description: string; resolved: boolean;
}
