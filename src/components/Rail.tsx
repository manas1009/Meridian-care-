"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarPlus,
  LogOut,
  MessageSquare,
  MonitorPlay,
  Pill,
  Stethoscope,
  Video,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Triage", icon: Activity },
  { href: "/doctors", label: "Clinicians", icon: Stethoscope },
  { href: "/book", label: "Book", icon: CalendarPlus },
  { href: "/dashboard", label: "Chart", icon: Activity, alt: true },
  { href: "/console", label: "Console", icon: MonitorPlay },
  { href: "/messages", label: "Secure", icon: MessageSquare },
  { href: "/prescriptions", label: "Rx", icon: Pill },
  { href: "/analytics", label: "Audit", icon: BarChart3 },
];

export function Rail({
  role,
  name,
  unread,
}: {
  role: string;
  name: string;
  unread: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [clock, setClock] = useState("--:--:--");

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-GB", { hour12: false }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const switchUser = async (v: string) => {
    await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId: Number(v) }),
    });
    router.refresh();
  };

  return (
    <>
      {/* ---------- instrument rail (lg+) ---------- */}
      <aside className="fixed top-0 left-0 z-40 hidden h-screen w-[88px] flex-col justify-between border-r border-rule bg-paper lg:flex">
        <div className="flex flex-col items-center">
          <Link
            href="/"
            className="flex h-[88px] w-full items-center justify-center border-b border-rule"
            aria-label="Meridian Care home"
          >
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
              <rect x="1" y="1" width="32" height="32" fill="#1B2A5B" />
              <path
                d="M5 18h5.2l2.4-7.4 3.6 14.6L19.4 18H29"
                stroke="#E4572E"
                strokeWidth="2"
                fill="none"
              />
              <path d="M5 26h24" stroke="#8792C4" strokeWidth="1" />
            </svg>
          </Link>

          <nav className="flex w-full flex-col">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href + label}
                  href={href}
                  className={`group relative flex h-[62px] w-full flex-col items-center justify-center gap-1 border-b border-rule-soft transition-colors ${
                    active
                      ? "bg-ink text-bone"
                      : "text-graphite hover:bg-ink-wash hover:text-ink"
                  }`}
                >
                  <Icon size={16} strokeWidth={1.75} />
                  <span className="microlabel text-[8px] tracking-[0.1em]">
                    {label}
                  </span>
                  {href === "/messages" && unread > 0 && (
                    <span className="absolute top-2.5 right-3 h-1.5 w-1.5 bg-signal blip" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-rule py-4">
          <div
            className="microlabel text-[9px] text-graphite"
            style={{ writingMode: "vertical-rl" }}
          >
            MERIDIAN&nbsp;CARE
          </div>
          <div className="microlabel tnum text-[9px] text-ink">{clock}</div>
          <LogOut size={13} className="text-graphite-soft" />
        </div>
      </aside>

      {/* ---------- compact bar (mobile / tablet) ---------- */}
      <div className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3 px-4 py-2.5">
          <svg width="22" height="22" viewBox="0 0 34 34" fill="none">
            <rect x="1" y="1" width="32" height="32" fill="#1B2A5B" />
            <path
              d="M5 18h5.2l2.4-7.4 3.6 14.6L19.4 18H29"
              stroke="#E4572E"
              strokeWidth="2.5"
              fill="none"
            />
          </svg>
          <span className="microlabel text-ink">MERIDIAN CARE</span>
          <span className="microlabel tnum ml-auto text-graphite">{clock}</span>
        </div>
        <div className="thin-scroll flex overflow-x-auto border-t border-rule-soft">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href + label}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 border-r border-rule-soft px-3 py-2.5 ${
                  active ? "bg-ink text-bone" : "text-graphite"
                }`}
              >
                <Icon size={13} strokeWidth={1.75} />
                <span className="microlabel text-[9px]">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ---------- identity strip ---------- */}
      <div className="fixed right-0 bottom-0 z-40 hidden items-center gap-3 border-t border-rule bg-paper px-4 py-2 lg:flex">
        <span className="microlabel text-graphite">
          {role === "doctor" ? "CLINICIAN" : "PATIENT"} · {name}
        </span>
        <select
          onChange={(e) => switchUser(e.target.value)}
          defaultValue=""
          aria-label="Switch demo account"
          className="microlabel cursor-pointer border border-rule bg-bone px-2 py-1 text-ink"
        >
          <option value="" disabled>
            SWITCH ACCOUNT
          </option>
          <option value="7">Nadia Serrano · patient</option>
          <option value="10">Kofi Mensah · patient</option>
          <option value="1">Dr. Amara Okafor · cardiology</option>
          <option value="3">Dr. Lena Hoffmann · dermatology</option>
        </select>
      </div>
    </>
  );
}
