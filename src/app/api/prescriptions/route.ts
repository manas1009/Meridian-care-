import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";

type Item = {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
};

/** Clinician writes a prescription during a consultation. */
export async function POST(req: Request) {
  const user = await getActiveUser();
  if (user.role !== "doctor" || !user.doctorId) {
    return Response.json(
      { error: "Clinician account required to prescribe." },
      { status: 403 },
    );
  }

  const b = await req.json().catch(() => ({}));
  const appointmentId = Number(b.appointmentId);
  const items: Item[] = Array.isArray(b.items) ? b.items : [];

  const clean = items
    .map((i) => ({
      medicineName: String(i.medicineName ?? "").trim(),
      dosage: String(i.dosage ?? "").trim(),
      frequency: String(i.frequency ?? "").trim(),
      duration: String(i.duration ?? "").trim(),
      instructions: String(i.instructions ?? "").trim(),
    }))
    .filter((i) => i.medicineName && i.dosage && i.frequency && i.duration);

  if (!Number.isFinite(appointmentId) || clean.length === 0) {
    return Response.json(
      { error: "An appointment and at least one complete item are required." },
      { status: 400 },
    );
  }

  const appt = (
    await db
      .select()
      .from(t.appointments)
      .where(eq(t.appointments.id, appointmentId))
  )[0];
  if (!appt) {
    return Response.json({ error: "Unknown appointment." }, { status: 404 });
  }
  if (appt.doctorId !== user.doctorId) {
    return Response.json({ error: "Not your patient." }, { status: 403 });
  }

  const [rx] = await db
    .insert(t.prescriptions)
    .values({
      appointmentId,
      patientId: appt.patientId,
      doctorId: user.doctorId,
      prescribedDate: new Date().toISOString().slice(0, 10),
      notes: String(b.notes ?? "").slice(0, 1000),
    })
    .returning();

  await db.insert(t.prescriptionItems).values(
    clean.map((i) => ({ ...i, prescriptionId: rx.id })),
  );

  return Response.json({ ok: true, id: rx.id });
}
