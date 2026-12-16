import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-navy-800 text-white hover:bg-navy-700 focus-visible:ring-navy-800 shadow-sm",
  accent:
    "bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-600 shadow-sm",
  secondary:
    "bg-white text-navy-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 focus-visible:ring-navy-800",
  ghost:
    "bg-transparent text-slate-700 hover:bg-slate-100 hover:text-navy-800 focus-visible:ring-navy-800",
  "outline-white":
    "bg-transparent text-white border border-white/30 hover:bg-white/10 focus-visible:ring-white",
};

const SIZE_CLASSES = {
  sm: "px-3.5 py-2 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
