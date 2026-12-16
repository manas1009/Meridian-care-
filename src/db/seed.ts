import { db } from "./index";
import * as t from "./schema";
import { eq } from "drizzle-orm";

/* deterministic PRNG so reseeding gives stable data */
let s = 20260214;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

const iso = (d: Date) => d.toISOString().slice(0, 10);
const today = new Date();
today.setHours(0, 0, 0, 0);
const shift = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d;
};

const DAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

async function main() {
  console.log("· clearing tables");
  for (const tbl of [
    t.reviews,
    t.payments,
    t.messages,
    t.healthMetrics,
    t.prescriptionItems,
    t.prescriptions,
    t.availabilities,
    t.appointments,
    t.patients,
    t.doctors,
    t.users,
  ]) {
    await db.delete(tbl);
  }

  /* -------------------------------------------------- users + profiles */
  console.log("· users, doctors, patients");
  const doctorSeeds = [
    {
      first: "Amara",
      last: "Okafor",
      spec: "Cardiology",
      qual: "MBBS, MD, FACC",
      exp: 14,
      fee: "85.00",
      photo: "/images/clinician-okafor.jpg",
      license: "MD-4471-CA",
      rating: 4.9,
      reviews: 214,
      bio: "Interventional cardiologist with a focus on heart-failure management and post-stent follow-up. Runs a weekly hypertension clinic and reads echocardiograms in-house.",
    },
    {
      first: "Ravi",
      last: "Menon",
      spec: "Internal Medicine",
      qual: "MBBS, MD (Gen. Med.)",
      exp: 9,
      fee: "60.00",
      photo: "",
      license: "MD-8820-IN",
      rating: 4.7,
      reviews: 168,
      bio: "General internist handling chronic disease follow-up, diabetes titration and undifferentiated fatigue. Prefers a full history before any prescription.",
    },
    {
      first: "Lena",
      last: "Hoffmann",
      spec: "Dermatology",
      qual: "MD, FAAD",
      exp: 11,
      fee: "70.00",
      photo: "",
      license: "MD-1195-DE",
      rating: 4.8,
      reviews: 143,
      bio: "Medical and surgical dermatology. Special interest in inflammatory dermatoses, teledermoscopy triage and biologic therapy monitoring.",
    },
    {
      first: "Samuel",
      last: "Achebe",
      spec: "Pediatrics",
      qual: "MBBS, DCH, IGCP",
      exp: 17,
      fee: "55.00",
      photo: "",
      license: "MD-6032-NG",
      rating: 4.9,
      reviews: 302,
      bio: "Community paediatrician covering newborn checks, immunisation schedules and childhood asthma. Consults in English and Igbo.",
    },
    {
      first: "Priya",
      last: "Raman",
      spec: "Psychiatry",
      qual: "MBBS, MD (Psychiatry)",
      exp: 8,
      fee: "95.00",
      photo: "",
      license: "MD-2277-IN",
      rating: 4.8,
      reviews: 121,
      bio: "Consultation-liaison psychiatrist working with anxiety, insomnia and workplace burnout. CBT-informed, cautious with prescribing.",
    },
    {
      first: "Tomás",
      last: "Ferreira",
      spec: "Orthopedics",
      qual: "MD, MS (Ortho.)",
      exp: 13,
      fee: "80.00",
      photo: "",
      license: "MD-5514-PT",
      rating: 4.6,
      reviews: 97,
      bio: "Orthopaedic surgeon managing sports injury, knee osteoarthritis and post-operative rehabilitation over video where possible.",
    },
  ];

  const doctorIds: number[] = [];
  for (const d of doctorSeeds) {
    const [u] = await db
      .insert(t.users)
      .values({
        username: `${d.first}.${d.last}`.toLowerCase(),
        email: `${d.first}.${d.last}@meridian.care`.toLowerCase(),
        password: "demo-pass-123",
        firstName: d.first,
        lastName: d.last,
        role: "doctor",
      })
      .returning({ id: t.users.id });
    const [doc] = await db
      .insert(t.doctors)
      .values({
        userId: u.id,
        specialization: d.spec,
        qualification: d.qual,
        experience: d.exp,
        consultationFee: d.fee,
        bio: d.bio,
        photo: d.photo,
        licenseNo: d.license,
        rating: d.rating,
        reviewCount: d.reviews,
        isAvailable: true,
      })
      .returning({ id: t.doctors.id });
    doctorIds.push(doc.id);
  }

  const patientSeeds = [
    ["Nadia", "Serrano", "1992-03-14", "F", "O+", "+1 415 220 4471", "+1 415 220 4402", "Hypothyroidism (levothyroxine 50mcg daily). No known drug allergies."],
    ["Marcus", "Bell", "1978-11-02", "M", "A-", "+1 415 771 0093", "+1 415 771 0094", "Type 2 diabetes, metformin 1g BD. Former smoker, 12 pack-years."],
    ["Ines", "Duarte", "2001-06-27", "F", "B+", "+1 415 338 1120", "+1 415 338 1121", "Seasonal asthma, salbutamol PRN."],
    ["Kofi", "Mensah", "1965-01-19", "M", "AB+", "+1 415 902 6614", "+1 415 902 6615", "Hypertension, amlodipine 5mg OD. Prior MI 2019."],
    ["Hannah", "Wexler", "1988-09-08", "F", "O-", "+1 415 447 8821", "+1 415 447 8822", "Migraine with aura, sumatriptan PRN."],
    ["Diego", "Salazar", "1995-12-30", "M", "A+", "+1 415 610 3345", "+1 415 610 3346", "Nil significant."],
    ["Aiko", "Tanaka", "1983-04-05", "F", "B-", "+1 415 289 7712", "+1 415 289 7713", "Recurrent UTI, prophylactic nitrofurantoin."],
    ["Peter", "Okonkwo", "1971-07-21", "M", "O+", "+1 415 556 2290", "+1 415 556 2291", "CKD stage 3a, renal diet follow-up."],
    ["Sofia", "Lindqvist", "2014-02-11", "F", "A+", "+1 415 118 4409", "+1 415 118 4410", "Atopic eczema, emollients TDS."],
    ["Omar", "Haddad", "1990-08-16", "M", "O-", "+1 415 673 5518", "+1 415 673 5519", "Obesity class I, metformin started for prediabetes."],
  ];

  const patientIds: number[] = [];
  for (const [fn, ln, dob, gen, bg, phone, ec, hx] of patientSeeds) {
    const [u] = await db
      .insert(t.users)
      .values({
        username: `${fn}.${ln}`.toLowerCase(),
        email: `${fn}.${ln}@mail.com`.toLowerCase(),
        password: "demo-pass-123",
        firstName: fn,
        lastName: ln,
        role: "patient",
      })
      .returning({ id: t.users.id });
    const [p] = await db
      .insert(t.patients)
      .values({
        userId: u.id,
        dateOfBirth: dob,
        gender: gen,
        bloodGroup: bg,
        address: `${int(12, 940)} ${pick(["Valencia", "Folsom", "Guerrero", "Mission", "Hayes"])} St, San Francisco, CA`,
        phone,
        emergencyContact: ec,
        medicalHistory: hx,
      })
      .returning({ id: t.patients.id });
    patientIds.push(p.id);
  }

  /* ------------------------------------------------------- availabilities */
  console.log("· availability");
  const patterns: Record<string, [string, string][]> = {
    mon: [["09:00:00", "12:00:00"], ["14:00:00", "17:30:00"]],
    tue: [["09:00:00", "12:00:00"], ["14:00:00", "17:30:00"]],
    wed: [["10:00:00", "13:00:00"], ["15:00:00", "18:00:00"]],
    thu: [["09:00:00", "12:00:00"], ["14:00:00", "17:30:00"]],
    fri: [["09:00:00", "13:00:00"]],
    sat: [["09:00:00", "13:00:00"]],
  };
  const availRows: (typeof t.availabilities.$inferInsert)[] = [];
  for (const did of doctorIds) {
    for (const day of ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]) {
      const key = day.slice(0, 3);
      for (const [st, et] of patterns[key]) {
        availRows.push({
          doctorId: did,
          day,
          startTime: st,
          endTime: et,
          slotDuration: 30,
          isActive: true,
        });
      }
    }
  }
  await db.insert(t.availabilities).values(availRows);

  /* -------------------------------------------------------- appointments */
  console.log("· appointments, payments, prescriptions");
  const statuses = [
    "completed",
    "completed",
    "completed",
    "completed",
    "cancelled",
    "confirmed",
    "confirmed",
    "scheduled",
    "scheduled",
    "no_show",
  ];
  const modes = ["video", "video", "video", "chat", "phone"];
  const symptomPool = [
    "Intermittent chest tightness on exertion, worse climbing stairs for the last ten days.",
    "Review of HbA1c and medication titration; fasting glucose trending up since December.",
    "Itchy eczematous patches on both antecubital fossae, sleep disturbed by scratching.",
    "Child with nocturnal cough and wheeze, reliever used four times this week.",
    "Sleep onset insomnia for six weeks, work pressure high, no daytime sedation wanted.",
    "Right knee pain after a five-a-side match, swelling mild, no locking or giving way.",
    "Follow-up on levothyroxine dose; fatigue improving but still cold-intolerant.",
    "Recurrent urinary symptoms, culture pending, requesting a prescription review.",
    "Migraine frequency increased to four per month, triptan working but overused.",
    "Pre-op medical clearance for a minor day-case procedure under sedation.",
  ];
  const diagnosisPool = [
    "Stable angina, likely — commence GTN spray, cardiology review in 6 weeks.",
    "Type 2 diabetes, suboptimal control — uptitrate metformin, repeat HbA1c in 3 months.",
    "Atopic dermatitis, moderate — topical corticosteroid burst plus emollient ladder.",
    "Mild persistent asthma — step up ICS, inhaler technique reviewed on camera.",
    "Adjustment disorder with insomnia — sleep hygiene, consider CBT-I referral.",
    "Likely meniscal strain — RICE, MRI if not settling in 3 weeks.",
    "Hypothyroidism, euthyroid on current dose — continue as is.",
    "Lower UTI — nitrofurantoin 100mg BD for 5 days.",
    "Chronic migraine with medication overuse — taper analgesic, start prophylaxis.",
    "Anaesthetic fitness satisfactory — advise fasting from midnight.",
  ];

  const apptIds: number[] = [];
  for (let i = 0; i < 30; i++) {
    const offset = i < 12 ? -int(1, 45) : int(0, 21);
    const d = shift(offset);
    while (d.getDay() === 0) d.setDate(d.getDate() + 1);
    const hour = pick([9, 9, 10, 11, 14, 15, 16, 16]);
    const mins = pick([0, 0, 30]);
    const status =
      offset < 0
        ? statuses[i % statuses.length]
        : pick(["scheduled", "confirmed", "scheduled"]);
    const mode = pick(modes);
    const patientId = patientIds[i % patientIds.length];
    const doctorId = doctorIds[(i * 3 + 1) % doctorIds.length];
    const [a] = await db
      .insert(t.appointments)
      .values({
        patientId,
        doctorId,
        appointmentDate: iso(d),
        appointmentTime: `${String(hour).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00`,
        mode,
        status,
        symptoms: symptomPool[i % symptomPool.length],
        diagnosis: status === "completed" ? diagnosisPool[i % diagnosisPool.length] : "",
        notes:
          status === "completed"
            ? "Consultation delivered over video. Patient advised to message the clinic if symptoms recur."
            : "",
        meetingLink: `https://meet.meridian.care/room/${(1000 + i * 37).toString(36)}${i}`,
      })
      .returning({ id: t.appointments.id });
    apptIds.push(a.id);

    const fee = Number(doctorSeeds[doctorIds.indexOf(doctorId)].fee);
    const payStatus =
      status === "cancelled"
        ? "refunded"
        : status === "no_show"
          ? "failed"
          : status === "completed"
            ? "completed"
            : rnd() > 0.45
              ? "completed"
              : "pending";
    await db.insert(t.payments).values({
      appointmentId: a.id,
      patientId,
      amount: fee.toFixed(2),
      paymentId: `pay_${(a.id * 7919).toString(36).toUpperCase()}${a.id}`,
      status: payStatus,
      paymentDate: payStatus === "completed" ? new Date(d.getTime() - 86400000) : null,
    });
  }

  /* one guaranteed upcoming appointment for the demo patient with the featured doctor */
  const heroDate = shift(1);
  while (heroDate.getDay() === 0 || heroDate.getDay() === 6) heroDate.setDate(heroDate.getDate() + 1);
  const [hero] = await db
    .insert(t.appointments)
    .values({
      patientId: patientIds[0],
      doctorId: doctorIds[0],
      appointmentDate: iso(heroDate),
      appointmentTime: "10:30:00",
      mode: "video",
      status: "confirmed",
      symptoms:
        "Palpitations after climbing three flights, two episodes this week, no rest pain. Home BP log attached.",
      meetingLink: "https://meet.meridian.care/room/meridian-01",
    })
    .returning({ id: t.appointments.id });
  apptIds.push(hero.id);
  await db.insert(t.payments).values({
    appointmentId: hero.id,
    patientId: patientIds[0],
    amount: "85.00",
    paymentId: "pay_MERIDIAN01",
    status: "completed",
    paymentDate: new Date(),
  });

  /* prescriptions */
  const medPool = [
    ["Bisoprolol", "2.5mg", "Once daily (morning)", "28 days", "Take with food. Do not stop abruptly."],
    ["Atorvastatin", "20mg", "Once daily (night)", "28 days", "Avoid grapefruit juice."],
    ["Metformin", "500mg", "Twice daily (with meals)", "30 days", "Review GI tolerance after 2 weeks."],
    ["Salbutamol inhaler", "100mcg", "Two puffs as needed", "30 days", "Max 8 puffs/day. Seek help if needing it more."],
    ["Levothyroxine", "50mcg", "Once daily (fasting)", "28 days", "Take 30 min before breakfast."],
    ["Nitrofurantoin", "100mg", "Twice daily", "5 days", "Complete the full course. Take with food."],
    ["Sumatriptan", "50mg", "At migraine onset, max 2/day", "9 days", "Limit to 10 days/month to avoid rebound."],
    ["Emollient cream", "500g", "Four times daily", "60 days", "Apply generously within 3 minutes of bathing."],
    ["Amlodipine", "5mg", "Once daily", "28 days", "Monitor for ankle swelling."],
    ["Melatonin MR", "2mg", "Once nightly", "28 days", "Use alongside sleep hygiene advice."],
  ];

  const completed = apptIds.slice(0, 14);
  for (let i = 0; i < completed.length; i++) {
    const apptId = completed[i];
    const [appt] = await db
      .select()
      .from(t.appointments)
      .where(eq(t.appointments.id, apptId));
    if (!appt) continue;
    const [rx] = await db
      .insert(t.prescriptions)
      .values({
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        prescribedDate: appt.appointmentDate,
        notes:
          i % 3 === 0
            ? "Review in clinic if symptoms persist beyond 14 days. Bloods requested."
            : "Dispense as written. Patient counselled on adherence during the call.",
      })
      .returning({ id: t.prescriptions.id });
    const n = 1 + (i % 3);
    const items = [];
    for (let k = 0; k < n; k++) {
      const m = medPool[(i * 2 + k) % medPool.length];
      items.push({
        prescriptionId: rx.id,
        medicineName: m[0],
        dosage: m[1],
        frequency: m[2],
        duration: m[3],
        instructions: m[4],
      });
    }
    await db.insert(t.prescriptionItems).values(items);
  }

  /* --------------------------------------------------------- messaging */
  console.log("· messages");
  const bodies = [
    "Morning — I've uploaded this week's BP log. Two readings over 140/90 on Tuesday.",
    "Thanks, I've reviewed it. Let's discuss on the call tomorrow at 10:30.",
    "Should I keep taking the beta blocker before the appointment?",
    "Yes, continue as prescribed. Don't stop it without talking to me first.",
    "The pharmacy says the prescription hasn't arrived yet.",
    "Re-sent just now — reference RX-4471. Let me know if it still doesn't show.",
    "Feeling much better since the dose change. Sleep is back to normal.",
    "Good to hear. We'll keep the same dose for another four weeks.",
    "Can I get a sick note for work covering Thursday and Friday?",
    "Done — it's attached to your record and emailed to you.",
    "I've had three headaches this week, all on the left side.",
    "Any visual disturbance or weakness with them?",
    "No weakness, but lights seem brighter than usual.",
    "That's worth an urgent review — I've opened a slot at 16:00 today.",
    "Is the knee swelling any better since the ice and elevation?",
    "Down by about half, still stiff in the morning.",
    "Good. Keep the brace on for walking and we'll reassess in a week.",
    "Is it safe to fly next week with this blood pressure?",
    "Controlled as it stands, yes. Carry your meds in hand luggage.",
    "The results came back normal, thank you for chasing them.",
  ];

  const msgRows: (typeof t.messages.$inferInsert)[] = [];
  for (let i = 0; i < 44; i++) {
    const doc = doctorIds[i % doctorIds.length];
    const pat = patientIds[i % patientIds.length];
    const docUser = await db
      .select({ id: t.users.id })
      .from(t.users)
      .innerJoin(t.doctors, eq(t.doctors.userId, t.users.id))
      .where(eq(t.doctors.id, doc));
    const patUser = await db
      .select({ id: t.users.id })
      .from(t.users)
      .innerJoin(t.patients, eq(t.patients.userId, t.users.id))
      .where(eq(t.patients.id, pat));
    const fromDoc = i % 2 === 0;
    const minsAgo = (44 - i) * 190 + int(0, 60);
    msgRows.push({
      senderId: fromDoc ? docUser[0].id : patUser[0].id,
      receiverId: fromDoc ? patUser[0].id : docUser[0].id,
      appointmentId: apptIds[i % apptIds.length],
      content: bodies[i % bodies.length],
      isRead: i > 7,
      readAt: i > 7 ? new Date(Date.now() - minsAgo * 60000 + 600000) : null,
      createdAt: new Date(Date.now() - minsAgo * 60000),
    });
  }
  await db.insert(t.messages).values(msgRows);

  /* ----------------------------------------------------- health metrics */
  console.log("· health metrics");
  const metricRows: (typeof t.healthMetrics.$inferInsert)[] = [];
  for (let p = 0; p < 4; p++) {
    const pid = patientIds[p];
    const baseSys = [124, 138, 118, 131][p];
    for (let i = 0; i < 18; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - (17 - i));
      d.setHours(pick([7, 8, 21]), pick([0, 15, 30, 45]), 0, 0);
      metricRows.push({
        patientId: pid,
        bpSystolic: baseSys + int(-8, 10),
        bpDiastolic: [76, 86, 72, 81][p] + int(-6, 7),
        heartRate: [68, 74, 62, 71][p] + int(-9, 12),
        temperature: Number((36.4 + rnd() * 0.9).toFixed(1)),
        weight: Number(([61, 88, 54, 102][p] + i * (p === 1 ? -0.12 : 0.03)).toFixed(1)),
        bloodSugar: [5.2, 8.4, 4.9, 6.6][p] + Number((rnd() * 1.4 - 0.5).toFixed(1)),
        oxygenLevel: [98, 96, 99, 97][p] + int(-1, 1),
        recordedDate: d,
        notes: i === 17 ? "Felt a little light-headed on standing." : "",
      });
    }
  }
  await db.insert(t.healthMetrics).values(metricRows);

  /* ------------------------------------------------------------ reviews */
  console.log("· reviews");
  const comments = [
    "Listened properly, explained the ECG findings without rushing, prescription arrived at my pharmacy within the hour.",
    "Straightforward and practical. Booked a follow-up before leaving the call.",
    "Very thorough history-taking for a video visit. Felt like a real consultation.",
    "Ran ten minutes late but messaged ahead to say so — appreciated.",
    "Clear explanation of the bloods and a plan I could actually follow.",
    "Kind with my son, got him to open up in about four minutes.",
    "Reviewed my medication properly instead of just renewing it.",
    "Helpful, though I'd have liked a written summary afterwards.",
  ];
  const reviewAppts = apptIds.slice(3, 11);
  for (let i = 0; i < reviewAppts.length; i++) {
    const [appt] = await db
      .select()
      .from(t.appointments)
      .where(eq(t.appointments.id, reviewAppts[i]));
    if (!appt) continue;
    try {
      await db.insert(t.reviews).values({
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        rating: int(4, 5),
        comment: comments[i % comments.length],
      });
    } catch {
      /* one-to-one, skip duplicates */
    }
  }

  console.log("✓ seed complete");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
