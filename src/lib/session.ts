import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import * as t from "@/db/schema";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "mc_uid";

export type ActiveUser = {
  userId: number;
  role: "patient" | "doctor" | "admin";
  firstName: string;
  lastName: string;
  fullName: string;
  patientId: number | null;
  doctorId: number | null;
  email: string;
};

/** Resolves the signed-in account from the cookie. Defaults to the demo patient. */
export const getActiveUser = cache(async (): Promise<ActiveUser> => {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  const uid = raw ? Number.parseInt(raw, 10) : NaN;

  let user =
    Number.isFinite(uid) && uid > 0
      ? (
          await db.select().from(t.users).where(eq(t.users.id, uid))
        )[0]
      : undefined;

  if (!user) {
    const demo = await db
      .select()
      .from(t.users)
      .where(eq(t.users.username, "nadia.serrano"));
    user = demo[0] ?? (await db.select().from(t.users).limit(1))[0];
  }
  if (!user) {
    throw new Error("No accounts present — run the seed.");
  }

  let patientId: number | null = null;
  let doctorId: number | null = null;

  if (user.role === "patient") {
    const p = await db
      .select({ id: t.patients.id })
      .from(t.patients)
      .where(eq(t.patients.userId, user.id));
    patientId = p[0]?.id ?? null;
  } else if (user.role === "doctor") {
    const d = await db
      .select({ id: t.doctors.id })
      .from(t.doctors)
      .where(eq(t.doctors.userId, user.id));
    doctorId = d[0]?.id ?? null;
  }

  return {
    userId: user.id,
    role: user.role as ActiveUser["role"],
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: `${user.firstName} ${user.lastName}`,
    email: user.email,
    patientId,
    doctorId,
  };
});
