import { db } from "@/db";
import * as t from "@/db/schema";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { openDates, slotsFor } from "./slots";

/* ------------------------------------------------------------------ */
/* Directory                                                           */
/* ------------------------------------------------------------------ */

export type DoctorRow = {
  id: number;
  name: string;
  photo: string;
  specialization: string;
  qualification: string;
  experience: number;
  fee: number;
  rating: number;
  reviewCount: number;
  isAvailable: boolean;
  bio: string;
  licenseNo: string;
  nextSlot: string | null;
  nextDate: string | null;
  reviewDays: number;
};

export async function listDoctors(): Promise<DoctorRow[]> {
  const rows = await db
    .select({
      id: t.doctors.id,
      photo: t.doctors.photo,
      specialization: t.doctors.specialization,
      qualification: t.doctors.qualification,
      experience: t.doctors.experience,
      fee: t.doctors.consultationFee,
      rating: t.doctors.rating,
      reviewCount: t.doctors.reviewCount,
      isAvailable: t.doctors.isAvailable,
      bio: t.doctors.bio,
      licenseNo: t.doctors.licenseNo,
      first: t.users.firstName,
      last: t.users.lastName,
    })
    .from(t.doctors)
    .innerJoin(t.users, eq(t.doctors.userId, t.users.id))
    .orderBy(asc(t.doctors.specialization));

  const out: DoctorRow[] = [];
  for (const r of rows) {
    const dates = await openDates(r.id, 21);
    let nextSlot: string | null = null;
    let nextDate: string | null = null;
    for (const d of dates) {
      const slots = await slotsFor(r.id, d);
      const free = slots.find((s) => !s.taken);
      if (free) {
        nextDate = d;
        nextSlot = free.time;
        break;
      }
    }
    out.push({
      id: r.id,
      name: `Dr. ${r.first} ${r.last}`,
      photo: r.photo,
      specialization: r.specialization,
      qualification: r.qualification,
      experience: r.experience,
      fee: Number(r.fee),
      rating: r.rating,
      reviewCount: r.reviewCount,
      isAvailable: r.isAvailable,
      bio: r.bio,
      licenseNo: r.licenseNo,
      nextSlot,
      nextDate,
      reviewDays: dates.length,
    });
  }
  return out;
}

export async function getDoctor(id: number) {
  const rows = await db
    .select({
      id: t.doctors.id,
      photo: t.doctors.photo,
      specialization: t.doctors.specialization,
      qualification: t.doctors.qualification,
      experience: t.doctors.experience,
      fee: t.doctors.consultationFee,
      rating: t.doctors.rating,
      reviewCount: t.doctors.reviewCount,
      isAvailable: t.doctors.isAvailable,
      bio: t.doctors.bio,
      licenseNo: t.doctors.licenseNo,
      first: t.users.firstName,
      last: t.users.lastName,
      email: t.users.email,
      userId: t.users.id,
    })
    .from(t.doctors)
    .innerJoin(t.users, eq(t.doctors.userId, t.users.id))
    .where(eq(t.doctors.id, id));
  return rows[0];
}

export async function doctorReviews(doctorId: number) {
  return db
    .select({
      id: t.reviews.id,
      rating: t.reviews.rating,
      comment: t.reviews.comment,
      createdAt: t.reviews.createdAt,
      date: t.appointments.appointmentDate,
      patient: sql<string>`concat(${t.users.firstName}, ' ', ${t.users.lastName})`,
    })
    .from(t.reviews)
    .innerJoin(t.appointments, eq(t.appointments.id, t.reviews.appointmentId))
    .innerJoin(t.patients, eq(t.patients.id, t.reviews.patientId))
    .innerJoin(t.users, eq(t.users.id, t.patients.userId))
    .where(eq(t.reviews.doctorId, doctorId))
    .orderBy(desc(t.reviews.createdAt))
    .limit(8);
}

export async function doctorAvailability(doctorId: number) {
  return db
    .select()
    .from(t.availabilities)
    .where(eq(t.availabilities.doctorId, doctorId));
}

/* ------------------------------------------------------------------ */
/* Patient dashboard                                                   */
/* ------------------------------------------------------------------ */

