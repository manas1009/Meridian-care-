import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock, ShieldCheck } from "lucide-react";
import { Section, Monogram, Stars, Reveal } from "@/components/bits";
import { doctorAvailability, doctorReviews, getDoctor } from "@/lib/data";
import { openDates, slotsFor } from "@/lib/slots";
import { fmt12, fmtDate, money, relDay } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DoctorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doctorId = Number.parseInt(id, 10);
  if (!Number.isFinite(doctorId)) notFound();

  const doc = await getDoctor(doctorId);
  if (!doc) notFound();

  const [reviews, availability, dates] = await Promise.all([
    doctorReviews(doctorId),
    doctorAvailability(doctorId),
    openDates(doctorId, 21),
  ]);

  const schedule: { date: string; slots: { time: string; taken: boolean }[] }[] = [];
  for (const d of dates.slice(0, 5)) {
    schedule.push({ date: d, slots: await slotsFor(doctorId, d) });
  }

  const name = `Dr. ${doc.first} ${doc.last}`;
  const weekly = new Set(availability.filter((a) => a.isActive).map((a) => a.day));

  return (
    <main>
      {/* ---------------------------------------------------- identity */}
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-12 md:px-10">
          <Link
            href="/doctors"
            className="microlabel inline-flex items-center gap-1.5 text-graphite hover:text-ink"
          >
            <ArrowLeft size={11} /> DIRECTORY
          </Link>

          <div className="mt-6 grid grid-cols-12 gap-x-6 gap-y-8">
            <div className="col-span-12 lg:col-span-7">
              <div className="flex items-start gap-5">
                {doc.photo ? (
                  <img
                    src={doc.photo}
                    alt={name}
                    className="h-[132px] w-[104px] shrink-0 border border-rule object-cover object-top"
                    style={{ filter: "saturate(0.82) contrast(1.03)" }}
                  />
                ) : (
                  <span className="flex h-[132px] w-[104px] shrink-0 items-center justify-center bg-ink font-mono text-[38px] text-bone">
                    {doc.first[0]}
                    {doc.last[0]}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="microlabel text-signal">
                    {doc.specialization.toUpperCase()}
                  </div>
                  <h1 className="mt-2 text-[clamp(2rem,4.6vw,3.4rem)] leading-[0.98] text-ink-deep">
                    {name}
                  </h1>
                  <div className="mt-3 font-mono text-[12px] text-graphite">
                    {doc.qualification} · LIC. {doc.licenseNo}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Stars value={doc.rating} />
                    <span className="microlabel text-graphite-soft">
                      {doc.reviewCount} REVIEWS
                    </span>
                    <span className="microlabel inline-flex items-center gap-1.5 border border-mint-deep/40 bg-mint px-2 py-1 text-mint-deep">
                      <ShieldCheck size={11} /> VERIFIED
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-7 max-w-[62ch] text-[15px] leading-relaxed text-graphite">
                {doc.bio}
              </p>

              <dl className="mt-7 grid grid-cols-2 border-t border-rule sm:grid-cols-4">
                {[
                  ["EXPERIENCE", `${doc.experience}`, "years"],
                  ["CONSULT FEE", money(doc.fee), "per visit"],
                  ["RESPONSE", "< 4", "hours"],
                  ["LANGUAGES", "EN · +2", "on request"],
                ].map(([k, v, u], i) => (
                  <div
                    key={k}
                    className={`py-4 pr-4 ${i ? "border-l border-rule pl-4" : ""}`}
                  >
                    <dt className="microlabel text-graphite-soft">{k}</dt>
                    <dd className="mt-1.5 font-mono text-[19px] leading-none tnum text-ink">
                      {v}
                      <span className="ml-1 text-[10px] text-graphite-soft">
                        {u}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* booking panel */}
            <div className="col-span-12 lg:col-span-5">
              <div className="border border-ink bg-paper">
                <div className="flex items-center justify-between bg-ink px-4 py-2.5">
                  <span className="microlabel text-bone">BOOK THIS CLINICIAN</span>
                  <span className="microlabel tnum text-ink-tint">
                    {doc.isAvailable ? "ACCEPTING" : "CLOSED"}
                  </span>
                </div>

                <div className="px-4 py-4">
                  <div className="microlabel text-graphite">NEXT OPEN</div>
                  {schedule[0] && schedule[0].slots.some((s) => !s.taken) ? (
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="font-mono text-[34px] leading-none tnum text-ink">
                        {fmt12(schedule[0].slots.find((s) => !s.taken)!.time)}
                      </span>
                      <span className="text-[13px] text-graphite">
                        {fmtDate(schedule[0].date)} · {relDay(schedule[0].date)}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 font-mono text-[15px] text-signal">
                      NO SLOTS THIS WEEK
                    </div>
                  )}

                  <div className="mt-5 space-y-3 border-t border-rule pt-4">
                    {schedule.slice(0, 3).map((s) => {
                      const free = s.slots.filter((x) => !x.taken);
                      return (
                        <div key={s.date}>
                          <div className="flex items-baseline justify-between">
                            <span className="microlabel text-graphite">
                              {fmtDate(s.date).toUpperCase()}
                            </span>
                            <span className="font-mono text-[10px] tnum text-graphite-soft">
                              {free.length}/{s.slots.length} FREE
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {s.slots.slice(0, 12).map((sl) => (
                              <span
                                key={sl.time}
                                className={`border px-1.5 py-1 font-mono text-[11px] tnum ${
                                  sl.taken
                                    ? "border-rule bg-rule-soft text-graphite-soft line-through"
                                    : "border-ink-tint/50 bg-ink-wash text-ink"
                                }`}
                              >
                                {sl.time.slice(0, 5)}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <Link
                    href={`/book?doctor=${doc.id}`}
                    className="microlabel mt-6 flex items-center justify-center gap-2 bg-signal px-5 py-3.5 text-paper transition-colors hover:bg-signal-deep"
                  >
                    CONTINUE TO BOOKING <ArrowRight size={12} />
                  </Link>
                  <p className="mt-3 text-center font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
                    FREE CANCELLATION UP TO 12H BEFORE
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ availability */}
      <Section index="§03" label="AVAILABILITY" tone="paper">
        <div className="grid grid-cols-12 gap-x-6 gap-y-8">
          <div className="col-span-12 lg:col-span-8">
            <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink-deep">
              Standard weekly pattern
            </h2>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse">
                <thead>
                  <tr className="border-b border-ink">
                    {["DAY", "MORNING", "AFTERNOON", "SLOT", "STATE"].map((h) => (
                      <th
                        key={h}
                        className="microlabel py-2 text-left text-graphite"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map(
                    (day) => {
                      const rows = availability.filter((a) => a.day === day);
                      const on = rows.length > 0 && rows.every((r) => r.isActive);
                      const morning = rows.find((r) => Number(r.startTime.slice(0, 2)) < 13);
                      const afternoon = rows.find((r) => Number(r.startTime.slice(0, 2)) >= 13);
                      return (
                        <tr key={day} className="border-b border-rule">
                          <td className="py-3 text-[14px] capitalize text-ink-deep">
                            {day.slice(0, 3)}
                            <span className="ml-2 font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
                              {day.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 font-mono text-[12px] tnum text-graphite">
                            {morning
                              ? `${fmt12(morning.startTime)} – ${fmt12(morning.endTime)}`
                              : "—"}
                          </td>
                          <td className="py-3 font-mono text-[12px] tnum text-graphite">
                            {afternoon
                              ? `${fmt12(afternoon.startTime)} – ${fmt12(afternoon.endTime)}`
                              : "—"}
                          </td>
                          <td className="py-3 font-mono text-[12px] tnum text-graphite">
                            {rows[0]?.slotDuration ?? 30} min
                          </td>
                          <td className="py-3">
                            <span
                              className={`microlabel border px-2 py-1 ${
                                on
                                  ? "border-mint-deep/40 bg-mint text-mint-deep"
                                  : "border-rule bg-rule-soft text-graphite-soft"
                              }`}
                            >
                              {on ? "OPEN" : "CLOSED"}
                            </span>
                          </td>
                        </tr>
                      );
                    },
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-4 flex items-center gap-2 font-mono text-[11px] text-graphite-soft">
              <Clock size={12} /> Times shown in clinic local time. Slots already
              held by a booking are struck through.
            </p>
          </div>

          <div className="col-span-12 lg:col-span-4">
            <div className="border border-rule bg-bone p-5">
              <div className="microlabel text-graphite">CLINICIAN NOTE</div>
              <p className="mt-3 font-display text-[19px] leading-snug italic text-ink-deep">
                &ldquo;Bring your home BP log and a list of anything you are
                already taking. We will cover more ground in twenty minutes if
                you do.&rdquo;
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-rule pt-4">
                <BadgeCheck size={14} className="text-signal" />
                <span className="microlabel text-graphite">{name}</span>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------------------------------------------------- reviews */}
      <Section index="§04" label="PATIENT REVIEWS" tone="bone">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink-deep">
            After the visit
          </h2>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[42px] leading-none tnum text-ink">
              {doc.rating.toFixed(1)}
            </span>
            <span className="microlabel text-graphite">
              / 5.0 · {doc.reviewCount} REVIEWS
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-px bg-rule sm:grid-cols-2">
          {reviews.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.04}>
              <article className="h-full bg-paper p-5">
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} />
                  <span className="font-mono text-[10px] tracking-[0.1em] text-graphite-soft tnum">
                    {fmtDate(r.date)}
                  </span>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-deep">
                  &ldquo;{r.comment}&rdquo;
                </p>
                <div className="microlabel mt-4 border-t border-rule pt-3 text-graphite-soft">
                  {r.patient.split(" ")[0]} · VERIFIED VISIT
                </div>
              </article>
            </Reveal>
          ))}
          {reviews.length === 0 && (
            <div className="bg-paper p-8 text-center sm:col-span-2">
              <div className="microlabel text-graphite">NO REVIEWS YET</div>
              <p className="mt-2 text-[13px] text-graphite-soft">
                Reviews are collected only after a completed appointment.
              </p>
            </div>
          )}
        </div>
      </Section>
    </main>
  );
}
