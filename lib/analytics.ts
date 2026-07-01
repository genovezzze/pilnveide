import type { Course, Registration } from "@/types";

export const availableSeats = (course: Course) => Math.max(0, course.capacity - course.approved);
export const capacityPercentage = (course: Course) => Math.round((course.approved / course.capacity) * 100);
export const demandLevel = (usage: number) => usage >= 85 ? "Augsts" : usage >= 50 ? "Vidējs" : "Zems";
export const remainingHours = (completed: number, minimum = 36) => Math.max(0, minimum - completed);
export const totalRegistrations = (items: Registration[]) => items.length;
export const approvedRegistrations = (items: Registration[]) => items.filter((x) => ["Apstiprināts", "Pabeigts"].includes(x.status)).length;
export const completedHours = (items: Registration[]) => items.reduce((sum, x) => sum + (x.hoursCounted ?? 0), 0);
export const workloadLevel = (hours: number) => hours > 40 ? "Pārslogots" : hours >= 25 ? "Augsts" : hours >= 9 ? "Normāls" : "Zems";
