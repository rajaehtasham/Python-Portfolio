import React from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Banknote, Briefcase, MapPin, Users, X } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

export default function JobQuickModal({ job, onClose }) {
  if (!job) return null;

  const company = job.company || {};
  const salaryText =
    job.min_salary && job.max_salary
      ? `${job.salary_currency} ${job.min_salary.toLocaleString()} - ${job.max_salary.toLocaleString()}`
      : "Competitive compensation";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <span>{company.name}</span>
              {company.is_verified && <BadgeCheck className="h-4 w-4 text-brand-600" />}
            </div>
            <h2 id="job-modal-title" className="mt-1 text-xl font-bold text-navy-900 sm:text-2xl">
              {job.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close job preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="blue">{job.workplace_type_label}</Badge>
          <Badge tone="navy">{job.employment_type_label}</Badge>
          <Badge tone="slate">{job.experience_level_label}</Badge>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{job.location}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <Banknote className="h-4 w-4 text-slate-400" />
            <span>{salaryText}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400" />
            <span>
              {job.vacancies} {job.vacancies === 1 ? "vacancy" : "vacancies"}
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Role Overview
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{job.description}</p>
          </div>

          {job.required_skills?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Required Skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.required_skills.map((skill) => (
                  <Badge key={skill.id || skill.name} tone="navy">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={onClose}>
            Close Preview
          </Button>
          <Link to="/register">
            <Button variant="primary" className="w-full sm:w-auto">
              <Briefcase className="h-4 w-4" />
              Create Account to Apply
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
