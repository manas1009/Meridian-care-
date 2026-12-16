import { db } from "@/db";
import * as t from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";

export async function unreadCount(userId: number) {
  const rows = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(t.messages)
    .where(
      and(eq(t.messages.receiverId, userId), eq(t.messages.isRead, false)),
    );
  return rows[0]?.n ?? 0;
}

export async function conversationPartners(userId: number) {
  return db.execute(sql`
    select distinct case when sender_id = ${userId} then receiver_id else sender_id end as other_id
    from messages where sender_id = ${userId} or receiver_id = ${userId}
  `);
}

/** Every account, grouped, for the demo session switcher. */
export async function accounts() {
  const docs = await db
    .select({
      id: t.users.id,
      name: sql<string>`concat('Dr. ', ${t.users.firstName}, ' ', ${t.users.lastName})`,
      spec: t.doctors.specialization,
    })
    .from(t.users)
    .innerJoin(t.doctors, eq(t.doctors.userId, t.users.id));

  const pats = await db
    .select({
      id: t.users.id,
      name: sql<string>`concat(${t.users.firstName}, ' ', ${t.users.lastName})`,
      spec: sql<string>`'Patient'`,
    })
    .from(t.users)
    .innerJoin(t.patients, eq(t.patients.userId, t.users.id));

  return { docs, pats };
}
