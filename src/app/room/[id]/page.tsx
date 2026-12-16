import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { RoomConsole, type RoomProps } from "@/components/RoomConsole";
import { threadWith } from "@/lib/data";
import { getActiveUser } from "@/lib/session";
import { fmt12, fmtDate, money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Consultation room" };

export default async function RoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const apptId = Number.parseInt(id, 10);
  if (!Number.isFinite(apptId)) notFound();

  const user = await getActiveUser();

  const rows = await db
    .select({
      appt: t.appointments,
      doctorUserId: t.doctors.userId,
      doctorPhoto: t.doctors.photo,
      doctorSpec: t.doctors.specialization,
      doctorLicense: t.doctors.licenseNo,
      doctorFee: t.doctors.consultationFee,
      doctorFirst: t.users.firstName,
      doctorLast: t.users.lastName,
      patientUserId: t.patients.userId,
    })
    .from(t.appointments)
    .innerJoin(t.doctors, eq(t.doctors.id, t.appointments.doctorId))
    .innerJoin(t.users, eq(t.users.id, t.doctors.userId))
    .innerJoin(t.patients, eq(t.patients.id, t.appointments.patientId))
    .where(eq(t.appointments.id, apptId));

  if (!rows.length) notFound();
  const r = rows[0];
  const appt = r.appt;

  const iAmPatient = user.role === "patient" && user.patientId === appt.patientId;
  const iAmDoctor = user.role === "doctor" && user.doctorId === appt.doctorId;

  const patUser = (
    await db.select().from(t.users).where(eq(t.users.id, r.patientUserId))
  )[0];
  const doctorName = `Dr. ${r.doctorFirst} ${r.doctorLast}`;
  const patientName = patUser
    ? `${patUser.firstName} ${patUser.lastName}`
    : "Patient";

  const otherUserId = iAmPatient || user.role === "patient" ? r.doctorUserId : r.patientUserId;
  const otherName = iAmPatient || user.role === "patient" ? doctorName : patientName;
  const otherSpec =
    iAmPatient || user.role === "patient" ? r.doctorSpec : "Patient";
  const otherPhoto =
    iAmPatient || user.role === "patient" ? r.doctorPhoto : "/images/patient-selfview.jpg";

  const selfPhoto =
    user.role === "patient" ? "/images/patient-selfview.jpg" : r.doctorPhoto;

  const raw = await threadWith(user.userId, otherUserId);
  const initialMessages: RoomProps["initialMessages"] = raw.slice(-60).map((m) => ({
    id: m.id,
    senderId: m.senderId,
    content: m.content,
    createdAt: new Date(m.createdAt).toISOString(),
  }));

  const props: RoomProps = {
    appointmentId: appt.id,
    status: appt.status,
    meetingLink: appt.meetingLink,
    symptoms: appt.symptoms,
    mode: appt.mode,
    dateLabel: fmtDate(appt.appointmentDate),
    timeLabel: fmt12(appt.appointmentTime),
    activeUserId: user.userId,
    activeRole: user.role,
    activeName: user.fullName,
    otherUserId,
    otherName,
    otherSpec,
    otherPhoto,
    selfPhoto,
    fee: money(r.doctorFee),
    license: r.doctorLicense,
    initialMessages,
    readOnly: !(user.role === "doctor" && iAmDoctor),
  };

  const owns = iAmPatient || iAmDoctor;

  return (
    <main>
      {/* thin paper header so the console reads as a hard cut */}
      <div className="border-b border-rule bg-bone px-5 py-3 md:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href={user.role === "doctor" ? "/console" : "/dashboard"}
            className="microlabel inline-flex items-center gap-1.5 text-graphite hover:text-ink"
          >
            <ArrowLeft size={11} /> CHART
          </Link>
          <span className="microlabel text-ink">
            CONSULTATION ROOM · APPT-{appt.id}
          </span>
          <span className="microlabel ml-auto hidden items-center gap-1.5 text-graphite sm:inline-flex">
            <Lock size={11} /> HIPAA-ALIGNED · SESSION RECORDED FOR THE CHART
          </span>
          {!owns && (
            <span className="microlabel border border-signal px-2 py-1 text-signal">
              OBSERVING — READ ONLY
            </span>
          )}
        </div>
      </div>

      <RoomConsole {...props} />
    </main>
  );
}
