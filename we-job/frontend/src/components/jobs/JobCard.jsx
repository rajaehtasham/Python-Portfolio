import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BadgeCheck, Banknote, Clock, MapPin } from "lucide-react";
import Card from "../ui/Card";
import Badge from "../ui/Badge";

const WORKPLACE_TONE = {
  remote: "blue",
  hybrid: "navy",
  on_site: "slate",
};

function formatSalary(minSalary, maxSalary, currency = "USD") {
  if (!minSalary && !maxSalary) return "Competitive salary";
  const fmt = new Intl.NumberFormat("en-US");
  if (minSalary && maxSalary) {
    return `${currency} ${fmt.format(minSalary)} - ${fmt.format(maxSalary)}`;
  }
  return `${currency} ${fmt.format(minSalary || maxSalary)}`;
}

function formatRelativeDate(isoDate) {
  if (!isoDate) return "Recently posted";
  const diffHours = Math.max(1, Math.round((Date.now() - new Date(isoDate).getTime()) / 36e5));
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function JobCard({ job, onSelect }) {
  const company = job.company || {};
  const initials = (company.name || "WJ")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <Card hover className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {company.logo_url ? (
              <img
                src={company.logo_url}
                alt={company.name}
                className="h-11 w-11 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-sm font-semibold text-white">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/companies/${company.slug}`}
                  className="truncate text-sm font-medium text-slate-600 hover:text-brand-600"
                >
                  {company.name}
                </Link>
                {company.is_verified && (
                  <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" title="Verified Company" />
                )}
              </div>
              <Link
                to={`/jobs/${job.slug}`}
                className="mt-0.5 block line-clamp-1 text-base font-semibold text-navy-900 hover:text-brand-600"
              >
                {job.title}
              </Link>
            </div>
          </div>
          <Badge tone={WORKPLACE_TONE[job.workplace_type] || "slate"}>
            {job.workplace_type_label || job.workplace_type}
          </Badge>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Banknote className="h-3.5 w-3.5 text-slate-400" />
            {formatSalary(job.min_salary, job.max_salary, job.salary_currency)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatRelativeDate(job.published_at)}
          </span>
        </div>

        {job.required_skills?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {job.required_skills.slice(0, 4).map((skill) => (
              <Badge key={skill.id || skill.name} tone="slate">
                {skill.name}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <Badge tone="navy">{job.employment_type_label}</Badge>
          <span className="text-xs font-medium text-slate-500">{job.experience_level_label}</span>
        </div>
        {onSelect ? (
          <div className="flex items-center gap-3">
            <Link
              to={`/jobs/${job.slug}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Details
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <Link
            to={`/jobs/${job.slug}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            View Role
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </Card>
  );
}
