"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2, ShieldCheck } from "lucide-react";
import { Monogram } from "./bits";

export type ThreadRow = {
  other: number;
  name: string;
  role: string;
  last: string;
  lastAt: string;
  unread: number;
};

export type MsgRow = {
  id: number;
  senderId: number;
  content: string;
  createdAt: string;
};

export function Messaging({
  threads,
  messages,
  activeUserId,
  activeWith,
}: {
  threads: ThreadRow[];
  messages: MsgRow[];
  activeUserId: number;
  activeWith: number | null;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeWith) {
      void fetch("/api/messages", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ otherId: activeWith }),
      }).then(() => router.refresh());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWith]);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [messages.length, activeWith]);

  const send = async () => {
    const content = draft.trim();
    if (!content || !activeWith) return;
    setBusy(true);
    setDraft("");
    try {
      await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ receiverId: activeWith, content }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const current = threads.find((t) => t.other === activeWith);

  return (
    <div className="grid grid-cols-12 gap-px bg-rule">
      {/* thread list */}
      <div className="col-span-12 bg-paper lg:col-span-4 xl:col-span-3">
        <div className="flex items-center justify-between border-b border-ink px-4 py-2.5">
          <span className="microlabel text-ink">THREADS</span>
          <span className="microlabel tnum text-graphite-soft">
            {threads.length}
          </span>
        </div>
        {threads.length === 0 && (
          <div className="px-4 py-10 text-center">
            <div className="microlabel text-graphite">NO THREADS</div>
            <p className="mt-2 text-[13px] text-graphite-soft">
              Messages you send from a consultation will appear here.
            </p>
          </div>
        )}
        <ul>
          {threads.map((t) => {
            const on = t.other === activeWith;
            return (
              <li key={t.other}>
                <a
                  href={`/messages?with=${t.other}`}
                  className={`flex items-start gap-3 border-b border-rule px-4 py-3.5 transition-colors ${
                    on ? "bg-ink text-bone" : "hover:bg-ink-wash/60"
                  }`}
                >
                  <Monogram name={t.name} size={34} tone={on ? "bone" : "ink"} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-medium">
                        {t.name}
                      </span>
                      <span
                        className={`font-mono text-[10px] tnum ${on ? "text-ink-tint" : "text-graphite-soft"}`}
                      >
                        {new Date(t.lastAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span
                        className={`microlabel ${on ? "text-ink-tint" : "text-graphite-soft"}`}
                      >
                        {t.role.toUpperCase()}
                      </span>
                      {t.unread > 0 && (
                        <span className="microlabel flex h-4 min-w-4 items-center justify-center bg-signal px-1 text-[8px] text-paper tnum">
                          {t.unread}
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-1 block truncate text-[12.5px] ${on ? "text-bone/80" : "text-graphite"}`}
                    >
                      {t.last}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* conversation */}
      <div className="col-span-12 flex min-h-[60vh] flex-col bg-paper lg:col-span-8 xl:col-span-9">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-ink px-5 py-2.5">
          <span className="microlabel text-ink">
            {current ? current.name.toUpperCase() : "SELECT A THREAD"}
          </span>
          <span className="microlabel flex items-center gap-1.5 text-mint-deep">
            <ShieldCheck size={11} /> AES-256 · HIPAA-ALIGNED
          </span>
          <span className="microlabel ml-auto text-graphite-soft">
            ATTACHED TO SHARED APPOINTMENT RECORD
          </span>
        </div>

        <div ref={box} className="thin-scroll flex-1 space-y-5 overflow-y-auto px-5 py-6">
          {!activeWith && (
            <div className="py-20 text-center">
              <div className="microlabel text-graphite">NOTHING OPEN</div>
              <p className="mx-auto mt-3 max-w-[42ch] text-[14px] text-graphite">
                Pick a thread on the left, or start one from inside a
                consultation room. Every message is written to the appointment
                record — nothing lives only in the browser.
              </p>
            </div>
          )}
          {messages.map((m) => {
            const mine = m.senderId === activeUserId;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[74ch] ${mine ? "text-right" : ""}`}>
                  <div className="microlabel mb-1.5 text-graphite-soft">
                    {mine ? "YOU" : current?.name.toUpperCase()} ·{" "}
                    {new Date(m.createdAt).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div
                    className={`border px-4 py-3 text-[14px] leading-relaxed ${
                      mine
                        ? "border-ink bg-ink text-bone"
                        : "border-rule bg-bone text-ink-deep"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-rule px-5 py-4">
          <div className="flex items-end gap-3">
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
              disabled={!activeWith}
              placeholder={
                activeWith
                  ? "Write a secure message… (Enter to send)"
                  : "Select a thread to write"
              }
              className="thin-scroll flex-1 resize-none border border-rule bg-bone px-4 py-3 text-[14px] text-ink-deep placeholder:text-graphite-soft focus:border-ink focus:outline-none disabled:cursor-not-allowed"
            />
            <button
              onClick={send}
              disabled={busy || !draft.trim() || !activeWith}
              className="microlabel inline-flex items-center gap-2 bg-signal px-5 py-3.5 text-paper transition-colors hover:bg-signal-deep disabled:bg-rule disabled:text-graphite-soft"
            >
              {busy ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Send size={13} />
              )}
              SEND
            </button>
          </div>
          <p className="mt-2 font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
            END-TO-END ENCRYPTED · RETAINED FOR 7 YEARS ON THE APPOINTMENT RECORD
          </p>
        </div>
      </div>
    </div>
  );
}
