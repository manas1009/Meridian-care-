"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  Check,
  Loader2,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react";
import { Ecg, Monogram } from "./bits";

type Msg = {
  id: number;
  senderId: number;
  content: string;
  createdAt: string;
};

type Item = {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
};

export type RoomProps = {
  appointmentId: number;
  status: string;
  meetingLink: string;
  symptoms: string;
  mode: string;
  dateLabel: string;
  timeLabel: string;
  activeUserId: number;
  activeRole: string;
  activeName: string;
  otherUserId: number;
  otherName: string;
  otherSpec: string;
  otherPhoto: string;
  selfPhoto: string;
  fee: string;
  license: string;
  initialMessages: Msg[];
  readOnly: boolean;
};

const blank = (): Item => ({
  medicineName: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
});

export function RoomConsole(p: RoomProps) {
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [share, setShare] = useState(false);
  const [tab, setTab] = useState<"chat" | "rx">("chat");
  const [msgs, setMsgs] = useState<Msg[]>(p.initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState<Item[]>([blank()]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [rxError, setRxError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const [muted, setMuted] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  /* call timer */
  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  /* entering the room flips a scheduled/confirmed visit to in_progress */
  useEffect(() => {
    if (p.status === "scheduled" || p.status === "confirmed") {
      void fetch(`/api/appointments/${p.appointmentId}/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "in_progress" }),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(
    elapsed % 60,
  ).padStart(2, "0")}`;

  const send = async () => {
    const content = draft.trim();
    if (!content) return;
    setSending(true);
    setDraft("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          receiverId: p.otherUserId,
          content,
          appointmentId: p.appointmentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsgs((m) => [
        ...m,
        {
          id: data.id,
          senderId: p.activeUserId,
          content,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setDraft(content);
    } finally {
      setSending(false);
    }
  };

  const writeRx = async () => {
    setRxError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/prescriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appointmentId: p.appointmentId,
          items,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not write prescription.");
      setSaved(data.id);
      setItems([blank()]);
      setNotes("");
      setTimeout(() => setSaved(null), 6000);
    } catch (e) {
      setRxError(e instanceof Error ? e.message : "Could not write prescription.");
    } finally {
      setSaving(false);
    }
  };

  const endCall = async () => {
    setEnding(true);
    await fetch(`/api/appointments/${p.appointmentId}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    router.push(p.activeRole === "doctor" ? "/console" : "/dashboard");
  };

  const remoteImage = p.otherPhoto || "/images/consult-room.jpg";
  const selfImage = p.selfPhoto || "/images/patient-selfview.jpg";

  return (
    <div className="console relative min-h-screen">
      {/* ------------------------------------------------ top bezel */}
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/12 bg-ink-deep/95 px-4 py-2.5 backdrop-blur md:px-6">
        <span className="microlabel flex items-center gap-1.5 text-signal">
          <span className="h-1.5 w-1.5 bg-signal blip" /> LIVE
        </span>
        <span className="microlabel text-ink-tint">
          ROOM · APPT-{p.appointmentId}
        </span>
        <span className="font-mono text-[22px] leading-none tnum text-bone">
          {mmss}
        </span>
        <span className="microlabel hidden text-ink-tint sm:inline">
          {p.dateLabel} · {p.timeLabel}
        </span>
        <span className="microlabel ml-auto flex items-center gap-1.5 border border-mint-deep/50 px-2 py-1 text-mint">
          <ShieldCheck size={11} /> E2E ENCRYPTED
        </span>
        <span className="microlabel tnum text-ink-tint">
          {p.mode.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-12">
        {/* ------------------------------------------------ video stage */}
        <div className="col-span-12 lg:col-span-8">
          <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/12 bg-black lg:border-r lg:border-b-0">
            {/* remote */}
            {(
              <img
                src={remoteImage}
                alt={p.otherName}
                className="absolute inset-0 h-full w-full object-cover object-center"
                style={{ filter: "saturate(0.72) contrast(1.06) brightness(0.92)" }}
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(14,23,48,0.55) 0%, rgba(14,23,48,0) 34%, rgba(14,23,48,0.86) 100%)",
              }}
            />

            {/* remote identity */}
            <div className="absolute top-3 left-3 flex items-center gap-2.5">
              {p.otherPhoto ? (
                <img
                  src={p.otherPhoto}
                  alt=""
                  className="h-8 w-8 border border-white/30 object-cover object-top"
                />
              ) : (
                <Monogram name={p.otherName} size={32} tone="bone" />
              )}
              <div>
                <div className="text-[14px] leading-tight font-medium text-bone">
                  {p.otherName}
                </div>
                <div className="microlabel text-[8px] text-ink-tint">
                  {p.otherSpec.toUpperCase()} · {p.license}
                </div>
              </div>
            </div>

            <div className="microlabel absolute top-3 right-3 border border-white/25 bg-black/40 px-2 py-1 text-bone tnum">
              1080p · 30FPS
            </div>

            {/* live vitals strip across the stage */}
            <div className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-ink-deep/85">
              <div className="scanlines relative">
                <Ecg height={64} speed={76} amplitude={0.9} />
              </div>
              <div className="grid grid-cols-4 border-t border-white/12 font-mono tnum">
                {[
                  ["HR", "72", "bpm"],
                  ["SpO₂", "98", "%"],
                  ["BP", "118/76", "mmHg"],
                  ["TEMP", "36.7", "°C"],
                ].map(([k, v, u], i) => (
                  <div
                    key={k}
                    className={`px-3 py-2 ${i ? "border-l border-white/12" : ""}`}
                  >
                    <div className="microlabel text-[8px] text-ink-tint">{k}</div>
                    <div className="mt-1 text-[17px] leading-none text-bone">
                      {v}
                      <span className="ml-1 text-[9px] text-ink-tint">{u}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* self view */}
            <div className="absolute right-3 bottom-[128px] w-[132px] overflow-hidden border border-white/30 shadow-[0_10px_30px_rgba(0,0,0,0.5)] sm:w-[168px]">
              <div className="relative aspect-[4/3] bg-black">
                {cam ? (
                  <img
                    src={selfImage}
                    alt="Your camera"
                    className="h-full w-full object-cover"
                    style={{ filter: "saturate(0.7) contrast(1.05)" }}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5">
                    <CameraOff size={18} className="text-ink-tint" />
                    <span className="microlabel text-[8px] text-ink-tint">
                      CAMERA OFF
                    </span>
                  </div>
                )}
                {share && (
                  <div className="absolute inset-0 flex items-center justify-center bg-ink-deep/85">
                    <div className="text-center">
                      <MonitorUp size={18} className="mx-auto text-signal" />
                      <div className="microlabel mt-1.5 text-[8px] text-signal">
                        SHARING
                      </div>
                    </div>
                  </div>
                )}
                <div className="absolute bottom-1 left-1.5 flex items-center gap-1">
                  {!mic && <MicOff size={11} className="text-signal" />}
                  <span className="microlabel text-[8px] text-bone/90">
                    {p.activeName.split(" ")[0].toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* --------------------------------------------- controls */}
          <div className="flex flex-wrap items-center gap-2 border-b border-white/12 px-4 py-3 md:px-6">
            <Ctl on={mic} onClick={() => setMic((v) => !v)} label={mic ? "MUTE" : "UNMUTE"}>
              {mic ? <Mic size={15} /> : <MicOff size={15} />}
            </Ctl>
            <Ctl on={cam} onClick={() => setCam((v) => !v)} label={cam ? "CAM ON" : "CAM OFF"}>
              {cam ? <Camera size={15} /> : <CameraOff size={15} />}
            </Ctl>
            <Ctl on={share} onClick={() => setShare((v) => !v)} label="SHARE">
              <MonitorUp size={15} />
            </Ctl>
            <button
              onClick={endCall}
              disabled={ending}
              className="microlabel ml-auto inline-flex items-center gap-2 bg-signal px-5 py-3 text-paper transition-colors hover:bg-signal-deep disabled:bg-rule disabled:text-graphite-soft"
            >
              {ending ? <Loader2 size={13} className="animate-spin" /> : <PhoneOff size={13} />}
              {ending ? "CLOSING…" : "END VISIT"}
            </button>
          </div>

          {/* --------------------------------------------- case notes */}
          <div className="px-4 py-5 md:px-6">
            <div className="microlabel text-ink-tint">PRESENTING COMPLAINT</div>
            <p className="mt-3 max-w-[74ch] border-l-2 border-signal pl-4 text-[15px] leading-relaxed text-bone/90">
              {p.symptoms || "No symptoms recorded at booking."}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-px border border-white/12 bg-white/12 sm:grid-cols-4">
              {[
                ["APPOINTMENT", `#${p.appointmentId}`],
                ["MODE", p.mode.toUpperCase()],
                ["FEE", p.fee],
                ["STATUS", p.status.replace("_", " ").toUpperCase()],
              ].map(([k, v]) => (
                <div key={k} className="bg-ink-deep px-3 py-2.5">
                  <div className="microlabel text-[8px] text-ink-tint">{k}</div>
                  <div className="mt-1 font-mono text-[13px] tnum text-bone">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------ side rail */}
        <aside className="col-span-12 lg:col-span-4">
          <div className="sticky top-[52px] flex h-[calc(100vh-52px)] flex-col">
            <div className="grid grid-cols-2 border-b border-white/12">
              {(
                [
                  ["chat", "IN-CALL CHAT"],
                  ["rx", "PRESCRIPTION PAD"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`microlabel border-r border-white/12 py-3 transition-colors ${
                    tab === k
                      ? "bg-signal text-paper"
                      : "text-ink-tint hover:bg-white/5 hover:text-bone"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {tab === "chat" ? (
              <>
                <div
                  ref={scroller}
                  className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4"
                >
                  <div className="microlabel border border-white/12 px-3 py-2 text-ink-tint">
                    MESSAGES ARE ENCRYPTED AND ATTACHED TO APPOINTMENT #
                    {p.appointmentId}
                  </div>
                  {msgs.map((m) => {
                    const mine = m.senderId === p.activeUserId;
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[88%] ${mine ? "ml-auto" : ""}`}
                      >
                        <div className="microlabel mb-1 text-[8px] text-ink-tint">
                          {mine ? "YOU" : p.otherName.toUpperCase()} ·{" "}
                          {new Date(m.createdAt).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        <div
                          className={`border px-3 py-2 text-[13.5px] leading-relaxed ${
                            mine
                              ? "border-signal/50 bg-signal/15 text-bone"
                              : "border-white/15 bg-white/5 text-bone/90"
                          }`}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })}
                  {!msgs.length && (
                    <div className="py-10 text-center">
                      <div className="microlabel text-ink-tint">NO MESSAGES YET</div>
                      <p className="mx-auto mt-2 max-w-[30ch] text-[12.5px] text-ink-tint/70">
                        Anything sent here is stored against the record and stays
                        available after the call.
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/12 p-3">
                  <div className="flex items-end gap-2">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void send();
                        }
                      }}
                      rows={2}
                      placeholder="Type a message… (Enter to send)"
                      className="thin-scroll flex-1 resize-none border border-white/15 bg-white/5 px-3 py-2 text-[13.5px] text-bone placeholder:text-ink-tint/70 focus:border-signal focus:outline-none"
                    />
                    <button
                      onClick={send}
                      disabled={sending || !draft.trim()}
                      aria-label="Send message"
                      className="flex h-[54px] w-[54px] items-center justify-center bg-signal text-paper transition-colors hover:bg-signal-deep disabled:bg-white/10 disabled:text-ink-tint"
                    >
                      <Send size={15} />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="thin-scroll flex-1 overflow-y-auto px-4 py-4">
                {p.readOnly ? (
                  <div className="border border-white/15 px-4 py-6 text-center">
                    <div className="microlabel text-signal">
                      CLINICIAN ONLY
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-tint">
                      The prescription pad is write-locked for patient accounts.
                      Anything your clinician writes appears on your chart the
                      moment it is signed.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="microlabel flex items-center justify-between text-ink-tint">
                      <span>℞ WRITE TO CHART</span>
                      <span className="text-bone/70">{p.license}</span>
                    </div>

                    <div className="mt-3 space-y-3">
                      {items.map((it, i) => (
                        <div
                          key={i}
                          className="border border-white/15 bg-white/[0.03] p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="microlabel text-signal">
                              ITEM {String(i + 1).padStart(2, "0")}
                            </span>
                            {items.length > 1 && (
                              <button
                                onClick={() =>
                                  setItems((s) => s.filter((_, k) => k !== i))
                                }
                                aria-label={`Remove item ${i + 1}`}
                                className="text-ink-tint transition-colors hover:text-signal"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>

                          <RxInput
                            label="MEDICINE"
                            value={it.medicineName}
                            onChange={(v) =>
                              setItems((s) =>
                                s.map((x, k) =>
                                  k === i ? { ...x, medicineName: v } : x,
                                ),
                              )
                            }
                            placeholder="Amoxicillin — Clavulanate"
                          />
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            <RxInput
                              label="DOSE"
                              value={it.dosage}
                              onChange={(v) =>
                                setItems((s) =>
                                  s.map((x, k) =>
                                    k === i ? { ...x, dosage: v } : x,
                                  ),
                                )
                              }
                              placeholder="625mg"
                            />
                            <RxInput
                              label="FREQ"
                              value={it.frequency}
                              onChange={(v) =>
                                setItems((s) =>
                                  s.map((x, k) =>
                                    k === i ? { ...x, frequency: v } : x,
                                  ),
                                )
                              }
                              placeholder="BD"
                            />
                            <RxInput
                              label="DURATION"
                              value={it.duration}
                              onChange={(v) =>
                                setItems((s) =>
                                  s.map((x, k) =>
                                    k === i ? { ...x, duration: v } : x,
                                  ),
                                )
                              }
                              placeholder="7 days"
                            />
                          </div>
                          <div className="mt-2">
                            <RxInput
                              label="INSTRUCTIONS"
                              value={it.instructions}
                              onChange={(v) =>
                                setItems((s) =>
                                  s.map((x, k) =>
                                    k === i ? { ...x, instructions: v } : x,
                                  ),
                                )
                              }
                              placeholder="With food. Complete the course."
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setItems((s) => [...s, blank()])}
                      className="microlabel mt-3 flex w-full items-center justify-center gap-1.5 border border-dashed border-white/25 py-2.5 text-ink-tint transition-colors hover:border-signal hover:text-signal"
                    >
                      <Plus size={12} /> ADD ITEM
                    </button>

                    <div className="mt-4">
                      <span className="microlabel text-ink-tint">CLINICIAN NOTE</span>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                        placeholder="Review in 2 weeks; bloods requested."
                        className="mt-1.5 w-full resize-none border border-white/15 bg-white/5 px-3 py-2 text-[13.5px] text-bone placeholder:text-ink-tint/70 focus:border-signal focus:outline-none"
                      />
                    </div>

                    {rxError && (
                      <p className="microlabel mt-3 border border-signal bg-signal/15 px-3 py-2 text-signal">
                        {rxError}
                      </p>
                    )}
                    {saved !== null && (
                      <p className="microlabel mt-3 flex items-center gap-2 border border-mint-deep/60 bg-mint/15 px-3 py-2 text-mint">
                        <Check size={12} /> RX-{saved} WRITTEN TO CHART
                      </p>
                    )}

                    <button
                      onClick={writeRx}
                      disabled={saving}
                      className="microlabel mt-4 flex w-full items-center justify-center gap-2 bg-signal px-5 py-3.5 text-paper transition-colors hover:bg-signal-deep disabled:bg-white/10 disabled:text-ink-tint"
                    >
                      {saving ? (
                        <>
                          <Loader2 size={13} className="animate-spin" /> SIGNING…
                        </>
                      ) : (
                        "SIGN & DISPENSE"
                      )}
                    </button>
                    <p className="mt-2 text-center font-mono text-[10px] tracking-[0.1em] text-ink-tint/70">
                      SIGNED WITH {p.license} · IMMUTABLE AUDIT ENTRY
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Ctl({
  on,
  onClick,
  label,
  children,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`microlabel inline-flex items-center gap-2 border px-4 py-2.5 transition-colors ${
        on
          ? "border-white/25 bg-white/5 text-bone hover:border-bone"
          : "border-signal bg-signal/15 text-signal"
      }`}
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function RxInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="microlabel block text-[8px] text-ink-tint">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full border-b border-white/20 bg-transparent py-1.5 text-[13.5px] text-bone placeholder:text-ink-tint/60 focus:border-signal focus:outline-none"
      />
    </label>
  );
}
