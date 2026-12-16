"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

const ACTIONS: Record<string, { next: string; label: string; tone: string }> = {
  scheduled: {
    next: "confirmed",
    label: "CONFIRM",
    tone: "border-ink text-ink hover:bg-ink hover:text-bone",
  },
  confirmed: {
    next: "cancelled",
    label: "CANCEL",
    tone: "border-rule text-graphite hover:border-signal hover:text-signal",
  },
  in_progress: {
    next: "completed",
    label: "END VISIT",
    tone: "border-ink bg-ink text-bone hover:bg-ink-mid",
  },
};

export function StatusControl({
  id,
  status,
  canEnd = false,
}: {
  id: number;
  status: string;
  canEnd?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (next: string) => {
    setBusy(true);
    try {
      await fetch(`/api/appointments/${id}/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const a = ACTIONS[status];
  if (!a) return null;
  if (status === "confirmed" && !canEnd) {
    return (
      <button
        onClick={() => act("cancelled")}
        disabled={busy}
        className="microlabel border border-rule px-3 py-1.5 text-graphite transition-colors hover:border-signal hover:text-signal"
      >
        {busy ? "…" : "CANCEL"}
      </button>
    );
  }

  return (
    <button
      onClick={() => act(a.next)}
      disabled={busy}
      className={`microlabel inline-flex items-center gap-1.5 border px-3 py-1.5 transition-colors ${a.tone}`}
    >
      {busy && <Loader2 size={11} className="animate-spin" />}
      {a.label}
    </button>
  );
}
