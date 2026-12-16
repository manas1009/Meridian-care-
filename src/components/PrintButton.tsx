"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="microlabel inline-flex w-fit items-center gap-2 border border-ink px-4 py-2.5 text-ink transition-colors hover:bg-ink hover:text-bone"
    >
      <Printer size={12} /> PRINT / SAVE AS PDF
    </button>
  );
}
