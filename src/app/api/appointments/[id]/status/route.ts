import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";

const ALLOWED = [
  "scheduled",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
];

/** Drive the appointment state machine (join call → complete / cancel / no-show). */
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const apptId = Number.parseInt(id, 10);
  if (!Number.isFinite(apptId)) {
    return Response.json({ error: "Bad id" }, { status: 400 });
  }

  const user = await getActiveUser();
  const b = await req.json().catch(() => ({}));
  const status = String(b.status ?? "");
  if (!ALLOWED.includes(status)) {
    return Response.json({ error: "Unknown status." }, { status: 400 });
  }

  const appt = (
    await db.select().from(t.appointments).where(eq(t.appointments.id, apptId))
  )[0];
  if (!appt) {
    return Response.json({ error: "Unknown appointment." }, { status: 404 });
  }

  const owns =
    (user.role === "patient" && user.patientId === appt.patientId) ||
    (user.role === "doctor" && user.doctorId === appt.doctorId) ||
    user.role === "admin";
  if (!owns) {
    return Response.json({ error: "Not your appointment." }, { status: 403 });
  }

  const [updated] = await db
    .update(t.appointments)
    .set({ status, updatedAt: new Date() })
    .where(eq(t.appointments.id, apptId))
    .returning();

  return Response.json({ ok: true, status: updated.status });
}