export async function patientHome(patientId: number) {
  const appts = await db
    .select({
      id: t.appointments.id,
      date: t.appointments.appointmentDate,
      time: t.appointments.appointmentTime,
      mode: t.appointments.mode,
      status: t.appointments.status,
      symptoms: t.appointments.symptoms,
      diagnosis: t.appointments.diagnosis,
      meetingLink: t.appointments.meetingLink,
      fee: t.doctors.consultationFee,
      docId: t.doctors.id,
      spec: t.doctors.specialization,
      photo: t.doctors.photo,
      doctor: sql<string>`concat('Dr. ', ${t.users.firstName}, ' ', ${t.users.lastName})`,
    })
    .from(t.appointments)
    .innerJoin(t.doctors, eq(t.doctors.id, t.appointments.doctorId))
    .innerJoin(t.users, eq(t.users.id, t.doctors.userId))
    .where(eq(t.appointments.patientId, patientId))
    .orderBy(desc(t.appointments.appointmentDate), desc(t.appointments.appointmentTime))
    .limit(30);

  const metrics = await db
    .select()
    .from(t.healthMetrics)
    .where(eq(t.healthMetrics.patientId, patientId))
    .orderBy(desc(t.healthMetrics.recordedDate))
    .limit(18);

  const rxs = await db
    .select({
      id: t.prescriptions.id,
      date: t.prescriptions.prescribedDate,
      notes: t.prescriptions.notes,
      appt: t.prescriptions.appointmentId,
      docId: t.doctors.id,
      spec: t.doctors.specialization,
      doctor: sql<string>`concat('Dr. ', ${t.users.firstName}, ' ', ${t.users.lastName})`,
    })
    .from(t.prescriptions)
    .innerJoin(t.doctors, eq(t.doctors.id, t.prescriptions.doctorId))
    .innerJoin(t.users, eq(t.users.id, t.doctors.userId))
    .where(eq(t.prescriptions.patientId, patientId))
    .orderBy(desc(t.prescriptions.prescribedDate))
    .limit(6);

  const rxIds = rxs.map((r) => r.id);
  const items = rxIds.length
    ? await db
        .select()
        .from(t.prescriptionItems)
        .where(inArray(t.prescriptionItems.prescriptionId, rxIds))
    : [];

  const pay = await db
    .select({
      status: t.payments.status,
      amount: t.payments.amount,
      id: t.payments.id,
    })
    .from(t.payments)
    .where(eq(t.payments.patientId, patientId));

  return { appts, metrics, rxs, items, pay };
}

/* ------------------------------------------------------------------ */
/* Doctor console                                                      */
/* ------------------------------------------------------------------ */

export async function doctorHome(doctorId: number) {
  const appts = await db
    .select({
      id: t.appointments.id,
      date: t.appointments.appointmentDate,
      time: t.appointments.appointmentTime,
      mode: t.appointments.mode,
      status: t.appointments.status,
      symptoms: t.appointments.symptoms,
      diagnosis: t.appointments.diagnosis,
      meetingLink: t.appointments.meetingLink,
      patId: t.appointments.patientId,
      patient: sql<string>`concat(${t.users.firstName}, ' ', ${t.users.lastName})`,
      dob: t.patients.dateOfBirth,
      gender: t.patients.gender,
      history: t.patients.medicalHistory,
      phone: t.patients.phone,
    })
    .from(t.appointments)
    .innerJoin(t.patients, eq(t.patients.id, t.appointments.patientId))
    .innerJoin(t.users, eq(t.users.id, t.patients.userId))
    .where(eq(t.appointments.doctorId, doctorId))
    .orderBy(t.appointments.appointmentDate, t.appointments.appointmentTime)
    .limit(40);

  const revenue = await db
    .select({
      total: sql<string>`coalesce(sum(${t.payments.amount}), 0)`,
      count: sql<number>`count(*)::int`,
    })
    .from(t.payments)
    .innerJoin(t.appointments, eq(t.appointments.id, t.payments.appointmentId))
    .where(
      and(
        eq(t.appointments.doctorId, doctorId),
        eq(t.payments.status, "completed"),
      ),
    );

  return { appts, revenue: revenue[0] };
}

