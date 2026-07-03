import { SessionForm } from "@/components/calendar/session-form";

export default async function EditCalendarSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SessionForm id={id} />;
}
