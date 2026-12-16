import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { Section } from "@/components/bits";
import { PrintButton } from "@/components/PrintButton";
import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";
import { fmtDate, fmtLong } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Prescriptions" };

export default async function PrescriptionsPage() {
  const user = await getActiveUser();

  const isDoctor = user.role === "doctor" && user.doctorId;
  const isPatient = user.role === "patient" && user.patientId;

  const rows = await db
    .select({
      rx: t.prescriptions,
      item: t.prescriptionItems,
      doc: t.doctors,
      du: t.users,
    })
    .from(t.prescriptions)
    .innerJoin(
      t.prescriptionItems,
      eq(t.prescriptionItems.prescriptionId, t.prescriptions.id),
    )
    .innerJoin(t.doctors, eq(t.doctors.id, t.prescriptions.doctorId))
    .innerJoin(t.users, eq(t.users.id, t.doctors.userId))
    .where(
      user.role === "doctor" && user.doctorId
        ? eq(t.prescriptions.doctorId, user.doctorId)
        : eq(t.prescriptions.patientId, user.patientId ?? -1),
    )
    .orderBy(t.prescriptions.prescribedDate);

  const patUsers = await db
    .select()
    .from(t.users)
    .innerJoin(t.patients, eq(t.patients.userId, t.users.id));
  const nameById = new Map(
    patUsers.map((p) => [
      p.patients.id,
      `${p.users.firstName} ${p.users.lastName}`,
    ]),
  );

  /* group */
  const grouped = new Map<number, (typeof rows)[number][]>();
  for (const r of rows) {
    const k = r.rx.id;
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k)!.push(r);
  }
  const scripts = [...grouped.entries()].sort((a, b) => b[0] - a[0]);

  return (
    <main>
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-12 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§07</span> PRESCRIPTION MANAGEMENT —{" "}
            {scripts.length} ON FILE
          </div>
          <div className="mt-5 grid grid-cols-12 gap-6">
            <h1 className="col-span-12 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] text-ink-deep lg:col-span-7">
              The <span className="italic">℞</span> pad, stamped and
              traceable.
            </h1>
            <div className="col-span-12 flex flex-col justify-end gap-4 lg:col-span-5">
              <p className="max-w-[46ch] text-[14px] leading-relaxed text-graphite">
                Each script carries the appointment it came from, the licence it
                was written under and every item with dose, frequency and
                duration. Nothing is editable after signing — corrections are new
                scripts.
              </p>
              <PrintButton />
            </div>
          </div>
        </div>
      </section>

      <Section index="§07.1" label="DISPENSE RECORD" tone="paper">
        {scripts.length === 0 && (
          <div className="border border-dashed border-rule px-6 py-16 text-center">
            <div className="microlabel text-signal">NO PRESCRIPTIONS YET</div>
            <p className="mx-auto mt-3 max-w-[46ch] text-[14px] text-graphite">
              {isDoctor
                ? "Prescriptions you sign during a consultation are written here immediately."
                : "Your clinician writes prescriptions during the consultation — they land here the moment they are signed."}
            </p>
            <Link
              href={isDoctor ? "/console" : "/book"}
              className="microlabel mt-5 inline-flex items-center gap-2 bg-ink px-5 py-3 text-bone hover:bg-ink-mid"
            >
              {isDoctor ? "OPEN CONSOLE" : "BOOK A VISIT"} <ArrowRight size={12} />
            </Link>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          {scripts.map(([rxId, group]) => {
            const first = group[0];
            const rx = first.rx;
            const doc = first.doc;
            const du = first.du;
            const patientName = nameById.get(rx.patientId) ?? "Patient";
            return (
              <article
                key={rxId}
                className="border border-ink bg-paper print:border-black"
              >
                {/* letterhead */}
                <header className="flex items-start justify-between border-b-2 border-ink px-5 py-4">
                  <div>
                    <div className="microlabel text-signal">
                      ℞ MERIDIAN CARE · TELEHEALTH
                    </div>
                    <div className="mt-2 font-display text-[30px] leading-none text-ink-deep">
                      Dr. {du.firstName} {du.lastName}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] tracking-[0.1em] text-graphite">
                      {doc.qualification} · LIC. {doc.licenseNo}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10px] tracking-[0.12em] text-graphite tnum">
                    RX-{rx.id}
                    <br />
                    {fmtDate(rx.prescribedDate)}
                    <br />
                    <span className="text-graphite-soft">
                      APPT-{rx.appointmentId}
                    </span>
                  </div>
                </header>

                {/* patient strip */}
                <div className="grid grid-cols-2 gap-px border-b border-rule bg-rule sm:grid-cols-4">
                  {[
                    ["PATIENT", isDoctor ? patientName : user.fullName],
                    ["DATE", fmtLong(rx.prescribedDate)],
                    ["ITEMS", String(group.length)],
                    ["STATUS", "ACTIVE"],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-paper px-4 py-2.5">
                      <div className="microlabel text-[8px] text-graphite-soft">
                        {k}
                      </div>
                      <div className="mt-1 truncate font-mono text-[12.5px] text-ink tnum">
                        {v}
                      </div>
                    </div>
                  ))}
                </div>

                {/* items */}
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-rule">
                      {["MEDICINE", "DOSE", "FREQUENCY", "DURATION"].map((h) => (
                        <th
                          key={h}
                          className="microlabel px-4 py-2 text-graphite-soft"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.map((g) => (
                      <tr key={g.item.id} className="border-b border-rule-soft align-top">
                        <td className="px-4 py-3">
                          <span className="block text-[15px] text-ink-deep">
                            {g.item.medicineName}
                          </span>
                          {g.item.instructions && (
                            <span className="mt-1 block max-w-[34ch] text-[12.5px] leading-snug text-graphite">
                              {g.item.instructions}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] tnum text-ink">
                          {g.item.dosage}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-graphite">
                          {g.item.frequency}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] tnum text-ink">
                          {g.item.duration}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {first.rx.notes && (
                  <div className="border-b border-rule bg-bone px-5 py-3">
                    <div className="microlabel text-graphite-soft">NOTES</div>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-deep">
                      {first.rx.notes}
                    </p>
                  </div>
                )}

                <footer className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <span className="microlabel text-graphite">
                    SIGNED {fmtDate(rx.prescribedDate)} · IMMUTABLE
                  </span>
                  <span className="font-display text-[24px] italic text-ink">
                    {du.firstName[0]}. {du.lastName}
                  </span>
                </footer>
              </article>
            );
          })}
        </div>
      </Section>
    </main>
  );
}
