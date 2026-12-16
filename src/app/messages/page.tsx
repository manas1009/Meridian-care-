import { Section } from "@/components/bits";
import { Messaging, type MsgRow, type ThreadRow } from "@/components/Messaging";
import { threadWith, threads } from "@/lib/data";
import { db } from "@/db";
import * as t from "@/db/schema";
import { inArray } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Secure messaging" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const sp = await searchParams;
  const user = await getActiveUser();

  const raw = await threads(user.userId);
  const ids = raw.map((r) => Number(r.other));
  const people = ids.length
    ? await db.select().from(t.users).where(inArray(t.users.id, ids))
    : [];
  const byId = new Map(people.map((p) => [p.id, p]));

  const list: ThreadRow[] = raw.map((r) => {
    const other = Number(r.other);
    const person = byId.get(other);
    return {
      other,
      name: person ? `${person.firstName} ${person.lastName}` : "Unknown",
      role: person?.role === "doctor" ? "Clinician" : "Patient",
      last: r.last ?? "",
      lastAt: new Date(r.lastAt ?? Date.now()).toISOString(),
      unread: Number(r.unread ?? 0),
    };
  });

  const wanted = sp.with ? Number(sp.with) : (list[0]?.other ?? null);
  const msgs = wanted
    ? await threadWith(user.userId, wanted)
    : [];

  const messages: MsgRow[] = msgs.map((m) => ({
    id: m.id,
    senderId: m.senderId,
    content: m.content,
    createdAt: new Date(m.createdAt).toISOString(),
  }));

  return (
    <main>
      <section className="border-b border-rule bg-bone">
        <div className="mx-auto max-w-[1440px] px-5 pt-12 pb-11 md:px-10">
          <div className="microlabel text-graphite">
            <span className="text-signal">§06</span> SECURE MESSAGING —
            ENCRYPTED AT REST
          </div>
          <div className="mt-5 grid grid-cols-12 gap-6">
            <h1 className="col-span-12 text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] text-ink-deep lg:col-span-7">
              Written down, <span className="italic">not just sent.</span>
            </h1>
            <p className="col-span-12 max-w-[46ch] self-end text-[14px] leading-relaxed text-graphite lg:col-span-5">
              Threads are keyed to both accounts and, where one exists, to the
              appointment they concern. Opening a thread marks your side read and
              stamps <span className="font-mono text-[13px]">read_at</span> on the
              row — the same flag that drives the unread dot on the rail.
            </p>
          </div>
        </div>
      </section>

      <Section index="§06.1" label="INBOX" tone="paper">
        <Messaging
          threads={list}
          messages={messages}
          activeUserId={user.userId}
          activeWith={wanted}
        />
      </Section>
    </main>
  );
}
