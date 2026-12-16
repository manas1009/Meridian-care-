import { Section, Counter, Reveal } from "@/components/bits";
import { analytics } from "@/lib/data";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics" };

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No show",
};

export default async function AnalyticsPage() {
  const a = await analytics();

  const totalAppts = a.byStatus.reduce((s, r) => s + r.n, 0);
  const maxDaily = Math.max(1, ...a.daily.map((d) => d.n));
  const maxSpec = Math.max(1, ...a.bySpec.map((s) => s.n));

  /* fill the 14-day window so the chart has no holes */
  const series: { label: string; n: number; done: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const hit = a.daily.find((x) => x.day === iso);
    series.push({
      label: String(d.getDate()).padStart(2, "0"),
      n: hit?.n ?? 0,
      done: hit?.done ?? 0,
    });
  }

  const money_ = a.money;
  const collected = Number(money_.collected);
  const pending = Number(money_.pending);
  const refunded = Number(money_.refunded);

  return (
    <main>
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-12 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§09</span> ANALYTICS — AGGREGATED FROM
            LIVE ROWS
          </div>
          <div className="mt-5 grid grid-cols-12 gap-6">
            <h1 className="col-span-12 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] text-ink-deep lg:col-span-7">
              What the roster <span className="italic">actually did.</span>
            </h1>
            <p className="col-span-12 max-w-[46ch] self-end text-[14px] leading-relaxed text-graphite lg:col-span-5">
              Every figure below is a SQL aggregate over appointments, payments,
              prescriptions and messages — no cached counters, no sample data.
              Counts refresh with the page.
            </p>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- money band */}
      <Section index="§09.1" label="REVENUE" tone="paper">
        <div className="grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["COLLECTED", collected, "bg-ink text-bone"],
            ["PENDING", pending, "bg-ink-wash text-ink"],
            ["REFUNDED", refunded, "bg-rule-soft text-graphite"],
            ["TRANSACTIONS", money_.n, "bg-paper text-ink"],
          ].map(([k, v, cls], i) => (
            <div key={k as string} className={`px-5 py-6 ${cls as string}`}>
              <div className="microlabel opacity-70">{k as string}</div>
              <div className="mt-3 font-mono text-[clamp(1.6rem,3vw,2.3rem)] leading-none tnum">
                <Counter
                  to={v as number}
                  prefix={i < 3 ? "$" : ""}
                  decimals={i < 3 ? 2 : 0}
                />
              </div>
              <div className="microlabel mt-3 opacity-60">
                {i < 3 ? "USD · GATEWAY NET" : "ROWS IN payments"}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-px bg-rule md:grid-cols-4">
          {[
            ["PATIENTS", a.counts.patients],
            ["CLINICIANS", a.counts.doctors],
            ["MESSAGES", a.counts.messages],
            ["METRIC READINGS", a.counts.metrics],
          ].map(([k, v]) => (
            <div key={k as string} className="bg-paper px-5 py-4">
              <div className="microlabel text-graphite-soft">{k as string}</div>
              <div className="mt-1.5 font-mono text-[24px] leading-none tnum text-ink">
                <Counter to={v as number} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* --------------------------------------------------- 14-day chart */}
      <Section index="§09.2" label="BOOKING VOLUME" tone="bone">
        <div className="grid grid-cols-12 gap-x-6 gap-y-8">
          <div className="col-span-12 lg:col-span-8">
            <div className="flex items-end justify-between">
              <h2 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink-deep">
                Last 14 days
              </h2>
              <span className="microlabel text-graphite-soft">
                <span className="mr-1 inline-block h-2 w-2 bg-ink align-middle" />
                COMPLETED ·{" "}
                <span className="mr-1 ml-3 inline-block h-2 w-2 bg-ink-tint align-middle" />
                ALL BOOKINGS
              </span>
            </div>

            <div className="mt-6 border border-rule bg-paper p-5">
              <div className="flex h-[240px] items-end gap-2">
                {series.map((d, i) => (
                  <Reveal key={d.label + i} delay={i * 0.02} className="flex h-full flex-1">
                    <div className="group flex h-full flex-1 flex-col justify-end">
                      <div className="relative flex h-full items-end">
                        <div
                          className="w-full bg-ink-tint/70 transition-colors group-hover:bg-ink-tint"
                          style={{
                            height: `${Math.max(3, (d.n / maxDaily) * 100)}%`,
                          }}
                          title={`${d.n} bookings`}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 bg-ink"
                          style={{
                            height: `${Math.max(2, (d.done / maxDaily) * 100)}%`,
                          }}
                          title={`${d.done} completed`}
                        />
                      </div>
                      <div className="mt-2 border-t border-rule pt-1.5 text-center font-mono text-[10px] tnum text-graphite-soft">
                        {d.label}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <p className="mt-3 font-mono text-[11px] text-graphite-soft">
              Source: appointments grouped by appointment_date · filter
              current_date − 13 days
            </p>
          </div>

          <div className="col-span-12 lg:col-span-4">
            <h3 className="text-[clamp(1.3rem,2.4vw,1.8rem)] leading-tight text-ink-deep">
              Status mix
            </h3>
            <div className="mt-5 space-y-3">
              {a.byStatus
                .slice()
                .sort((x, y) => y.n - x.n)
                .map((s) => (
                  <div key={s.status}>
                    <div className="flex items-baseline justify-between">
                      <span className="microlabel text-graphite">
                        {STATUS_LABEL[s.status] ?? s.status}
                      </span>
                      <span className="font-mono text-[12px] tnum text-ink">
                        {s.n} · {((s.n / totalAppts) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full bg-rule-soft">
                      <div
                        className={`h-full ${
                          s.status === "completed"
                            ? "bg-ink"
                            : s.status === "cancelled" || s.status === "no_show"
                              ? "bg-signal"
                              : "bg-ink-tint"
                        }`}
                        style={{ width: `${(s.n / totalAppts) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>

            <div className="mt-7 border border-rule bg-paper p-5">
              <div className="microlabel text-graphite">PATIENT SATISFACTION</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-[40px] leading-none tnum text-ink">
                  {Number(a.reviews.avg).toFixed(2)}
                </span>
                <span className="microlabel text-graphite-soft">
                  / 5.0 · {a.reviews.n} REVIEWS
                </span>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* --------------------------------------------------- specialisms */}
      <Section index="§09.3" label="BY SPECIALISM" tone="paper">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-y border-ink">
                {["SPECIALISM", "SHARE OF BOOKINGS", "VISITS", "GROSS", "AVG / VISIT"].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`microlabel py-2.5 text-graphite ${i > 1 ? "text-right" : ""} px-3 first:pl-0`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {a.bySpec.map((s) => {
                const gross = Number(s.revenue);
                return (
                  <tr key={s.spec} className="border-b border-rule hover:bg-ink-wash/50">
                    <td className="py-4 pl-0 pr-3 text-[15px] text-ink-deep">
                      {s.spec}
                    </td>
                    <td className="px-3 py-4">
                      <div className="h-2.5 w-full bg-rule-soft">
                        <div
                          className="h-full bg-ink"
                          style={{
                            width: `${(s.n / maxSpec) * 100}%`,
                          }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-4 text-right font-mono text-[13px] tnum text-ink">
                      {s.n}
                    </td>
                    <td className="px-3 py-4 text-right font-mono text-[13px] tnum text-ink">
                      {money(gross)}
                    </td>
                    <td className="px-3 py-4 text-right font-mono text-[13px] tnum text-graphite">
                      {s.n ? money(gross / s.n) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              "COMPLETION RATE",
              `${(( (a.byStatus.find((x) => x.status === "completed")?.n ?? 0) / totalAppts) * 100).toFixed(1)}%`,
              "COMPLETED ÷ ALL BOOKINGS",
            ],
            [
              "CANCELLATION RATE",
              `${(((a.byStatus.find((x) => x.status === "cancelled")?.n ?? 0) / totalAppts) * 100).toFixed(1)}%`,
              "CANCELLED ÷ ALL BOOKINGS",
            ],
            [
              "NO-SHOW RATE",
              `${(((a.byStatus.find((x) => x.status === "no_show")?.n ?? 0) / totalAppts) * 100).toFixed(1)}%`,
              "NO SHOW ÷ ALL BOOKINGS",
            ],
            [
              "AVG VALUE / VISIT",
              money(collected / Math.max(1, a.byStatus.find((x) => x.status === "completed")?.n ?? 1)),
              "COLLECTED ÷ COMPLETED",
            ],
          ].map(([k, v, n]) => (
            <div key={k} className="bg-paper px-5 py-5">
              <div className="microlabel text-graphite-soft">{k}</div>
              <div className="mt-2 font-mono text-[26px] leading-none tnum text-ink">
                {v}
              </div>
              <div className="microlabel mt-2.5 text-graphite-soft">{n}</div>
            </div>
          ))}
        </div>
      </Section>
    </main>
  );
}
