import { db } from "@/db";
import * as t from "@/db/schema";
import { getActiveUser } from "@/lib/session";

const num = (v: unknown) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Log a home health reading against the active patient's chart. */
export async function POST(req: Request) {
  const user = await getActiveUser();
  if (user.role !== "patient" || !user.patientId) {
    return Response.json({ error: "Patient account required." }, { status: 403 });
  }

  const b = await req.json().catch(() => ({}));
  const row = {
    patientId: user.patientId,
    bpSystolic: num(b.systolic),
    bpDiastolic: num(b.diastolic),
    heartRate: num(b.heartRate),
    temperature: num(b.temperature),
    weight: num(b.weight),
    bloodSugar: num(b.bloodSugar),
    oxygenLevel: num(b.oxygen),
    notes: String(b.notes ?? "").slice(0, 400),
  };

  if (!row.bpSystolic && !row.heartRate && !row.oxygenLevel && !row.weight) {
    return Response.json(
      { error: "Enter at least one reading." },
      { status: 400 },
    );
  }

  const [saved] = await db.insert(t.healthMetrics).values(row).returning();
  return Response.json({ ok: true, id: saved.id });
}
