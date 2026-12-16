"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { STATUS_META } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Layout: label lives in the narrow left gutter, content in the field */
/* ------------------------------------------------------------------ */

export function Section({
  index,
  label,
  children,
  tone = "paper",
  className = "",
  id,
}: {
  index?: string;
  label: string;
  children: ReactNode;
  tone?: "paper" | "bone" | "console";
  className?: string;
  id?: string;
}) {
  const bg =
    tone === "console"
      ? "console"
      : tone === "bone"
        ? "bg-bone"
        : "bg-paper";
  const border = tone === "console" ? "border-white/12" : "border-rule";
  const labelColor =
    tone === "console" ? "text-ink-tint" : "text-graphite";

  return (
    <section
      id={id}
      className={`border-t ${border} ${bg} ${className}`}
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-6 px-5 py-14 md:px-10 md:py-20">
        <div className="col-span-12 lg:col-span-2">
          <div className="flex items-baseline gap-2 lg:block">
            <span
              className={`microlabel ${labelColor} block`}
            >
              {index ? <span className="text-signal">{index} </span> : null}
              {label}
            </span>
            <span
              className={`mt-3 hidden h-px w-full origin-left lg:block ${
                tone === "console" ? "bg-white/25" : "bg-rule"
              } draw-rule`}
            />
          </div>
        </div>
        <div className="col-span-12 lg:col-span-10">{children}</div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function Chip({ status }: { status: string }) {
  const m = STATUS_META[status] ?? STATUS_META.scheduled;
  return (
    <span
      className={`microlabel inline-flex items-center gap-1.5 border px-2 py-[3px] ${m.chip}`}
    >
      <span className={`h-1.5 w-1.5 ${m.dot}`} />
      {m.label}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] tnum text-ink">
      <svg width="66" height="12" viewBox="0 0 66 12" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, value - i));
          return (
            <g key={i} transform={`translate(${i * 14} 0)`}>
              <path
                d="M6 0.6l1.7 3.5 3.8.5-2.8 2.7.7 3.8L6 9.3 2.6 11.1l.7-3.8L.5 4.6l3.8-.5z"
                fill="#DDD8CC"
              />
              <path
                d="M6 0.6l1.7 3.5 3.8.5-2.8 2.7.7 3.8L6 9.3 2.6 11.1l.7-3.8L.5 4.6l3.8-.5z"
                fill="#1B2A5B"
                clipPath={`inset(0 ${(1 - fill) * 100}% 0 0)`}
                style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
              />
            </g>
          );
        })}
      </svg>
      <span>{value.toFixed(1)}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Counter: 400ms ease-out, machined                                    */
/* ------------------------------------------------------------------ */

export function Counter({
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 900,
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setV(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(to * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration, reduce]);

  return (
    <span ref={ref} className="tnum">
      {prefix}
      {v.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* ECG trace — the live signal on the console                          */
/* ------------------------------------------------------------------ */

export function Ecg({
  height = 92,
  color = "#E4572E",
  speed = 62,
  amplitude = 1,
}: {
  height?: number;
  color?: string;
  speed?: number;
  amplitude?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let offset = 0;
    let w = 0;
    let h = height;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cvs.clientWidth || 600;
      h = height;
      cvs.width = w * dpr;
      cvs.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    /* one PQRST cycle, x in 0..1, y in -1..1 (1 = up) */
    const wave = (x: number): number => {
      const p = (x % 1 + 1) % 1;
      const g = (c: number, w2: number, a: number) =>
        a * Math.exp(-Math.pow((p - c) / w2, 2));
      return (
        g(0.16, 0.028, 0.14) + // P
        g(0.34, 0.012, -0.16) + // Q
        g(0.37, 0.014, 1) + // R
        g(0.4, 0.014, -0.3) + // S
        g(0.62, 0.05, 0.26) // T
      );
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const mid = h * 0.56;
      const period = 132;
      const amp = (h * 0.36) * amplitude;

      /* faint grid behind the trace */
      ctx.strokeStyle = "rgba(135,146,196,0.16)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
        ctx.stroke();
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.75;
      ctx.lineJoin = "round";
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let x = 0; x <= w; x++) {
        const cyc = (x + offset) / period;
        const y = mid - wave(cyc) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      /* sweeping head */
      const hx = w - 1;
      const hy = mid - wave((hx + offset) / period) * amp;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
      ctx.fill();

      if (!reduce) {
        offset += speed / 60;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [color, speed, height, amplitude, reduce]);

  return (
    <canvas
      ref={ref}
      style={{ width: "100%", height: `${height}px`, display: "block" }}
      aria-hidden
    />
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline for health metrics                                         */
/* ------------------------------------------------------------------ */

export function Sparkline({
  data,
  stroke = "#1B2A5B",
  band,
  height = 44,
}: {
  data: number[];
  stroke?: string;
  band?: [number, number];
  height?: number;
}) {
  if (data.length < 2) {
    return (
      <div
        className="flex items-center px-2 font-mono text-[10px] tracking-[0.14em] text-graphite-soft"
        style={{ height }}
      >
        NO DATA
      </div>
    );
  }
  const w = 240;
  const min = Math.min(...data, band ? band[0] : Infinity);
  const max = Math.max(...data, band ? band[1] : -Infinity);
  const span = max - min || 1;
  const x = (i: number) => (i / (data.length - 1)) * w;
  const y = (v: number) => height - 4 - ((v - min) / span) * (height - 8);
  const d = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${d} L${w} ${height} L0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${height}`}
      preserveAspectRatio="none"
      style={{ width: "100%", height }}
      aria-hidden
    >
      {band && (
        <rect
          x="0"
          y={y(band[1])}
          width={w}
          height={Math.max(2, y(band[0]) - y(band[1]))}
          fill="#DCE6DF"
          opacity="0.7"
        />
      )}
      <path d={area} fill={stroke} opacity="0.07" />
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="2.5" fill="#E4572E" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export function Monogram({
  name,
  size = 40,
  tone = "ink",
}: {
  name: string;
  size?: number;
  tone?: "ink" | "bone";
}) {
  const parts = name.replace(/^Dr\.?\s*/, "").split(" ");
  const ini = `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-mono font-medium ${
        tone === "ink" ? "bg-ink text-bone" : "bg-bone text-ink"
      }`}
      style={{ width: size, height: size, fontSize: size * 0.34, letterSpacing: "0.04em" }}
      aria-hidden
    >
      {ini}
    </span>
  );
}

export function Reveal({
  children,
  delay = 0,
  y = 14,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
