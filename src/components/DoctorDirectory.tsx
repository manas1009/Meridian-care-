"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Monogram, Stars } from "./bits";
import { SPECIALIZATIONS, fmt12, fmtDate, money, relDay } from "@/lib/format";
import type { DoctorRow } from "@/lib/data";

type Sort = "rating" | "fee" | "next" | "exp";

export function DoctorDirectory({ doctors }: { doctors: DoctorRow[] }) {
  const [spec, setSpec] = useState<string>("All");
  const [sort, setSort] = useState<Sort>("rating");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = doctors.filter(
      (d) =>
        (spec === "All" || d.specialization === spec) &&
        (!needle ||
          d.name.toLowerCase().includes(needle) ||
          d.specialization.toLowerCase().includes(needle) ||
          d.qualification.toLowerCase().includes(needle)),
    );
    out.sort((a, b) => {
      if (sort === "fee") return a.fee - b.fee;
      if (sort === "exp") return b.experience - a.experience;
      if (sort === "next")
        return (a.nextDate ?? "9999").localeCompare(b.nextDate ?? "9999") ||
          (a.nextSlot ?? "99").localeCompare(b.nextSlot ?? "99");
      return b.rating - a.rating || b.reviewCount - a.reviewCount;
    });
    return out;
  }, [doctors, spec, sort, q]);

  return (
    <div>
      {/* control bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-y border-ink py-3">
        <div className="flex items-center gap-2">
          <Search size={13} className="text-graphite-soft" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, specialism…"
            aria-label="Search clinicians"
            className="w-[190px] border-b border-rule bg-transparent py-1 font-mono text-[12px] text-ink placeholder:text-graphite-soft focus:border-signal focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["All", ...SPECIALIZATIONS].map((s) => (
            <button
              key={s}
              onClick={() => setSpec(s)}
              className={`microlabel border px-2.5 py-1.5 transition-colors ${
                spec === s
                  ? "border-ink bg-ink text-bone"
                  : "border-rule text-graphite hover:border-ink hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="microlabel text-graphite-soft">SORT</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label="Sort clinicians"
            className="microlabel cursor-pointer border border-rule bg-bone px-2 py-1.5 text-ink"
          >
            <option value="rating">RATING</option>
            <option value="next">NEXT SLOT</option>
            <option value="fee">FEE ↑</option>
            <option value="exp">EXPERIENCE</option>
          </select>
        </div>
      </div>

      {/* dense table — the directory is data, not cards */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              {[
                ["CLINICIAN", "left"],
                ["SPECIALISM", "left"],
                ["QUALIFICATION", "left"],
                ["EXP.", "right"],
                ["RATING", "right"],
                ["NEXT AVAILABLE", "right"],
                ["FEE", "right"],
                ["", "right"],
              ].map(([h, al]) => (
                <th
                  key={h}
                  className={`microlabel py-2.5 text-graphite-soft ${al === "right" ? "text-right" : "text-left"} px-3 first:pl-0`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((d, i) => (
              <tr
                key={d.id}
                className="group border-b border-rule align-middle transition-colors hover:bg-ink-wash/50"
              >
                <td className="py-4 pr-3">
                  <Link href={`/doctors/${d.id}`} className="flex items-center gap-3">
                    {d.photo ? (
                      <img
                        src={d.photo}
                        alt=""
                        className="h-11 w-11 shrink-0 object-cover object-top"
                        style={{ filter: "saturate(0.8)" }}
                      />
                    ) : (
                      <Monogram name={d.name} size={44} />
                    )}
                    <span>
                      <span className="flex items-center gap-1.5 text-[15px] font-medium text-ink-deep group-hover:text-ink-mid">
                        {d.name}
                        <ArrowUpRight
                          size={13}
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                        />
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] tracking-[0.1em] text-graphite-soft">
                        {d.licenseNo} · {d.isAvailable ? "ACCEPTING" : "CLOSED"}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-4 text-[13px] text-ink">
                  {d.specialization}
                </td>
                <td className="px-3 py-4 font-mono text-[11px] text-graphite">
                  {d.qualification}
                </td>
                <td className="px-3 py-4 text-right font-mono text-[12px] tnum text-graphite">
                  {d.experience}y
                </td>
                <td className="px-3 py-4 text-right">
                  <Stars value={d.rating} />
                  <span className="mt-0.5 block font-mono text-[10px] text-graphite-soft tnum">
                    {d.reviewCount} reviews
                  </span>
                </td>
                <td className="px-3 py-4 text-right font-mono text-[12px] tnum text-ink">
                  {d.nextSlot ? (
                    <>
                      <span className="block">{fmt12(d.nextSlot)}</span>
                      <span className="block text-[10px] text-graphite-soft">
                        {fmtDate(d.nextDate!)} · {relDay(d.nextDate!)}
                      </span>
                    </>
                  ) : (
                    <span className="text-graphite-soft">NO SLOTS</span>
                  )}
                </td>
                <td className="px-3 py-4 text-right font-mono text-[14px] tnum text-ink">
                  {money(d.fee)}
                </td>
                <td className="py-4 pl-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/book?doctor=${d.id}`}
                      className="microlabel border border-ink px-3 py-1.5 text-ink transition-colors hover:bg-ink hover:text-bone"
                    >
                      BOOK
                    </Link>
                    <Link
                      href={`/doctors/${d.id}`}
                      className="microlabel border border-rule px-3 py-1.5 text-graphite transition-colors hover:border-ink hover:text-ink"
                    >
                      PROFILE
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <div className="border-b border-rule py-16 text-center">
          <div className="microlabel text-signal">NO MATCHING CLINICIANS</div>
          <p className="mx-auto mt-3 max-w-[40ch] text-[14px] text-graphite">
            Nothing on the rota matches that filter. Clear the search or widen
            the specialism to see all six.
          </p>
          <button
            onClick={() => {
              setQ("");
              setSpec("All");
            }}
            className="microlabel mt-5 border border-ink px-4 py-2 text-ink hover:bg-ink hover:text-bone"
          >
            RESET FILTERS
          </button>
        </div>
      )}

      <div className="flex items-center justify-between pt-3">
        <span className="microlabel text-graphite-soft tnum">
          SHOWING {rows.length} / {doctors.length} CLINICIANS
        </span>
        <span className="microlabel text-graphite-soft">
          UPDATED LIVE FROM AVAILABILITY TABLE
        </span>
      </div>
    </div>
  );
}
