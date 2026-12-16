import { openDates, slotsFor } from "@/lib/slots";

/** Open dates + slot grid for one clinician on one date. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const doctorId = Number.parseInt(url.searchParams.get("doctor") ?? "", 10);
  const date = url.searchParams.get("date");

  if (!Number.isFinite(doctorId)) {
    return Response.json({ error: "doctor required" }, { status: 400 });
  }

  const dates = await openDates(doctorId, 21);
  const active = date && dates.includes(date) ? date : dates[0];
  const slots = active ? await slotsFor(doctorId, active) : [];

  return Response.json({ dates, date: active ?? null, slots });
}
