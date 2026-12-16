import React from "react";

export default function Card({ children, hover = false, className = "", ...props }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white shadow-card ${
        hover ? "transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-100 hover:shadow-card-hover" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
