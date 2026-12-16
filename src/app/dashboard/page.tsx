import Link from "next/link";
import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  ArrowRight,
  CalendarDays,
  Droplets,
  HeartPulse,
  Pill,
  Thermometer,
  Weight,
} from "lucide-react";
import { Section, Chip, Sparkline, Counter, Monogram } from "@/components/bits";
import { MetricForm } from "@/components/MetricForm";
import { StatusControl } from "@/components/StatusControl";
import { patientHome } from "@/lib/data";
import { getActiveUser } from "@/lib/session";
import {
  age,
  fmt12,
  fmtDate,
  money,
  relDay,
  MODE_META,
} from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Patient chart" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ booked?: string }>;
}) {
  const sp = await searchParams;
  const user = await getActiveUser();

  if (user.role !== "patient" || !user.patientId) {
    return (
      <main className="mx-auto max-w-[720px] px-5 py-24 md:px-10">
        <div className="microlabel text-signal">ROLE MISMATCH</div>
        <h1 className="mt-4 text-[clamp(2rem,5vw,3.2rem)] leading-tight text-ink-deep">
          This is the patient chart.
        </h1>
        <p className="mt-4 text-[15px] text-graphite">
          You are signed in as a clinician. Switch to a patient account with the
          selector on the identity strip, or open the clinician console instead.
        </p>
        <Link
          href="/console"
          className="microlabel mt-6 inline-flex items-center gap-2 bg-ink px-5 py-3 text-bone hover:bg-ink-mid"
        >
          OPEN CLINICIAN CONSOLE <ArrowRight size={12} />
        </Link>
      </main>
    );
  }

  const patientId = user.patientId;
  const [profile] = await db
    .select()
    .from(t.patients)
    .innerJoin(t.users, eq(t.users.id, t.patients.userId))
    .where(eq(t.patients.id, patientId));

  const { appts, metrics, rxs, items, pay } = await patientHome(patientId);

  const todayISO = new Date().toISOString().slice(0, 10);
  const upcoming = appts.find(
    (a) =>
      a.date >= todayISO && ["scheduled", "confirmed", "in_progress"].includes(a.status),
  );
  const recent = appts.filter((a) => a !== upcoming).slice(0, 12);

  const asc = [...metrics].reverse();
  const last = metrics[0];
  const collected = pay
    .filter((p) => p.status === "completed")
    .reduce((s, p) => s + Number(p.amount), 0);

  const vitals = [
    {
      k: "BLOOD PRESSURE",
      icon: HeartPulse,
      v: last?.bpSystolic ? `${last.bpSystolic}/${last.bpDiastolic}` : "—",
      u: "mmHg",
      band: [90, 130] as [number, number],
      data: asc.map((m) => m.bpSystolic ?? 0).filter(Boolean),
      tone: "ok",
    },
    {
      k: "HEART RATE",
      icon: HeartPulse,
      v: last?.heartRate ? String(last.heartRate) : "—",
      u: "bpm",
      band: [60, 100] as [number, number],
      data: asc.map((m) => m.heartRate ?? 0).filter(Boolean),
      tone: "ok",
    },
    {
      k: "OXYGEN",
      icon: Droplets,
      v: last?.oxygenLevel ? String(last.oxygenLevel) : "—",
      u: "%",
      band: [95, 100] as [number, number],
      data: asc.map((m) => m.oxygenLevel ?? 0).filter(Boolean),
      tone: "ok",
    },
    {
      k: "GLUCOSE",
      icon: Droplets,
      v: last?.bloodSugar ? last.bloodSugar.toFixed(1) : "—",
      u: "mmol/L",
      band: [4, 6] as [number, number],
      data: asc.map((m) => m.bloodSugar ?? 0).filter(Boolean),
      tone: (last?.bloodSugar ?? 0) > 7.8 ? "warn" : "ok",
    },
    {
      k: "WEIGHT",
      icon: Weight,
      v: last?.weight ? last.weight.toFixed(1) : "—",
      u: "kg",
      data: asc.map((m) => m.weight ?? 0).filter(Boolean),
      tone: "ok",
    },
    {
      k: "TEMPERATURE",
      icon: Thermometer,
      v: last?.temperature ? last.temperature.toFixed(1) : "—",
      u: "°C",
      band: [36, 37.5] as [number, number],
      data: asc.map((m) => m.temperature ?? 0).filter(Boolean),
      tone: (last?.temperature ?? 0) > 37.5 ? "warn" : "ok",
    },
  ];


  return (
    <main>
      {/* ------------------------------------------------------ banner */}
      {sp.booked && (
        <div className="border-b border-ink bg-mint">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 md:px-10">
            <span className="microlabel text-mint-deep">
              APPOINTMENT #{sp.booked} RESERVED · PAYMENT CAPTURED
            </span>
            <span className="font-mono text-[12px] text-mint-deep/80 tnum">
              Confirmation sent to {user.email} · add it to your calendar from
              the row below
            </span>
            <Link
              href="#log"
              className="microlabel ml-auto text-mint-deep underline underline-offset-4"
            >
              VIEW
            </Link>
          </div>
        </div>
      )}

      {/* -------------------------------------------------- identity */}
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§04</span> PATIENT CHART —{" "}
            {user.email.toUpperCase()}
          </div>

          <div className="mt-5 grid grid-cols-12 gap-x-6 gap-y-7">
            <div className="col-span-12 lg:col-span-7">
              <h1 className="text-[clamp(2.2rem,5.4vw,4rem)] leading-[0.98] text-ink-deep">
                {user.fullName.split(" ")[0]}&rsquo;s{" "}
                <span className="italic">chart.</span>
              </h1>

              <dl className="mt-6 grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
                {[
                  ["AGE", profile ? `${age(profile.patients.dateOfBirth)} yrs` : "—"],
                  ["SEX", profile?.patients.gender ?? "—"],
                  ["BLOOD GROUP", profile?.patients.bloodGroup || "—"],
                  ["PHONE", profile?.patients.phone ?? "—"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-paper px-3.5 py-3">
                    <dt className="microlabel text-graphite-soft">{k}</dt>
                    <dd className="mt-1.5 font-mono text-[15px] tnum text-ink">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 border border-rule bg-paper px-4 py-3.5">
                <div className="microlabel text-graphite">MEDICAL HISTORY</div>
                <p className="mt-2 max-w-[70ch] text-[14px] leading-relaxed text-ink-deep">
                  {profile?.patients.medicalHistory || "None recorded."}
                </p>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5">
              <div className="border border-ink bg-paper">
                <div className="flex items-center justify-between bg-ink px-4 py-2.5">
                  <span className="microlabel text-bone">LAST RECORDED</span>
                  <span className="microlabel tnum text-ink-tint">
                    {last
                      ? new Date(last.recordedDate).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                </div>
                <div className="grid grid-cols-3 divide-x divide-rule">
                  {[
                    ["BP", last?.bpSystolic ? `${last.bpSystolic}/${last.bpDiastolic}` : "—", "mmHg"],
                    ["PULSE", last?.heartRate ? String(last.heartRate) : "—", "bpm"],
                    ["SpO₂", last?.oxygenLevel ? String(last.oxygenLevel) : "—", "%"],
                  ].map(([k, v, u]) => (
                    <div key={k} className="px-3 py-4">
                      <div className="microlabel text-graphite-soft">{k}</div>
                      <div className="mt-1.5 font-mono text-[24px] leading-none tnum text-ink">
                        {v}
                        <span className="ml-1 text-[9px] text-graphite-soft">{u}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-rule px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="microlabel text-graphite">
                      LIFE-TO-DATE SPEND
                    </span>
                    <span className="font-mono text-[17px] tnum text-ink">
                      <Counter to={collected} prefix="$" decimals={2} />
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="microlabel text-graphite">VISITS</span>
                    <span className="font-mono text-[13px] tnum text-ink">
                      {appts.length} total ·{" "}
                      {appts.filter((a) => a.status === "completed").length} completed
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- up next */}
      <Section index="§05" label="UP NEXT" tone="paper">
        {upcoming ? (
          <div className="grid grid-cols-12 gap-x-6 gap-y-6 border border-ink">
            <div className="col-span-12 border-b border-rule px-5 py-4 lg:col-span-7 lg:border-r lg:border-b-0">
              <div className="flex items-center gap-3">
                <Chip status={upcoming.status} />
                <span className="microlabel text-graphite-soft">
                  {MODE_META[upcoming.mode]?.toUpperCase()} · APPOINTMENT #
                  {upcoming.id}
                </span>
              </div>

              <div className="mt-4 flex items-start gap-4">
                {upcoming.photo ? (
                  <img
                    src={upcoming.photo}
                    alt=""
                    className="h-16 w-14 shrink-0 border border-rule object-cover object-top saturate-[0.8]"
                  />
                ) : (
                  <Monogram name={upcoming.doctor} size={56} />
                )}
                <div>
                  <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink-deep">
                    {upcoming.doctor}
                  </h2>
                  <div className="microlabel mt-1.5 text-graphite">
                    {upcoming.spec.toUpperCase()}
                  </div>
                </div>
              </div>

              <p className="mt-5 max-w-[62ch] border-l-2 border-signal pl-4 text-[14px] leading-relaxed text-graphite">
                {upcoming.symptoms}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href={`/room/${upcoming.id}`}
                  className="microlabel inline-flex items-center gap-2 bg-signal px-5 py-3 text-paper transition-colors hover:bg-signal-deep"
                >
                  ENTER CONSULTATION ROOM <ArrowRight size={12} />
                </Link>
                <StatusControl id={upcoming.id} status={upcoming.status} />
                <Link
                  href={`/doctors/${upcoming.docId}`}
                  className="microlabel inline-flex items-center gap-2 border border-rule px-4 py-3 text-graphite transition-colors hover:border-ink hover:text-ink"
                >
                  PROFILE
                </Link>
              </div>
            </div>

            <div className="col-span-12 px-5 py-4 lg:col-span-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="microlabel text-graphite">WHEN</div>
                  <div className="mt-2 font-mono text-[38px] leading-none tnum text-ink">
                    {fmt12(upcoming.time)}
                  </div>
                  <div className="mt-1.5 text-[15px] text-ink-deep">
                    {fmtDate(upcoming.date)} · {relDay(upcoming.date)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="microlabel text-graphite">FEE</div>
                  <div className="mt-2 font-mono text-[24px] leading-none tnum text-ink">
                    {money(upcoming.fee)}
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-rule pt-4">
                <div className="microlabel text-graphite">MEETING LINK</div>
                <div className="mt-2 truncate border border-rule bg-bone px-3 py-2 font-mono text-[12px] text-ink">
                  {upcoming.meetingLink}
                </div>
                <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-mint-deep">
                  <span className="h-1.5 w-1.5 bg-mint-deep blip" />
                  ROOM WARMING · CAMERA READY
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-rule bg-bone px-6 py-14 text-center">
            <CalendarDays size={22} className="mx-auto text-graphite-soft" />
            <div className="microlabel mt-4 text-signal">NOTHING SCHEDULED</div>
            <p className="mx-auto mt-3 max-w-[44ch] text-[14px] text-graphite">
              You have no upcoming visits. Pick a clinician and a slot — the
              next open one right now is usually within the hour.
            </p>
            <Link
              href="/book"
              className="microlabel mt-5 inline-flex items-center gap-2 bg-ink px-5 py-3 text-bone hover:bg-ink-mid"
            >
              BOOK A VISIT <ArrowRight size={12} />
            </Link>
          </div>
        )}
      </Section>

      {/* ------------------------------------------------- appointment log */}
      <Section id="log" index="§06" label="APPOINTMENT LOG" tone="bone">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-y border-ink">
                {["DATE", "TIME", "CLINICIAN", "MODE", "STATUS", "FEE", "ACTION"].map(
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
              {recent.map((a, i) => (
                <tr
                  key={a.id}
                  className="border-b border-rule transition-colors hover:bg-paper"
                >
                    <td className="py-3.5 pl-0 pr-3 font-mono text-[12px] tnum text-ink">
                      {fmtDate(a.date)}
                      <span className="ml-2 text-[10px] text-graphite-soft">
                        {relDay(a.date)}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-[12px] tnum text-graphite">
                      {fmt12(a.time)}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="block text-[14px] text-ink-deep">
                        {a.doctor}
                      </span>
                      <span className="microlabel block text-graphite-soft">
                        {a.spec.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[13px] text-graphite">
                      {MODE_META[a.mode]}
                    </td>
                    <td className="px-3 py-3.5">
                      <Chip status={a.status} />
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-[12px] tnum text-ink">
                      {money(a.fee)}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <div className="flex justify-end gap-2">
                        {["scheduled", "confirmed", "in_progress"].includes(
                          a.status,
                        ) ? (
                          <>
                            <Link
                              href={`/room/${a.id}`}
                              className="microlabel border border-ink px-3 py-1.5 text-ink transition-colors hover:bg-ink hover:text-bone"
                            >
                              JOIN
                            </Link>
                            <StatusControl id={a.id} status={a.status} />
                          </>
                        ) : (
                          <span className="microlabel text-graphite-soft">
                            {a.status === "completed" ? "CLOSED" : "—"}
                          </span>
                        )}
                      </div>
                    </td>
                </tr>
              ))}
              {!recent.length && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="microlabel text-graphite">NO VISITS YET</div>
                    <p className="mt-2 text-[13px] text-graphite-soft">
                      Your completed appointments will be listed here.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="microlabel text-graphite-soft tnum">
            {recent.length} ROWS · {appts.filter((x) => x.status === "completed").length} CLOSED
          </span>
          <Link
            href="/messages"
            className="microlabel text-ink underline underline-offset-4 hover:text-signal"
          >
            OPEN SECURE MESSAGING
          </Link>
        </div>
      </Section>

      {/* ------------------------------------------------- monitoring */}
      <Section index="§07" label="PATIENT MONITORING" tone="paper">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-[20ch] text-[clamp(1.7rem,3.4vw,2.6rem)] leading-tight text-ink-deep">
            Six readings, <span className="italic">one trace.</span>
          </h2>
          <span className="microlabel text-graphite-soft tnum">
            {metrics.length} READINGS · LAST 18 DAYS
          </span>
        </div>

        <div className="mt-7 grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {vitals.map((v) => (
            <div key={v.k} className="bg-paper px-4 py-4">
              <div className="flex items-center justify-between">
                <span className="microlabel flex items-center gap-1.5 text-graphite">
                  <v.icon size={12} strokeWidth={1.75} /> {v.k}
                </span>
                <span
                  className={`microlabel ${v.tone === "warn" ? "text-signal" : "text-mint-deep"}`}
                >
                  {v.tone === "warn" ? "OUT OF BAND" : "IN BAND"}
                </span>
              </div>
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-[30px] leading-none tnum text-ink">
                  {v.v}
                </span>
                <span className="font-mono text-[10px] text-graphite-soft">{v.u}</span>
              </div>
              <div className="mt-3 border-t border-rule-soft pt-2">
                <Sparkline
                  data={v.data}
                  band={v.band}
                  stroke={v.tone === "warn" ? "#E4572E" : "#1B2A5B"}
                />
              </div>
            </div>
          ))}
        </div>

        <MetricForm />
      </Section>

      {/* ------------------------------------------------ prescriptions */}
      <Section index="§08" label="PRESCRIPTIONS" tone="bone">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(1.7rem,3.4vw,2.6rem)] leading-tight text-ink-deep">
            Dispensed to you
          </h2>
          <Link
            href="/prescriptions"
            className="microlabel inline-flex items-center gap-2 border-b border-ink pb-1 text-ink hover:border-signal hover:text-signal"
          >
            ALL {rxs.length} SCRIPTS <ArrowRight size={11} />
          </Link>
        </div>

        <div className="mt-7 grid gap-px bg-rule md:grid-cols-2">
          {rxs.slice(0, 4).map((rx) => {
            const list = items.filter((i) => i.prescriptionId === rx.id);
            return (
              <article key={rx.id} className="bg-paper p-5">
                <div className="flex items-start justify-between border-b border-rule pb-3">
                  <div>
                    <div className="microlabel text-signal">
                      ℞ {rx.doctor.toUpperCase()}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] tracking-[0.1em] text-graphite-soft tnum">
                      {fmtDate(rx.date)} · RX-{rx.id}
                    </div>
                  </div>
                  <Pill size={16} className="text-ink-tint" />
                </div>
                <ul className="mt-3 divide-y divide-rule-soft">
                  {list.map((it) => (
                    <li key={it.id} className="py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[15px] text-ink-deep">
                          {it.medicineName}
                        </span>
                        <span className="font-mono text-[12px] tnum text-ink">
                          {it.dosage}
                        </span>
                      </div>
                      <div className="microlabel mt-1 text-graphite-soft">
                        {it.frequency.toUpperCase()} · {it.duration.toUpperCase()}
                      </div>
                    </li>
                  ))}
                  {!list.length && (
                    <li className="py-3 text-[13px] text-graphite-soft">
                      No items recorded.
                    </li>
                  )}
                </ul>
              </article>
            );
          })}
          {!rxs.length && (
            <div className="bg-paper p-10 text-center md:col-span-2">
              <div className="microlabel text-graphite">NO PRESCRIPTIONS</div>
              <p className="mt-2 text-[13px] text-graphite-soft">
                Scripts written during a consultation appear here immediately.
              </p>
            </div>
          )}
        </div>
      </Section>
    </main>
  );
}
