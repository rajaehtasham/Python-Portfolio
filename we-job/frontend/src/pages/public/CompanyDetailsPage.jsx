import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BadgeCheck, ExternalLink, MapPin, Users } from "lucide-react";
import { fetchCompanyDetail } from "../../services/companyService";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import JobCard from "../../components/jobs/JobCard";
import JobQuickModal from "../../components/jobs/JobQuickModal";
import { Skeleton } from "../../components/ui/Skeleton";

export default function CompanyDetailsPage() {
  const { slug } = useParams();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCompanyDetail(slug)
      .then((data) => {
        if (active) setCompany(data);
      })
      .catch(() => {
        if (active) setCompany(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          title="Company not found"
          description="This company profile may have been removed or the link is incorrect."
        />
      </div>
    );
  }

  const initials = (company.name || "CO")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/companies"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        All Companies
      </Link>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {company.logo_url ? (
              <img
                src={company.logo_url}
                alt={company.name}
                className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-lg font-bold text-white">
                {initials}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-900">{company.name}</h1>
                {company.is_verified && (
                  <Badge tone="blue">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-slate-600">{company.industry}</p>
              {company.tagline && <p className="mt-2 text-sm text-slate-700">{company.tagline}</p>}

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {company.location}
                </span>
                {company.company_size && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {company.company_size}
                  </span>
                )}
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
                  >
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <Badge tone="navy" className="tabular-nums">
            {company.open_jobs_count || 0} open roles
          </Badge>
        </div>

        {company.description && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              About {company.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{company.description}</p>
          </div>
        )}
      </Card>

      <div className="mt-10">
        <h2 className="text-xl font-bold text-navy-900">
          Open Positions at {company.name}
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {company.active_jobs?.length > 0 ? (
            company.active_jobs.map((job) => (
              <JobCard key={job.id} job={job} onSelect={setSelectedJob} />
            ))
          ) : (
            <div className="md:col-span-2 lg:col-span-3">
              <EmptyState
                title="No active vacancies right now"
                description="Check back soon or browse open roles across other companies."
              />
            </div>
          )}
        </div>
      </div>

      <JobQuickModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
