import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import type { Certificate } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ message: "DATABASE_URL nav iestatīts" }, { status: 503 });
  }
  try {
    const sql = getDb();
    const rows = await sql`
      select
        certificate.id::text,
        certificate.user_id::text,
        certificate.course_id::text,
        profile.full_name,
        profile.email,
        course.title,
        coalesce(provider.name, '') as provider,
        coalesce(instructor.full_name, '') as instructor,
        certificate.hours::float8,
        certificate.completed_at
      from certificates certificate
      join user_profiles profile on profile.id = certificate.user_id
      join courses course on course.id = certificate.course_id
      left join providers provider on provider.id = course.provider_id
      left join instructors instructor on instructor.id = course.instructor_id
      where certificate.module_id is null
      order by certificate.completed_at desc
    `;
    const certificates: Certificate[] = rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      courseId: String(row.course_id),
      userName: String(row.full_name),
      userEmail: String(row.email),
      courseTitle: String(row.title),
      provider: String(row.provider),
      instructor: String(row.instructor),
      hours: Number(row.hours),
      completedAt: new Date(String(row.completed_at)).toISOString(),
    }));
    return NextResponse.json({ certificates });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Neizdevās ielādēt apliecinājumus" },
      { status: 500 },
    );
  }
}
