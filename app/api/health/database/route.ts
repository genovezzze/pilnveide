import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json(
      { ok: false, mode: "demo", message: "DATABASE_URL nav iestatīts" },
      { status: 503 },
    );
  }

  try {
    const sql = getDb();
    const [result] = await sql`
      select
        current_database() as database,
        now() as checked_at,
        to_regclass('public.courses') is not null as schema_ready
    `;
    return NextResponse.json({ ok: true, provider: "neon", ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, provider: "neon", message: error instanceof Error ? error.message : "Neizdevās pieslēgties datubāzei" },
      { status: 503 },
    );
  }
}
