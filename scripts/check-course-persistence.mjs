import { neon } from "@neondatabase/serverless";

const payload = {
  id: "temporary",
  title: "Pagaidu persistences pārbaude",
  description: "Automātiski izveidots pagaidu kurss Neon saglabāšanas pārbaudei.",
  type: "Atsevišķs kurss",
  totalHours: 4,
  minimumHours: 4,
  provider: "Ventspils Digitālais centrs",
  instructor: "Sandra Ozola",
  status: "Melnraksts",
  approvalRequired: true,
  capacity: 10,
  targetAudiences: ["Jauktas grupas"],
  educationStages: ["Pamatskola"],
  subjects: ["Digitālās prasmes"],
  modules: [],
  sessions: [],
  color: "#2d72a8",
  registered: 0,
  approved: 0,
};

let courseId;
try {
  const createResponse = await fetch("http://localhost:3000/api/courses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const created = await createResponse.json();
  if (!createResponse.ok || !created.course?.id) throw new Error(created.message ?? "POST neizdevās");
  courseId = created.course.id;

  const sessionResponse = await fetch("http://localhost:3000/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      courseId,
      courseTitle: payload.title,
      title: "Pagaidu kalendāra norise",
      start: "2031-01-15T07:00:00.000Z",
      end: "2031-01-15T09:00:00.000Z",
      location: "Testa telpa",
      format: "Klātienē",
      capacity: 10,
      instructor: payload.instructor,
      targetAudiences: payload.targetAudiences,
    }),
  });
  const sessionResult = await sessionResponse.json();
  if (!sessionResponse.ok || !sessionResult.session?.id) {
    throw new Error(sessionResult.message ?? "Norises POST neizdevās");
  }

  const listResponse = await fetch("http://localhost:3000/api/courses");
  const listed = await listResponse.json();
  const persistedCourse = listed.courses?.find((course) => course.id === courseId);
  if (!listResponse.ok || !persistedCourse) {
    throw new Error("Saglabātais kurss nav atrodams jaunā GET pieprasījumā");
  }
  if (!persistedCourse.sessions?.some((session) => session.id === sessionResult.session.id)) {
    throw new Error("Saglabātā norise nav atrodama jaunā GET pieprasījumā");
  }
  console.log("COURSE_AND_CALENDAR_PERSISTENCE_OK");
} finally {
  if (courseId) {
    const sql = neon(process.env.DATABASE_URL);
    await sql`delete from courses where id = ${courseId}::uuid`;
  }
}
