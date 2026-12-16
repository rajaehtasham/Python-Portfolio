import React from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Building2, MapPin } from "lucide-react";
import Card from "../ui/Card";
import Badge from "../ui/Badge";

export default function CompanyCard({ company }) {
  const initials = (company.name || "CO")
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
                className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-sm font-bold text-navy-800 border border-navy-100">
                {initials}
              </div>
            )}
            <div>
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/companies/${company.slug}`}
                  className="text-base font-semibold text-navy-900 hover:text-brand-600"
                >
                  {company.name}
                </Link>
                {company.is_verified && (
                  <BadgeCheck className="h-4 w-4 text-brand-600" title="Verified Employer" />
                )}
              </div>
              <p className="text-xs font-medium text-slate-500">{company.industry}</p>
            </div>
          </div>
          <Badge tone="blue" className="tabular-nums">
            {company.open_jobs_count || 0} open
          </Badge>
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {company.tagline || "Hiring across engineering, product, and operations teams."}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {company.location}
        </span>
        <Link
          to={`/companies/${company.slug}`}
          className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:text-brand-600"
        >
          <Building2 className="h-3.5 w-3.5" />
          View Company
        </Link>
      </div>
    </Card>
  );
}