/* ------------------------------------------------------------------ */
/* Messaging                                                           */
/* ------------------------------------------------------------------ */

export async function threads(userId: number) {
  const rows = await db
    .select({
      senderId: t.messages.senderId,
      receiverId: t.messages.receiverId,
      content: t.messages.content,
      isRead: t.messages.isRead,
      createdAt: t.messages.createdAt,
    })
    .from(t.messages)
    .where(
      sql`(${t.messages.senderId} = ${userId} or ${t.messages.receiverId} = ${userId})`,
    )
    .orderBy(desc(t.messages.createdAt));

  const map = new Map<
    number,
    { other: number; last: string; lastAt: Date; unread: number; n: number }
  >();

  for (const r of rows) {
    const other = r.senderId === userId ? r.receiverId : r.senderId;
    const hit = map.get(other);
    if (!hit) {
      map.set(other, {
        other,
        last: r.content,
        lastAt: r.createdAt,
        unread:
          r.receiverId === userId && !r.isRead ? 1 : 0,
        n: 1,
      });
    } else {
      hit.n += 1;
      if (r.receiverId === userId && !r.isRead) hit.unread += 1;
    }
  }

  return [...map.values()].sort(
    (a, b) => b.lastAt.getTime() - a.lastAt.getTime(),
  );
}

export async function threadWith(userId: number, otherId: number) {
  return db
    .select({
      id: t.messages.id,
      senderId: t.messages.senderId,
      content: t.messages.content,
      isRead: t.messages.isRead,
      createdAt: t.messages.createdAt,
      appt: t.messages.appointmentId,
    })
    .from(t.messages)
    .where(
      sql`((${t.messages.senderId} = ${userId} and ${t.messages.receiverId} = ${otherId}) or (${t.messages.senderId} = ${otherId} and ${t.messages.receiverId} = ${userId}))`,
    )
    .orderBy(t.messages.createdAt);
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

export async function analytics() {
  const byStatus = await db
    .select({ status: t.appointments.status, n: sql<number>`count(*)::int` })
    .from(t.appointments)
    .groupBy(t.appointments.status);

  const bySpec = await db
    .select({
      spec: t.doctors.specialization,
      n: sql<number>`count(*)::int`,
      revenue: sql<string>`coalesce(sum(${t.payments.amount}), 0)`,
    })
    .from(t.doctors)
    .leftJoin(t.appointments, eq(t.appointments.doctorId, t.doctors.id))
    .leftJoin(t.payments, eq(t.payments.appointmentId, t.appointments.id))
    .groupBy(t.doctors.specialization)
    .orderBy(desc(sql`count(*)::int`));

  const daily = await db
    .select({
      day: t.appointments.appointmentDate,
      n: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${t.appointments.status} = 'completed')::int`,
    })
    .from(t.appointments)
    .where(
      gte(
        t.appointments.appointmentDate,
        sql`current_date - interval '13 days'`,
      ),
    )
    .groupBy(t.appointments.appointmentDate)
    .orderBy(t.appointments.appointmentDate);

  const money = await db
    .select({
      collected: sql<string>`coalesce(sum(amount) filter (where status = 'completed'), 0)`,
      pending: sql<string>`coalesce(sum(amount) filter (where status = 'pending'), 0)`,
      refunded: sql<string>`coalesce(sum(amount) filter (where status = 'refunded'), 0)`,
      n: sql<number>`count(*)::int`,
    })
    .from(t.payments);

  const counts = await db
    .select({
      patients: sql<number>`(select count(*) from patients)::int`,
      doctors: sql<number>`(select count(*) from doctors)::int`,
      messages: sql<number>`(select count(*) from messages)::int`,
      rxs: sql<number>`(select count(*) from prescriptions)::int`,
      metrics: sql<number>`(select count(*) from health_metrics)::int`,
    })
    .from(t.users);

  const reviews = await db
    .select({
      avg: sql<string>`coalesce(avg(${t.reviews.rating}), 0)`,
      n: sql<number>`count(*)::int`,
    })
    .from(t.reviews);

  return {
    byStatus,
    bySpec,
    daily,
    money: money[0],
    counts: counts[0],
    reviews: reviews[0],
  };
}
