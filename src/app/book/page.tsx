import { Section } from "@/components/bits";
import { BookingForm } from "@/components/BookingForm";
import { listDoctors } from "@/lib/data";
import { getActiveUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book a visit" };

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ doctor?: string }>;
}) {
  const sp = await searchParams;
  const user = await getActiveUser();
  const doctors = await listDoctors();

  return (
    <main>
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-12 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§03</span> ONLINE APPOINTMENTS —
            THREE-STEP INTAKE
          </div>
          <div className="mt-5 grid grid-cols-12 gap-6">
            <h1 className="col-span-12 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] text-ink-deep lg:col-span-7">
              Book a visit <span className="italic">in thirty seconds.</span>
            </h1>
            <p className="col-span-12 max-w-[46ch] self-end text-[14px] leading-relaxed text-graphite lg:col-span-5">
              Slots are computed from each clinician&rsquo;s{" "}
              <span className="font-mono text-[13px]">availabilities</span> rows
              and reduced live against anything already booked, so a slot you can
              click is a slot you will get. The appointment and its payment are
              written in one transaction.
            </p>
          </div>
        </div>
      </section>

      <Section index="§03.1" label="INTAKE" tone="paper">
        <BookingForm
          doctors={doctors.map((d) => ({
            id: d.id,
            name: d.name,
            spec: d.specialization,
            fee: d.fee,
            photo: d.photo,
          }))}
          initialDoctor={sp.doctor ? Number(sp.doctor) : undefined}
          patientName={user.fullName}
        />
      </Section>
    </main>
  );
}
