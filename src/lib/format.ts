/* Shared formatters, status vocabulary and design metadata. */

export const STATUS_META: Record<
  string,
  { label: string; chip: string; dot: string }
> = {
  scheduled: {
    label: "Scheduled",
    chip: "bg-ink-wash text-ink border-ink-tint/50",
    dot: "bg-ink-tint",
  },
  confirmed: {
    label: "Confirmed",
    chip: "bg-mint text-mint-deep border-mint-deep/30",
    dot: "bg-mint-deep",
  },
  in_progress: {
    label: "In progress",
    chip: "bg-signal text-paper border-signal-deep/40",
    dot: "bg-signal",
  },
  completed: {
    label: "Completed",
    chip: "bg-ink text-paper border-ink",
    dot: "bg-ink",
  },
  cancelled: {
    label: "Cancelled",
    chip: "bg-rule-soft text-graphite border-rule",
    dot: "bg-graphite-soft",
  },
  no_show: {
    label: "No show",
    chip: "bg-signal/12 text-signal-deep border-signal/40",
    dot: "bg-signal-deep",
  },
};

export const MODE_META: Record<string, string> = {
  video: "Video call",
  chat: "Chat only",
  phone: "Phone call",
};

export const PAY_META: Record<string, string> = {
  pending: "Pending",
  completed: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_LONG = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const toISO = (d: Date) => {
  const c = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return c.toISOString().slice(0, 10);
};

export function parseISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** "Tue 17 Feb" */
export function fmtDate(iso: string) {
  const d = parseISO(iso);
  return `${DAYS_SHORT[d.getDay()]} ${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]}`;
}

/** "17 February 2026" */
export function fmtLong(iso: string) {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export const dayName = (iso: string) => DAYS_LONG[parseISO(iso).getDay()];

/** "10:30:00" -> "10:30" */
export function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${String(h).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`;
}

/** "10:30:00" -> "10:30 AM" */
export function fmt12(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

export const money = (n: number | string) =>
  `$${Number(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function relDay(iso: string) {
  const a = parseISO(iso);
  const b = new Date();
  b.setHours(0, 0, 0, 0);
  const diff = Math.round((a.getTime() - b.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${Math.abs(diff)}d ago`;
  return `In ${diff}d`;
}

export function age(dob: string) {
  const d = parseISO(dob);
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  const m = n.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && n.getDate() < d.getDate())) a--;
  return a;
}

export function initials(first: string, last: string) {
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

export function stamp(d: Date | string) {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}:${String(
    x.getSeconds(),
  ).padStart(2, "0")}`;
}

export function dateStamp(d: Date | string) {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${String(x.getDate()).padStart(2, "0")}.${String(x.getMonth() + 1).padStart(2, "0")}.${x.getFullYear()}`;
}

export const SPECIALIZATIONS = [
  "Cardiology",
  "Internal Medicine",
  "Dermatology",
  "Pediatrics",
  "Psychiatry",
  "Orthopedics",
];
