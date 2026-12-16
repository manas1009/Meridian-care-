import Link from "next/link";
import { ArrowRight, CalendarClock, Stethoscope } from "lucide-react";
import { Section, Chip, Counter, Reveal } from "@/components/bits";
import { StatusControl } from "@/components/StatusControl";
import { doctorHome } from "@/lib/data";
import { getActiveUser } from "@/lib/session";
import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { age, fmt12, fmtDate, money, relDay, MODE_META } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clinician console" };

export default async function ConsolePage() {
  const user = await getActiveUser();

  if (user.role !== "doctor" || !user.doctorId) {
    return (
      <main className="mx-auto max-w-[760px] px-5 py-24 md:px-10">
        <div className="microlabel text-signal">ROLE MISMATCH</div>
        <h1 className="mt-4 text-[clamp(2rem,5vw,3.2rem)] leading-tight text-ink-deep">
          This is the clinician console.
        </h1>
        <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-graphite">
          You are signed in as a patient. Use the account selector on the
          identity strip to switch to Dr. Amara Okafor or Dr. Ravi Menon, or open
          your own chart instead.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="microlabel inline-flex items-center gap-2 bg-ink px-5 py-3 text-bone hover:bg-ink-mid"
          >
            OPEN PATIENT CHART <ArrowRight size={12} />
          </Link>
          <Link
            href="/book"
            className="microlabel inline-flex items-center gap-2 border border-rule px-5 py-3 text-graphite hover:border-ink hover:text-ink"
          >
            BOOK A VISIT
          </Link>
        </div>
      </main>
    );
  }

  const doctorId = user.doctorId;
  const { appts, revenue } = await doctorHome(doctorId);

  const profile = (
    await db
      .select()
      .from(t.doctors)
      .innerJoin(t.users, eq(t.users.id, t.doctors.userId))
      .where(eq(t.doctors.id, doctorId))
  )[0];

  const availability = await db
    .select()
    .from(t.availabilities)
    .where(eq(t.availabilities.doctorId, doctorId));

  const todayISO = new Date().toISOString().slice(0, 10);
  const today = appts.filter((a) => a.date === todayISO);
  const queue = appts
    .filter((a) => a.date >= todayISO && a.date !== todayISO)
    .filter((a) => ["scheduled", "confirmed", "in_progress"].includes(a.status))
    .slice(0, 8);
  const doneCount = appts.filter((a) => a.status === "completed").length;

  return (
    <main>
      {/* --------------------------------------------------- identity */}
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§10</span> CLINICIAN CONSOLE —{" "}
            {profile?.doctors.licenseNo ?? ""}
          </div>

          <div className="mt-5 grid grid-cols-12 gap-x-6 gap-y-7">
            <div className="col-span-12 lg:col-span-7">
              <h1 className="text-[clamp(2.2rem,5.4vw,4rem)] leading-[0.98] text-ink-deep">
                Dr. {profile?.users.firstName}{" "}
                <span className="italic">{profile?.users.lastName}</span>
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="microlabel border border-ink bg-ink px-3 py-1.5 text-bone">
                  {profile?.doctors.specialization.toUpperCase()}
                </span>
                <span className="microlabel text-graphite">
                  {profile?.doctors.qualification}
                </span>
                <span className="microlabel inline-flex items-center gap-1.5 border border-mint-deep/40 bg-mint px-3 py-1.5 text-mint-deep">
                  ACCEPTING BOOKINGS
                </span>
              </div>
              <p className="mt-5 max-w-[64ch] text-[15px] leading-relaxed text-graphite">
                {profile?.doctors.bio}
              </p>
            </div>

            <div className="col-span-12 lg:col-span-5">
              <div className="grid grid-cols-2 gap-px border border-rule bg-rule">
                {[
                  ["VISITS TODAY", String(today.length)],
                  ["LIFETIME", String(doneCount)],
                  ["AVG FEE", money(profile?.doctors.consultationFee ?? 0)],
                  ["RATING", Number(profile?.doctors.rating ?? 0).toFixed(1)],
                ].map(([k, v]) => (
                  <div key={k} className="bg-paper px-4 py-4">
                    <div className="microlabel text-graphite-soft">{k}</div>
                    <div className="mt-1.5 font-mono text-[26px] leading-none tnum text-ink">
                      {v}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 border border-ink bg-ink px-5 py-4">
                <div className="microlabel text-ink-tint">
                  COLLECTED · ALL TIME
                </div>
                <div className="mt-2 font-mono text-[34px] leading-none tnum text-bone">
                  <Counter to={Number(revenue.total)} prefix="$" decimals={2} />
                </div>
                <div className="microlabel mt-2.5 text-ink-tint tnum">
                  {revenue.count} CAPTURED PAYMENTS
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ today */}
      <Section index="§10.1" label="TODAY'S LIST" tone="paper">
        {today.length === 0 ? (
          <div className="border border-dashed border-rule px-6 py-14 text-center">
            <CalendarClock size={22} className="mx-auto text-graphite-soft" />
            <div className="microlabel mt-4 text-signal">NO VISITS TODAY</div>
            <p className="mx-auto mt-3 max-w-[46ch] text-[14px] text-graphite">
              Nothing is booked against your availability for{" "}
              {fmtDate(todayISO)}. Your open slots are listed below — patients
              see them in the directory in real time.
            </p>
          </div>
        ) : (
          <div className="grid gap-px bg-rule lg:grid-cols-2">
            {today.map((a, i) => (
              <Reveal key={a.id} delay={i * 0.04}>
                <article className="h-full bg-paper p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <Chip status={a.status} />
                    <span className="font-mono text-[15px] tnum text-ink">
                      {fmt12(a.time)}
                    </span>
                    <span className="microlabel text-graphite-soft">
                      {MODE_META[a.mode]?.toUpperCase()}
                    </span>
                    <span className="microlabel ml-auto text-graphite-soft tnum">
                      APPT-{a.id}
                    </span>
                  </div>

                  <h3 className="mt-3 text-[22px] leading-tight text-ink-deep">
                    {a.patient}
                  </h3>
                  <div className="microlabel mt-1 text-graphite">
                    {age(a.dob)}Y · {a.gender} · {a.phone}
                  </div>

                  <div className="mt-3 border-l-2 border-signal pl-3">
                    <div className="microlabel text-graphite-soft">
                      PRESENTING
                    </div>
                    <p className="mt-1 max-w-[58ch] text-[13.5px] leading-relaxed text-ink-deep">
                      {a.symptoms}
                    </p>
                  </div>

                  <div className="mt-3 bg-bone px-3 py-2.5">
                    <div className="microlabel text-graphite-soft">
                      HISTORY
                    </div>
                    <p className="mt-1 text-[13px] leading-snug text-graphite">
                      {a.history || "None recorded."}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/room/${a.id}`}
                      className="microlabel inline-flex items-center gap-2 bg-signal px-4 py-2.5 text-paper transition-colors hover:bg-signal-deep"
                    >
                      START VISIT <ArrowRight size={12} />
                    </Link>
                    <StatusControl
                      id={a.id}
                      status={a.status}
                      canEnd={a.status === "in_progress"}
                    />
                    <Link
                      href={`/messages?with=${profile?.users.id ?? ""}`}
                      className="microlabel inline-flex items-center gap-2 border border-rule px-4 py-2.5 text-graphite transition-colors hover:border-ink hover:text-ink"
                    >
                      MESSAGE
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </Section>

      {/* ------------------------------------------------------ queue */}
      <Section index="§10.2" label="UPCOMING QUEUE" tone="bone">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-y border-ink">
                {["WHEN", "PATIENT", "MODE", "SYMPTOMS", "STATUS", "ACTION"].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`microlabel py-2.5 text-graphite ${i > 4 ? "text-right" : ""} px-3 first:pl-0`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {queue.map((a) => (
                <tr key={a.id} className="border-b border-rule hover:bg-paper">
                  <td className="py-4 pl-0 pr-3">
                    <span className="block font-mono text-[13px] tnum text-ink">
                      {fmtDate(a.date)}
                    </span>
                    <span className="block font-mono text-[12px] tnum text-graphite-soft">
                      {fmt12(a.time)} · {relDay(a.date)}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <span className="block text-[14px] text-ink-deep">
                      {a.patient}
                    </span>
                    <span className="microlabel block text-graphite-soft">
                      {age(a.dob)}Y · {a.gender}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-[13px] text-graphite">
                    {MODE_META[a.mode]}
                  </td>
                  <td className="max-w-[34ch] px-3 py-4 text-[13px] leading-snug text-graphite">
                    {a.symptoms}
                  </td>
                  <td className="px-3 py-4">
                    <Chip status={a.status} />
                  </td>
                  <td className="py-4 pl-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/room/${a.id}`}
                        className="microlabel border border-ink px-3 py-1.5 text-ink transition-colors hover:bg-ink hover:text-bone"
                      >
                        JOIN
                      </Link>
                      <StatusControl
                        id={a.id}
                        status={a.status}
                        canEnd={a.status === "in_progress"}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {!queue.length && (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="microlabel text-graphite">
                      QUEUE EMPTY
                    </div>
                    <p className="mt-2 text-[13px] text-graphite-soft">
                      Nothing scheduled after today. Your availability rows stay
                      open for booking.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      {/* ------------------------------------------------- availability */}
      <Section index="§10.3" label="MY SCHEDULE" tone="paper">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink-deep">
            Availability rows
          </h2>
          <span className="microlabel flex items-center gap-2 text-graphite-soft">
            <Stethoscope size={12} /> {availability.length} ACTIVE WINDOWS
          </span>
        </div>

        <div className="mt-7 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map(
            (day) => {
              const rows = availability.filter((r) => r.day === day);
              return (
                <div key={day} className="bg-paper px-4 py-4">
                  <div className="flex items-center justify-between">
                    <span className="microlabel text-ink">
                      {day.slice(0, 3).toUpperCase()}
                    </span>
                    <span
                      className={`microlabel ${
                        rows.length ? "text-mint-deep" : "text-graphite-soft"
                      }`}
                    >
                      {rows.length ? "OPEN" : "CLOSED"}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {rows.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-baseline justify-between border border-rule bg-bone px-2.5 py-1.5"
                      >
                        <span className="font-mono text-[12.5px] tnum text-ink">
                          {fmt12(r.startTime)} – {fmt12(r.endTime)}
                        </span>
                        <span className="microlabel text-graphite-soft tnum">
                          {r.slotDuration}M
                        </span>
                      </div>
                    ))}
                    {!rows.length && (
                      <div className="font-mono text-[12px] text-graphite-soft">
                        —
                      </div>
                    )}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </Section>
    </main>
  );
}
