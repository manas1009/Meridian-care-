import Link from "next/link";
import { ArrowRight, CalendarCheck, MessageSquareText, Video } from "lucide-react";
import { Section, Counter, Ecg, Reveal, Monogram, Stars } from "@/components/bits";
import { listDoctors } from "@/lib/data";
import { fmt12, fmtDate, money, relDay } from "@/lib/format";

export const dynamic = "force-dynamic";

const ENTRIES = [
  {
    href: "/book",
    idx: "A",
    title: "Book a visit",
    copy: "Pick a clinician, choose a 30-minute slot from their live availability, describe your symptoms and confirm. Payment is taken at booking.",
    icon: CalendarCheck,
    meta: "AVG. WAIT 12 MIN",
  },
  {
    href: "/messages",
    idx: "B",
    title: "Message a doctor",
    copy: "Encrypted, HIPAA-aligned thread attached to your appointment record. Unread replies are flagged on the rail.",
    icon: MessageSquareText,
    meta: "END-TO-END",
  },
  {
    href: "/room/31",
    idx: "C",
    title: "Join your call",
    copy: "Enter the consultation room: self-view, screen share, in-call chat and a prescription pad that writes to the chart as you speak.",
    icon: Video,
    meta: "WEBRTC P2P",
  },
];

export default async function HomePage() {
  const doctors = await listDoctors();
  const featured = [...doctors]
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    .slice(0, 5);
  const next = doctors.find((d) => d.nextSlot && d.nextDate);

  return (
    <main>
      {/* ---------------------------------------------------- HERO */}
      <section className="relative border-b border-rule bg-bone">
        <div className="chartgrid absolute inset-0 opacity-70" aria-hidden />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 px-5 pt-10 pb-0 md:px-10 md:pt-16">
          {/* left field — 7 cols */}
          <div className="col-span-12 lg:col-span-7 lg:pr-6">
            <div className="microlabel text-graphite">
              <span className="text-signal">§01</span> TRIAGE — REMOTE
              CONSULTATION DESK
            </div>

            <h1 className="mt-6 text-[clamp(2.75rem,7.4vw,5.75rem)] leading-[0.94] text-ink-deep">
              See a clinician
              <br />
              in{" "}
              <span className="relative inline-block">
                <span className="italic">12 minutes.</span>
                <svg
                  className="absolute -bottom-1 left-0 w-full"
                  height="8"
                  viewBox="0 0 200 8"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path
                    d="M0 5 L28 5 L34 1 L40 7 L46 3 L52 5 L200 5"
                    stroke="#E4572E"
                    strokeWidth="2"
                    fill="none"
                  />
                </svg>
              </span>
            </h1>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <p className="max-w-[46ch] text-[15px] leading-relaxed text-graphite">
                Meridian Care runs video consultations, prescriptions, chronic
                monitoring and secure messaging from one record. Booked in
                thirty seconds, documented as you talk, dispensed before you
                close the tab.
              </p>
              <div className="border-l border-rule pl-5">
                <div className="microlabel text-graphite">NEXT OPEN SLOT</div>
                {next ? (
                  <>
                    <div className="mt-2 font-mono text-[26px] leading-none tnum text-ink">
                      {fmt12(next.nextSlot!)}
                    </div>
                    <div className="mt-1.5 text-[13px] text-graphite">
                      {next.name} · {fmtDate(next.nextDate!)} ·{" "}
                      {relDay(next.nextDate!)}
                    </div>
                    <Link
                      href={`/doctors/${next.id}`}
                      className="microlabel mt-3 inline-flex items-center gap-1.5 border-b border-signal pb-0.5 text-signal transition-colors hover:text-signal-deep"
                    >
                      HOLD THIS SLOT <ArrowRight size={11} />
                    </Link>
                  </>
                ) : (
                  <div className="mt-2 font-mono text-[13px] text-graphite">
                    NO OPEN SLOTS IN WINDOW
                  </div>
                )}
              </div>
            </div>

            <div className="mt-9 flex flex-wrap gap-3 pb-10">
              <Link
                href="/book"
                className="microlabel inline-flex items-center gap-2 bg-ink px-6 py-3.5 text-bone transition-colors hover:bg-ink-mid"
              >
                BOOK A VISIT <ArrowRight size={12} />
              </Link>
              <Link
                href="/doctors"
                className="microlabel inline-flex items-center gap-2 border border-ink px-6 py-3.5 text-ink transition-colors hover:bg-ink hover:text-bone"
              >
                ALL 6 CLINICIANS
              </Link>
              <Link
                href="/console"
                className="microlabel inline-flex items-center gap-2 border border-rule px-6 py-3.5 text-graphite transition-colors hover:border-signal hover:text-signal"
              >
                CLINICIAN CONSOLE
              </Link>
            </div>
          </div>

          {/* right field — 5 cols, bleeds to the edge */}
          <div className="col-span-12 lg:col-span-5">
            <div className="relative h-[300px] overflow-hidden border border-rule bg-ink-wash sm:h-[400px] lg:h-[560px]">
              <img
                src="/images/hero-call.jpg"
                alt="A patient consulting a clinician over video from home"
                className="h-full w-full object-cover object-center"
                style={{ filter: "saturate(0.82) contrast(1.04)" }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(14,23,48,0.42) 0%, rgba(14,23,48,0.04) 38%, rgba(14,23,48,0.72) 100%)",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="console relative overflow-hidden border border-white/15">
                  <div className="flex items-center justify-between px-3 pt-2">
                    <span className="microlabel text-ink-tint">
                      LIVE · CONSULTATION 4471
                    </span>
                    <span className="microlabel tnum text-signal blip">
                      ● REC
                    </span>
                  </div>
                  <Ecg height={72} speed={70} />
                  <div className="grid grid-cols-4 border-t border-white/12 font-mono text-[11px] tnum">
                    {[
                      ["HR", "72", "bpm"],
                      ["SpO₂", "98", "%"],
                      ["BP", "118/76", "mmHg"],
                      ["TEMP", "36.7", "°C"],
                    ].map(([k, v, u], i) => (
                      <div
                        key={k}
                        className={`px-2.5 py-2 ${i ? "border-l border-white/12" : ""}`}
                      >
                        <div className="microlabel text-[8px] text-ink-tint">
                          {k}
                        </div>
                        <div className="mt-1 text-[15px] leading-none text-bone">
                          {v}
                          <span className="ml-1 text-[9px] text-ink-tint">
                            {u}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ TRUST STRIP */}
      <section className="border-b border-rule bg-paper">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-rule px-5 md:px-10 lg:grid-cols-4 lg:divide-x">
          {[
            { n: 184, s: "+", l: "CLINICIANS ON ROTA", d: "Across six specialisms" },
            { n: 12, s: " min", l: "MEDIAN WAIT", d: "Last 30 days" },
            { n: 98.4, s: "%", l: "VISITS COMPLETED", d: "No-show excluded", dec: 1 },
            { n: 24, s: "/7", l: "SECURE MESSAGING", d: "Encrypted at rest" },
          ].map((k, i) => (
            <div
              key={k.l}
              className={`px-0 py-7 lg:px-7 ${i % 2 ? "border-l border-rule pl-6 lg:pl-7" : "pr-6"} ${
                i > 1 ? "border-t border-rule lg:border-t-0" : ""
              } ${i === 0 ? "lg:pl-0" : ""}`}
            >
              <div className="font-mono text-[clamp(1.6rem,3vw,2.4rem)] leading-none tnum text-ink">
                <Counter to={k.n} suffix={k.s} decimals={k.dec ?? 0} />
              </div>
              <div className="microlabel mt-3 text-graphite">{k.l}</div>
              <div className="mt-1 text-[12px] text-graphite-soft">{k.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------- ENTRY POINTS */}
      <Section index="§02" label="THREE WAYS IN" tone="bone">
        <div className="border-t border-rule">
          {ENTRIES.map((e, i) => (
            <Reveal key={e.href} delay={i * 0.06}>
              <Link
                href={e.href}
                className="group grid grid-cols-12 items-start gap-x-6 border-b border-rule py-7 transition-colors hover:bg-paper"
              >
                <div className="col-span-2 md:col-span-1">
                  <span className="font-mono text-[13px] text-signal">
                    {e.idx}
                  </span>
                </div>
                <div className="col-span-10 md:col-span-4">
                  <h3 className="text-[clamp(1.4rem,2.6vw,2rem)] leading-tight text-ink-deep transition-colors group-hover:text-ink-mid">
                    {e.title}
                  </h3>
                  <e.icon
                    size={18}
                    strokeWidth={1.5}
                    className="mt-3 text-ink-tint"
                  />
                </div>
                <div className="col-span-12 mt-3 md:col-span-5 md:mt-0">
                  <p className="max-w-[52ch] text-[14px] leading-relaxed text-graphite">
                    {e.copy}
                  </p>
                </div>
                <div className="col-span-12 mt-3 flex items-center justify-between md:col-span-2 md:mt-0 md:justify-end md:gap-3">
                  <span className="microlabel text-graphite-soft">
                    {e.meta}
                  </span>
                  <ArrowRight
                    size={16}
                    className="text-ink transition-transform duration-300 group-hover:translate-x-1.5"
                  />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* --------------------------------------------- FEATURED DOCTORS */}
      <Section index="§03" label="ON ROTA TODAY" tone="paper">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-[18ch] text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.02] text-ink-deep">
            Six clinicians, <span className="italic">one chart.</span>
          </h2>
          <Link
            href="/doctors"
            className="microlabel inline-flex items-center gap-2 border-b border-ink pb-1 text-ink hover:text-signal hover:border-signal"
          >
            FULL DIRECTORY <ArrowRight size={11} />
          </Link>
        </div>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-y border-ink">
                {["CLINICIAN", "SPECIALISM", "EXPERIENCE", "RATING", "NEXT SLOT", "FEE", ""].map(
                  (h, i) => (
                    <th
                      key={h + i}
                      className={`microlabel py-2.5 text-graphite ${
                        i > 1 ? "text-right" : ""
                      } ${i === 0 ? "pr-4" : "px-3"}`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {featured.map((d) => (
                <tr
                  key={d.id}
                  className="group border-b border-rule transition-colors hover:bg-ink-wash/60"
                >
                  <td className="py-3.5 pr-4">
                    <Link
                      href={`/doctors/${d.id}`}
                      className="flex items-center gap-3"
                    >
                      {d.photo ? (
                        <img
                          src={d.photo}
                          alt=""
                          className="h-9 w-9 shrink-0 object-cover"
                          style={{ filter: "saturate(0.8)" }}
                        />
                      ) : (
                        <Monogram name={d.name} size={36} />
                      )}
                      <span>
                        <span className="block text-[14px] font-medium text-ink-deep group-hover:text-ink-mid">
                          {d.name}
                        </span>
                        <span className="block font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
                          {d.licenseNo}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3.5 text-[13px] text-ink">
                    {d.specialization}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-[12px] tnum text-graphite">
                    {d.experience} yrs
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <Stars value={d.rating} />
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-[12px] tnum text-ink">
                    {d.nextSlot ? (
                      <>
                        {fmt12(d.nextSlot)}{" "}
                        <span className="text-graphite-soft">
                          · {relDay(d.nextDate!)}
                        </span>
                      </>
                    ) : (
                      <span className="text-graphite-soft">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-[13px] tnum text-ink">
                    {money(d.fee)}
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <Link
                      href={`/book?doctor=${d.id}`}
                      className="microlabel border border-rule px-3 py-1.5 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-bone"
                    >
                      BOOK
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* ------------------------------------------------ CONSOLE BAND */}
      <Section index="§04" label="PATIENT MONITORING" tone="console">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 lg:col-span-5">
            <figure className="relative mb-7 h-[150px] overflow-hidden border border-white/15 sm:h-[190px]">
              <img
                src="/images/console-monitor.jpg"
                alt="Macro detail of a bedside monitor's instrument panel"
                className="h-full w-full object-cover object-center"
                style={{ filter: "saturate(0.7) contrast(1.08) brightness(0.8)" }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(14,23,48,0.9) 0%, rgba(14,23,48,0.15) 55%, rgba(14,23,48,0.6) 100%)",
                }}
              />
              <figcaption className="microlabel absolute bottom-3 left-4 text-ink-tint">
                BEDSIDE UNIT · CHANNEL 1 · LEAD II
              </figcaption>
            </figure>
            <h2 className="text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.02] text-bone">
              The chart keeps <span className="italic text-ink-tint">running</span>{" "}
              between visits.
            </h2>
            <p className="mt-5 max-w-[46ch] text-[14px] leading-relaxed text-ink-tint">
              Patients log blood pressure, heart rate, SpO₂, temperature, weight
              and blood sugar from home. Readings land against the same record
              the clinician opens on the call — so the first five minutes are
              spent deciding, not collecting.
            </p>
            <Link
              href="/dashboard"
              className="microlabel mt-7 inline-flex items-center gap-2 border border-signal px-5 py-3 text-signal transition-colors hover:bg-signal hover:text-ink-deep"
            >
              OPEN PATIENT CHART <ArrowRight size={12} />
            </Link>
          </div>

          <div className="col-span-12 lg:col-span-7">
            <div className="border border-white/15">
              <div className="flex items-center justify-between border-b border-white/12 px-4 py-2.5">
                <span className="microlabel text-ink-tint">
                  BEDSIDE TRACE · LAST 6 HOURS
                </span>
                <span className="microlabel tnum text-bone">
                  72 BPM · SINUS RHYTHM
                </span>
              </div>
              <div className="relative scanlines">
                <Ecg height={132} speed={58} />
              </div>
              <div className="grid grid-cols-2 border-t border-white/12 sm:grid-cols-3">
                {[
                  ["SYSTOLIC", "118", "mmHg", "WITHIN RANGE"],
                  ["OXYGEN", "98", "%", "WITHIN RANGE"],
                  ["GLUCOSE", "5.4", "mmol/L", "WITHIN RANGE"],
                  ["WEIGHT", "61.2", "kg", "−0.4 / 7D"],
                  ["PULSE", "72", "bpm", "WITHIN RANGE"],
                  ["RESP", "14", "/min", "WITHIN RANGE"],
                ].map(([k, v, u, s], i) => (
                  <div
                    key={k}
                    className={`border-white/12 px-4 py-3.5 ${i % 2 ? "border-l" : ""} sm:border-l sm:first:border-l-0 ${
                      i > 1 ? "border-t sm:border-t" : ""
                    }`}
                  >
                    <div className="microlabel text-[8px] text-ink-tint">{k}</div>
                    <div className="mt-1.5 font-mono text-[22px] leading-none tnum text-bone">
                      {v}
                      <span className="ml-1 text-[10px] text-ink-tint">{u}</span>
                    </div>
                    <div
                      className={`microlabel mt-2 text-[8px] ${
                        s.startsWith("WITHIN") ? "text-mint" : "text-signal"
                      }`}
                    >
                      {s}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* -------------------------------------------------------- RX */}
      <Section index="§05" label="PRESCRIPTIONS" tone="bone">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <div className="col-span-12 lg:col-span-6">
            <div className="border border-rule bg-paper">
              <div className="flex items-start justify-between border-b border-ink px-5 py-4">
                <div>
                  <div className="microlabel text-signal">℞ MERIDIAN CARE</div>
                  <div className="mt-1.5 font-display text-[26px] leading-none text-ink-deep">
                    Amoxicillin — Clavulanate
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] tracking-[0.12em] text-graphite tnum">
                  RX-4471
                  <br />
                  17.02.2026
                </div>
              </div>
              <dl className="divide-y divide-rule">
                {[
                  ["DOSAGE", "625 mg", "One tablet"],
                  ["FREQUENCY", "Twice daily", "Morning + evening"],
                  ["DURATION", "7 days", "Complete the course"],
                  ["INSTRUCTIONS", "With food", "Report rash immediately"],
                ].map(([k, v, n]) => (
                  <div key={k} className="grid grid-cols-12 gap-3 px-5 py-3">
                    <dt className="microlabel col-span-4 pt-1 text-graphite">
                      {k}
                    </dt>
                    <dd className="col-span-8">
                      <span className="block text-[15px] text-ink-deep">{v}</span>
                      <span className="block text-[12px] text-graphite-soft">
                        {n}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-center justify-between border-t border-rule px-5 py-3">
                <span className="microlabel text-graphite">
                  DR. A. OKAFOR · MD-4471-CA
                </span>
                <span className="font-display text-[20px] italic text-ink">
                  A. Okafor
                </span>
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-6">
            <div className="relative h-[240px] overflow-hidden border border-rule sm:h-[320px]">
              <img
                src="/images/rx-packet.jpg"
                alt="Pharmaceutical packet and patient chart arranged on gridded paper"
                className="h-full w-full object-cover"
                style={{ filter: "saturate(0.78) contrast(1.05)" }}
              />
            </div>
            <p className="mt-5 max-w-[52ch] text-[14px] leading-relaxed text-graphite">
              Every prescription written in the consultation room is stamped with
              the clinician&rsquo;s licence number, the appointment it belongs to
              and an immutable timestamp — then pushed to the patient&rsquo;s
              chart and the pharmacy of record.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/prescriptions"
                className="microlabel inline-flex items-center gap-2 bg-ink px-5 py-3 text-bone hover:bg-ink-mid"
              >
                ALL PRESCRIPTIONS <ArrowRight size={12} />
              </Link>
              <Link
                href="/analytics"
                className="microlabel inline-flex items-center gap-2 border border-rule px-5 py-3 text-graphite hover:border-ink hover:text-ink"
              >
                ANALYTICS
              </Link>
            </div>
          </div>
        </div>
      </Section>
    </main>
  );
}
