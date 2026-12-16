import { db } from "@/db";
import * as t from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getActiveUser } from "@/lib/session";

/** Send a secure message (optionally bound to an appointment). */
export async function POST(req: Request) {
  const user = await getActiveUser();
  const b = await req.json().catch(() => ({}));
  const receiverId = Number(b.receiverId);
  const content = String(b.content ?? "").trim();
  const appointmentId = b.appointmentId ? Number(b.appointmentId) : null;

  if (!Number.isFinite(receiverId) || receiverId === user.userId) {
    return Response.json({ error: "Recipient required." }, { status: 400 });
  }
  if (!content) {
    return Response.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const [msg] = await db
    .insert(t.messages)
    .values({
      senderId: user.userId,
      receiverId,
      appointmentId,
      content: content.slice(0, 2000),
    })
    .returning();

  return Response.json({ ok: true, id: msg.id });
}

/** Mark the thread with `other` as read. */
export async function PATCH(req: Request) {
  const user = await getActiveUser();
  const b = await req.json().catch(() => ({}));
  const other = Number(b.otherId);
  if (!Number.isFinite(other)) {
    return Response.json({ error: "otherId required" }, { status: 400 });
  }

  await db
    .update(t.messages)
    .set({ isRead: true, readAt: new Date() })
    .where(
      and(eq(t.messages.receiverId, user.userId), eq(t.messages.senderId, other)),
    );

  return Response.json({ ok: true });
}
