"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, Video, MessageSquare, Phone } from "lucide-react";
import { Monogram } from "./bits";
import { fmt12, fmtDate, money, relDay } from "@/lib/format";

type DocOpt = {
  id: number;
  name: string;
  spec: string;
  fee: number;
  photo: string;
};

type Slot = { time: string; taken: boolean };

const MODES = [
  { key: "video", label: "Video call", icon: Video, note: "WebRTC, end-to-end" },
  { key: "chat", label: "Chat only", icon: MessageSquare, note: "Async, 24h reply" },
  { key: "phone", label: "Phone call", icon: Phone, note: "Dial-out to your number" },
];

export function BookingForm({
  doctors,
  initialDoctor,
  patientName,
}: {
  doctors: DocOpt[];
  initialDoctor?: number;
  patientName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [doctorId, setDoctorId] = useState<number>(
    initialDoctor && doctors.some((d) => d.id === initialDoctor)
      ? initialDoctor
      : doctors[0]?.id ?? 0,
  );
  const [dates, setDates] = useState<string[]>([]);
  const [date, setDate] = useState<string>("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [time, setTime] = useState<string>("");
  const [mode, setMode] = useState("video");
  const [symptoms, setSymptoms] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (docId: number, wanted?: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/availability?doctor=${docId}${wanted ? `&date=${wanted}` : ""}`,
      );
      const data = await res.json();
      setDates(data.dates ?? []);
      setDate((prev) => data.date ?? prev ?? data.dates?.[0] ?? "");
      setSlots(data.slots ?? []);
      setTime("");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (doctorId) void load(doctorId);
  }, [doctorId, load]);

  const selectDate = async (d: string) => {
    setDate(d);
    setTime("");
    setLoading(true);
    try {
      const res = await fetch(`/api/availability?doctor=${doctorId}&date=${d}`);
      const data = await res.json();
      setSlots(data.slots ?? []);
    } finally {
      setLoading(false);
    }
  };

  const doctor = doctors.find((d) => d.id === doctorId);
  const freeCount = slots.filter((s) => !s.taken).length;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ doctorId, date, time, mode, symptoms }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Booking failed.");
      router.push(`/dashboard?booked=${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed.");
      setBusy(false);
    }
  };

  const canIntake = Boolean(doctorId && date && time);

  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-8">
      {/* ------------------------------------------------ 01 clinician */}
      <div className="col-span-12 lg:col-span-4">
        <StepHead n="01" title="Clinician" done={Boolean(doctorId)} />
        <div className="mt-4 border-t border-rule">
          {doctors.map((d) => {
            const on = d.id === doctorId;
            return (
              <button
                key={d.id}
                onClick={() => {
                  setDoctorId(d.id);
                  setStep(2);
                }}
                className={`flex w-full items-center gap-3 border-b border-rule px-2 py-3 text-left transition-colors ${
                  on ? "bg-ink text-bone" : "hover:bg-ink-wash/60"
                }`}
              >
                {d.photo ? (
                  <img
                    src={d.photo}
                    alt=""
                    className={`h-9 w-9 shrink-0 object-cover object-top ${on ? "" : "saturate-[0.8]"}`}
                  />
                ) : (
                  <Monogram name={d.name} size={36} tone={on ? "bone" : "ink"} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">
                    {d.name}
                  </span>
                  <span
                    className={`microlabel block truncate ${on ? "text-ink-tint" : "text-graphite-soft"}`}
                  >
                    {d.spec}
                  </span>
                </span>
                <span className="font-mono text-[12px] tnum">{money(d.fee)}</span>
                {on && <Check size={14} className="text-signal" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ------------------------------------------------ 02 slot */}
      <div className="col-span-12 lg:col-span-4">
        <StepHead n="02" title="Date & slot" done={Boolean(time)} />
        <div className="mt-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1 thin-scroll">
            {dates.map((d) => (
              <button
                key={d}
                onClick={() => selectDate(d)}
                className={`shrink-0 border px-3 py-2 text-center transition-colors ${
                  date === d
                    ? "border-ink bg-ink text-bone"
                    : "border-rule text-graphite hover:border-ink hover:text-ink"
                }`}
              >
                <span className="microlabel block text-[8px] opacity-70">
                  {fmtDate(d).split(" ")[0].toUpperCase()}
                </span>
                <span className="mt-0.5 block font-mono text-[15px] tnum">
                  {d.slice(8)}
                </span>
                <span className="microlabel block text-[8px] opacity-70">
                  {fmtDate(d).split(" ")[1].toUpperCase()}
                </span>
              </button>
            ))}
            {!dates.length && (
              <div className="microlabel py-4 text-graphite-soft">
                NO OPEN DATES IN THE NEXT 3 WEEKS
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-rule pt-3">
            <span className="microlabel text-graphite">
              {date ? fmtDate(date).toUpperCase() : "SELECT A DATE"}
            </span>
            <span className="font-mono text-[10px] tnum text-graphite-soft">
              {loading ? "…" : `${freeCount} FREE / ${slots.length}`}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-5">
            {slots.map((s) => {
              const on = time === s.time;
              return (
                <button
                  key={s.time}
                  disabled={s.taken || loading}
                  onClick={() => {
                    setTime(s.taken ? "" : s.time);
                    setStep(3);
                  }}
                  className={`border py-2 font-mono text-[12px] tnum transition-colors ${
                    s.taken
                      ? "cursor-not-allowed border-rule bg-rule-soft text-graphite-soft line-through"
                      : on
                        ? "border-signal bg-signal text-paper"
                        : "border-ink-tint/50 bg-ink-wash text-ink hover:border-ink hover:bg-ink hover:text-bone"
                  }`}
                >
                  {s.time.slice(0, 5)}
                </button>
              );
            })}
            {!slots.length && !loading && (
              <div className="col-span-4 py-6 text-center sm:col-span-5">
                <div className="microlabel text-signal">CLINICIAN OFF DUTY</div>
                <p className="mt-2 text-[13px] text-graphite">
                  No availability rows for this day. Try another date above.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ 03 intake */}
      <div className="col-span-12 lg:col-span-4">
        <StepHead n="03" title="Intake" done={Boolean(time) && symptoms.length > 11} />
        <div className="mt-4">
          <div className="microlabel text-graphite">CONSULTATION MODE</div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => setMode(m.key)}
                className={`border px-2 py-2.5 text-center transition-colors ${
                  mode === m.key
                    ? "border-ink bg-ink text-bone"
                    : "border-rule text-graphite hover:border-ink hover:text-ink"
                }`}
              >
                <m.icon size={14} className="mx-auto" />
                <span className="microlabel mt-1.5 block text-[8px]">
                  {m.label}
                </span>
              </button>
            ))}
          </div>

          <label className="microlabel mt-5 block text-graphite" htmlFor="symptoms">
            SYMPTOMS — SEEN BY THE CLINICIAN
          </label>
          <textarea
            id="symptoms"
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            rows={5}
            placeholder="When did it start, what makes it better or worse, what have you already tried…"
            className="mt-2 w-full resize-none border border-rule bg-bone px-3 py-2.5 text-[14px] leading-relaxed text-ink-deep placeholder:text-graphite-soft focus:border-ink focus:outline-none"
          />
          <div className="flex justify-between font-mono text-[10px] tracking-[0.1em] text-graphite-soft tnum">
            <span>{symptoms.length} CHARS</span>
            <span>MIN 12</span>
          </div>

          <div className="mt-5 border border-ink bg-bone">
            <div className="microlabel border-b border-rule bg-ink-wash px-3 py-2 text-ink">
              SUMMARY
            </div>
            <dl className="divide-y divide-rule text-[13px]">
              {[
                ["PATIENT", patientName],
                ["CLINICIAN", doctor?.name ?? "—"],
                ["SPECIALISM", doctor?.spec ?? "—"],
                ["DATE", date ? fmtDate(date) : "—"],
                ["TIME", time ? fmt12(time) : "—"],
                ["RELATIVE", date && time ? relDay(date) : "—"],
                ["FEE", doctor ? money(doctor.fee) : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between px-3 py-2">
                  <dt className="microlabel text-graphite-soft">{k}</dt>
                  <dd className="font-mono text-[12px] tnum text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {error && (
            <p className="microlabel mt-3 border border-signal bg-signal/10 px-3 py-2 text-signal-deep">
              {error}
            </p>
          )}

          <button
            onClick={submit}
            disabled={!canIntake || symptoms.length < 12 || busy}
            className="microlabel mt-4 flex w-full items-center justify-center gap-2 bg-signal px-5 py-3.5 text-paper transition-colors hover:bg-signal-deep disabled:cursor-not-allowed disabled:bg-rule disabled:text-graphite-soft"
          >
            {busy ? (
              <>
                <Loader2 size={13} className="animate-spin" /> RESERVING…
              </>
            ) : (
              <>
                CONFIRM & PAY {doctor ? money(doctor.fee) : ""}{" "}
                <ArrowRight size={12} />
              </>
            )}
          </button>
          <p className="mt-2.5 text-center font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
            DEMO GATEWAY · NO REAL CARD IS CHARGED
          </p>
        </div>
      </div>
    </div>
  );
}

function StepHead({ n, title, done }: { n: string; title: string; done: boolean }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-ink pb-2">
      <span
        className={`microlabel flex h-5 w-5 items-center justify-center ${
          done ? "bg-signal text-paper" : "bg-ink text-bone"
        }`}
      >
        {n}
      </span>
      <span className="microlabel text-ink">{title}</span>
      {done && <Check size={13} className="ml-auto text-mint-deep" />}
    </div>
  );
}
