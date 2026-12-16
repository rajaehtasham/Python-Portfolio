import React from "react";

const TONE_CLASSES = {
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  blue: "bg-brand-50 text-brand-700 border-brand-100",
  navy: "bg-navy-50 text-navy-800 border-navy-100",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
};

export default function Badge({ children, tone = "slate", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        TONE_CLASSES[tone] || TONE_CLASSES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
