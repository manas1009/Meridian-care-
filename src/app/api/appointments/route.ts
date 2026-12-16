import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";
import { slotsFor } from "@/lib/slots";

/** Create an appointment + its pending/completed payment. */
export async function POST(req: Request) {
  const user = await getActiveUser();
  if (user.role !== "patient" || !user.patientId) {
    return Response.json(
      { error: "Sign in as a patient to book." },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => ({}));
  const doctorId = Number(body.doctorId);
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  const mode = ["video", "chat", "phone"].includes(body.mode)
    ? body.mode
    : "video";
  const symptoms = String(body.symptoms ?? "").trim();

  if (!Number.isFinite(doctorId) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}/.test(time)) {
    return Response.json({ error: "Missing booking details." }, { status: 400 });
  }
  if (symptoms.length < 12) {
    return Response.json(
      { error: "Describe your symptoms in at least 12 characters." },
      { status: 400 },
    );
  }

  const slots = await slotsFor(doctorId, date);
  const match = slots.find((s) => s.time.slice(0, 5) === time.slice(0, 5));
  if (!match || match.taken) {
    return Response.json(
      { error: "That slot has just been taken — pick another." },
      { status: 409 },
    );
  }

  const doc = (
    await db.select().from(t.doctors).where(eq(t.doctors.id, doctorId))
  )[0];
  if (!doc) {
    return Response.json({ error: "Unknown clinician." }, { status: 404 });
  }

  const meetingLink = `https://meet.meridian.care/room/${Date.now()
    .toString(36)}-${doctorId}`;

  const [appt] = await db
    .insert(t.appointments)
    .values({
      patientId: user.patientId,
      doctorId,
      appointmentDate: date,
      appointmentTime: time.length === 5 ? `${time}:00` : time,
      mode,
      status: "confirmed",
      symptoms,
      meetingLink,
    })
    .returning();

  await db.insert(t.payments).values({
    appointmentId: appt.id,
    patientId: user.patientId,
    amount: doc.consultationFee,
    paymentId: `pay_${appt.id.toString(36).toUpperCase()}${appt.id}`,
    status: "completed",
    paymentDate: new Date(),
  });

  return Response.json({ ok: true, id: appt.id, meetingLink });
}
