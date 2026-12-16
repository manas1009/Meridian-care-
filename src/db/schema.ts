import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  real,
  boolean,
  date,
  time,
  timestamp,
  decimal,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: varchar("username", { length: 150 }).notNull().unique(),
    email: varchar("email", { length: 254 }).notNull().unique(),
    password: varchar("password", { length: 128 }).notNull(),
    firstName: varchar("first_name", { length: 150 }).notNull(),
    lastName: varchar("last_name", { length: 150 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("patient"), // patient | doctor | admin
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("users_username_idx").on(t.username)],
);

/* ------------------------------------------------------------------ */
/* Doctors / Patients                                                  */
/* ------------------------------------------------------------------ */

export const doctors = pgTable(
  "doctors",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" })
      .unique(),
    specialization: varchar("specialization", { length: 100 }).notNull(),
    qualification: varchar("qualification", { length: 200 }).notNull(),
    experience: integer("experience").notNull().default(0),
    consultationFee: decimal("consultation_fee", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    isAvailable: boolean("is_available").notNull().default(true),
    bio: text("bio").notNull().default(""),
    photo: varchar("photo", { length: 255 }).notNull().default(""),
    licenseNo: varchar("license_no", { length: 40 }).notNull().default(""),
    rating: real("rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("doctors_spec_idx").on(t.specialization)],
);

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  dateOfBirth: date("date_of_birth").notNull(),
  gender: varchar("gender", { length: 10 }).notNull(),
  bloodGroup: varchar("blood_group", { length: 5 }).notNull().default(""),
  address: text("address").notNull().default(""),
  phone: varchar("phone", { length: 15 }).notNull(),
  emergencyContact: varchar("emergency_contact", { length: 15 }).notNull(),
  medicalHistory: text("medical_history").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Availability                                                        */
/* ------------------------------------------------------------------ */

export const availabilities = pgTable("availabilities", {
  id: serial("id").primaryKey(),
  doctorId: integer("doctor_id")
    .notNull()
    .references(() => doctors.id, { onDelete: "cascade" }),
  day: varchar("day", { length: 12 }).notNull(), // monday … sunday
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  slotDuration: integer("slot_duration").notNull().default(30),
  isActive: boolean("is_active").notNull().default(true),
});

/* ------------------------------------------------------------------ */
/* Appointments                                                        */
/* ------------------------------------------------------------------ */

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    doctorId: integer("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    appointmentDate: date("appointment_date").notNull(),
    appointmentTime: time("appointment_time").notNull(),
    mode: varchar("mode", { length: 12 }).notNull().default("video"), // video | chat | phone
    status: varchar("status", { length: 16 })
      .notNull()
      .default("scheduled"), // scheduled|confirmed|in_progress|completed|cancelled|no_show
    symptoms: text("symptoms").notNull().default(""),
    diagnosis: text("diagnosis").notNull().default(""),
    notes: text("notes").notNull().default(""),
    meetingLink: varchar("meeting_link", { length: 255 }).notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("appt_patient_idx").on(t.patientId),
    index("appt_doctor_idx").on(t.doctorId),
    index("appt_date_idx").on(t.appointmentDate),
  ],
);

/* ------------------------------------------------------------------ */
/* Prescriptions                                                       */
/* ------------------------------------------------------------------ */

export const prescriptions = pgTable("prescriptions", {
  id: serial("id").primaryKey(),
  appointmentId: integer("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  doctorId: integer("doctor_id")
    .notNull()
    .references(() => doctors.id, { onDelete: "cascade" }),
  prescribedDate: date("prescribed_date").notNull().default(sql`current_date`),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const prescriptionItems = pgTable("prescription_items", {
  id: serial("id").primaryKey(),
  prescriptionId: integer("prescription_id")
    .notNull()
    .references(() => prescriptions.id, { onDelete: "cascade" }),
  medicineName: varchar("medicine_name", { length: 200 }).notNull(),
  dosage: varchar("dosage", { length: 50 }).notNull(),
  frequency: varchar("frequency", { length: 100 }).notNull(),
  duration: varchar("duration", { length: 50 }).notNull(),
  instructions: text("instructions").notNull().default(""),
});

/* ------------------------------------------------------------------ */
/* Messaging                                                           */
/* ------------------------------------------------------------------ */

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    senderId: integer("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    receiverId: integer("receiver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    appointmentId: integer("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    content: text("content").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("msg_pair_idx").on(t.senderId, t.receiverId)],
);

/* ------------------------------------------------------------------ */
/* Monitoring                                                          */
/* ------------------------------------------------------------------ */

export const healthMetrics = pgTable(
  "health_metrics",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    bpSystolic: integer("blood_pressure_systolic"),
    bpDiastolic: integer("blood_pressure_diastolic"),
    heartRate: integer("heart_rate"),
    temperature: real("temperature"),
    weight: real("weight"),
    bloodSugar: real("blood_sugar"),
    oxygenLevel: integer("oxygen_level"),
    recordedDate: timestamp("recorded_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    notes: text("notes").notNull().default(""),
  },
  (t) => [index("metric_patient_idx").on(t.patientId)],
);

/* ------------------------------------------------------------------ */
/* Payments / Reviews                                                  */
/* ------------------------------------------------------------------ */

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    appointmentId: integer("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    paymentId: varchar("payment_id", { length: 100 }).notNull().unique(),
    status: varchar("status", { length: 12 }).notNull().default("pending"),
    paymentDate: timestamp("payment_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("pay_patient_idx").on(t.patientId)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    appointmentId: integer("appointment_id")
      .notNull()
      .unique()
      .references(() => appointments.id, { onDelete: "cascade" }),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    doctorId: integer("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("review_doctor_idx").on(t.doctorId)],
);

/* Convenience row types */
export type User = typeof users.$inferSelect;
export type Doctor = typeof doctors.$inferSelect;
export type Patient = typeof patients.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type Prescription = typeof prescriptions.$inferSelect;
export type PrescriptionItem = typeof prescriptionItems.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type HealthMetric = typeof healthMetrics.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Availability = typeof availabilities.$inferSelect;
