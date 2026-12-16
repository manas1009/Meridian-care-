import { Section } from "@/components/bits";
import { DoctorDirectory } from "@/components/DoctorDirectory";
import { listDoctors } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clinicians" };

export default async function DoctorsPage() {
  const doctors = await listDoctors();

  return (
    <main>
      <section className="border-b border-rule bg-bone">
        <div className="chartgrid absolute inset-x-0 h-px" aria-hidden />
        <div className="mx-auto max-w-[1440px] px-5 pt-12 pb-12 md:px-10 md:pt-16">
          <div className="microlabel text-graphite">
            <span className="text-signal">§02</span> DIRECTORY — SIX SPECIALISMS
          </div>
          <div className="mt-5 grid grid-cols-12 gap-6">
            <h1 className="col-span-12 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] text-ink-deep lg:col-span-7">
              The rota, <span className="italic">as a table.</span>
            </h1>
            <p className="col-span-12 max-w-[48ch] self-end text-[14px] leading-relaxed text-graphite lg:col-span-5">
              No carousels, no hero shots. Fee, licence, rating and the genuinely
              next open slot — the four things you actually decide on. Slots are
              derived from each clinician&rsquo;s availability rows and reduced
              by anything already booked.
            </p>
          </div>
        </div>
      </section>

      <Section index="§02.1" label="FILTER" tone="paper">
        <DoctorDirectory doctors={doctors} />
      </Section>
    </main>
  );
}
