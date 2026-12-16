import { db } from "@/db";
import * as t from "@/db/schema";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";
import { eq } from "drizzle-orm";

/** Switch the demo account (role-based view of the platform). */
export async function POST(req: Request) {
  const { userId } = await req.json().catch(() => ({ userId: NaN }));
  const rows = Number.isFinite(userId)
    ? await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.id, userId))
    : [];
  if (!rows.length) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const res = NextResponse.json({ ok: true, userId: rows[0].id });
  res.cookies.set(SESSION_COOKIE, String(rows[0].id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
