export type Role = "pedagogs" | "administrators" | "kursu_vaditajs";
export type ProfessionalRole = string;
export type CourseType = "Pilnais kurss" | "Obligātais minimums" | "Modulis" | "Atsevišķs kurss";
export type CourseStatus = "Melnraksts" | "Plānots" | "Publicēts" | "Pabeigts" | "Atcelts";
export type RegistrationStatus = "Gaida apstiprinājumu" | "Apstiprināts" | "Gaidīšanas rindā" | "Noraidīts" | "Atcelts" | "Pabeigts";
export type SessionFormat = "Klātienē" | "Tiešsaistē" | "Hibrīds";
export type ReferenceKind = "institutions" | "subjects" | "stages" | "audiences" | "providers" | "professionalRoles";

export interface ReferenceData {
  institutions: string[];
  subjects: string[];
  stages: string[];
  audiences: string[];
  providers: string[];
  professionalRoles: string[];
}

export interface UserProfile {
  id: string; fullName: string; email: string; role: Role; institution: string;
  institutions?: string[]; subject: string; subjects?: string[];
  educationStage: string; educationStages?: string[]; roles?: ProfessionalRole[];
  phone?: string; completedHours: number; isActive?: boolean;
}

export type TeacherInput = Pick<UserProfile, "fullName" | "email" | "phone"> & {
  institutions: string[];
  subjects: string[];
  educationStages: string[];
  roles: ProfessionalRole[];
};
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
export interface AttendanceRecord {
  id: string; sessionId: string; courseId: string; userId: string;
  attended: boolean; hoursCounted: number; notes?: string;
}
export interface Certificate {
  id: string; userId: string; courseId: string; userName: string; userEmail: string;
  courseTitle: string; provider: string; instructor: string;
  hours: number; completedAt: string;
}
export interface AppNotification {
  id: string; userId?: string; recipientRole?: Role;
  title: string; message: string; href: string; isRead: boolean; createdAt: string;
}
export interface PlatformSettings {
  annualMinimum: number;
  conflictDetection: boolean;
  emailNotifications: boolean;
  checkedQuestions: number[];
}
export interface Conflict {
  id: string; type: "Vadītājs" | "Mērķauditorija" | "Telpa" | "Modulis" | "Pedagogs";
  severity: "Augsta" | "Vidēja" | "Zema"; sessionId: string; relatedSessionId: string;
  description: string; resolved: boolean;
}
