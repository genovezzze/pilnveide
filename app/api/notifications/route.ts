import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { AppNotification, Role } from "@/types";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  id: z.string().uuid(),
  isRead: z.boolean(),
});

const roles: Record<string, Role> = {
  administrators: "administrators",
  pedagogs: "pedagogs",
  kursu_vaditajs: "kursu_vaditajs",
};

async function loadNotifications(): Promise<AppNotification[]> {
  const sql = getDb();
  const rows = await sql`
    select id::text, user_id::text, recipient_role, title, message, href, is_read, created_at
    from notifications
    order by created_at desc
    limit 200
  `;
  return rows.map((row) => ({
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    recipientRole: row.recipient_role ? roles[String(row.recipient_role)] : undefined,
    title: String(row.title),
    message: String(row.message),
    href: String(row.href),
    isRead: Boolean(row.is_read),
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    return NextResponse.json({ notifications: await loadNotifications() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt paziņojumus" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Paziņojuma dati nav derīgi" }, { status: 400 });
  }
  try {
    const sql = getDb();
    const rows = await sql`
      update notifications
      set is_read = ${parsed.data.isRead}
      where id = ${parsed.data.id}::uuid
      returning id
    `;
    if (!rows.length) {
      return NextResponse.json({ message: "Paziņojums nav atrasts" }, { status: 404 });
    }
    return NextResponse.json({ notifications: await loadNotifications() });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās atjaunināt paziņojumu" },
      { status: 500 },
    );
  }
}
