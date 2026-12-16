import React from "react";

export default function Input({
  label,
  icon: Icon,
  className = "",
  inputClassName = "",
  id,
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
        <input
          id={id}
          className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15 ${
            Icon ? "pl-10 pr-3.5" : "px-3.5"
          } ${inputClassName}`}
          {...props}
        />
      </div>
    </div>
  );
}
