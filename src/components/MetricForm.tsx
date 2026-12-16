"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";

const FIELDS = [
  { key: "systolic", label: "SYS", unit: "mmHg", ph: "118", step: "1" },
  { key: "diastolic", label: "DIA", unit: "mmHg", ph: "76", step: "1" },
  { key: "heartRate", label: "PULSE", unit: "bpm", ph: "72", step: "1" },
  { key: "oxygen", label: "SpO₂", unit: "%", ph: "98", step: "1" },
  { key: "temperature", label: "TEMP", unit: "°C", ph: "36.7", step: "0.1" },
  { key: "weight", label: "WEIGHT", unit: "kg", ph: "61.2", step: "0.1" },
  { key: "bloodSugar", label: "GLUCOSE", unit: "mmol/L", ph: "5.4", step: "0.1" },
];

export function MetricForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");

  const set = (k: string, v: string) =>
    setValues((prev) => ({ ...prev, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save reading.");
      setValues({});
      setNotes("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save reading.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6">
      <button
        onClick={() => setOpen((o) => !o)}
        className="microlabel inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-ink transition-colors hover:bg-ink hover:text-bone"
      >
        <Plus size={12} /> {open ? "CLOSE PAD" : "LOG A READING"}
      </button>

      {open && (
        <form
          onSubmit={submit}
          className="mt-4 border border-ink bg-bone p-4"
          aria-label="Log a health reading"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {FIELDS.map((f) => (
              <label key={f.key} className="block">
                <span className="microlabel text-graphite">
                  {f.label} <span className="text-graphite-soft">{f.unit}</span>
                </span>
                <input
                  inputMode="decimal"
                  step={f.step}
                  value={values[f.key] ?? ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={f.ph}
                  className="mt-1.5 w-full border border-rule bg-paper px-2 py-2 font-mono text-[15px] tnum text-ink placeholder:text-graphite-soft focus:border-ink focus:outline-none"
                />
              </label>
            ))}
          </div>

          <label className="mt-4 block">
            <span className="microlabel text-graphite">NOTE (OPTIONAL)</span>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Felt light-headed on standing this morning"
              className="mt-1.5 w-full border border-rule bg-paper px-3 py-2 text-[14px] text-ink placeholder:text-graphite-soft focus:border-ink focus:outline-none"
            />
          </label>

          {error && (
            <p className="microlabel mt-3 border border-signal bg-signal/10 px-3 py-2 text-signal-deep">
              {error}
            </p>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="microlabel inline-flex items-center gap-2 bg-signal px-5 py-3 text-paper transition-colors hover:bg-signal-deep disabled:bg-rule disabled:text-graphite-soft"
            >
              {busy ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> WRITING…
                </>
              ) : (
                "SAVE TO CHART"
              )}
            </button>
            <span className="font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
              WRITES TO health_metrics · VISIBLE TO YOUR CLINICIAN
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
