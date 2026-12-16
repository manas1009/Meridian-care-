import { db } from "@/db";
import * as t from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { dayName, toISO } from "./format";

const toMin = (hhmmss: string) => {
  const [h, m] = hhmmss.split(":").map(Number);
  return h * 60 + (m || 0);
};
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}:00`;

export type Slot = { time: string; taken: boolean };

/**
 * Derives the bookable slots for a doctor on a date from their Availability
 * rows, then marks the ones already consumed by a live appointment.
 */
export async function slotsFor(
  doctorId: number,
  isoDate: string,
): Promise<Slot[]> {
  const day = dayName(isoDate);
  const rows = await db
    .select()
    .from(t.availabilities)
    .where(
      and(eq(t.availabilities.doctorId, doctorId), eq(t.availabilities.day, day)),
    );

  if (!rows.length) return [];

  const booked = await db
    .select({ time: t.appointments.appointmentTime })
    .from(t.appointments)
    .where(
      and(
        eq(t.appointments.doctorId, doctorId),
        eq(t.appointments.appointmentDate, isoDate),
        inArray(t.appointments.status, ["scheduled", "confirmed", "in_progress"]),
      ),
    );
  const taken = new Set(booked.map((b) => b.time.slice(0, 5)));

  const out: Slot[] = [];
  for (const r of rows) {
    const start = toMin(r.startTime);
    const end = toMin(r.endTime);
    for (let m = start; m + r.slotDuration <= end; m += r.slotDuration) {
      const time = toHHMM(m);
      out.push({ time, taken: taken.has(time.slice(0, 5)) });
    }
  }
  out.sort((a, b) => a.time.localeCompare(b.time));
  return out;
}

/** Next five open dates for a doctor (their active weekdays only). */
export async function openDates(doctorId: number, count = 14) {
  const avail = await db
    .select({ day: t.availabilities.day })
    .from(t.availabilities)
    .where(
      and(
        eq(t.availabilities.doctorId, doctorId),
        eq(t.availabilities.isActive, true),
      ),
    );
  const days = new Set(avail.map((a) => a.day));
  const out: string[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = 1; i <= count && out.length < 6; i++) {
    const d = new Date(cursor);
    d.setDate(d.getDate() + i);
    if (days.has(dayName(toISO(d)))) out.push(toISO(d));
  }
  return out;
}
