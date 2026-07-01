import type { Role } from "@/types";
export const permissions = {
  pedagogs: ["courses:read", "registrations:own", "progress:own"],
  kursu_vaditajs: ["courses:assigned", "participants:assigned", "attendance:write"],
  administrators: ["courses:write", "registrations:approve", "analytics:read", "conflicts:manage"],
} satisfies Record<Role, string[]>;
export function hasPermission(role: Role, permission: string) { return permissions[role].includes(permission); }
