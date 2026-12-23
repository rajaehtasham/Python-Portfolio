import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Flag,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import {
  fetchAdminCompanies,
  fetchAdminJobs,
  fetchAdminReports,
  fetchAdminUsers,
  updateAdminCompany,
  updateAdminJob,
  updateAdminReport,
  updateAdminUser,
} from "../../services/adminService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";

const TABS = [
  { key: "reports", label: "Job Reports", icon: Flag },
  { key: "companies", label: "Companies", icon: Building2 },
  { key: "jobs", label: "Job Listings", icon: Briefcase },
  { key: "users", label: "Users", icon: Users },
];

export default function AdminModerationPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("reports");
  const [loading, setLoading] = useState(true);

  const [reports, setReports] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);

  async function loadTabData(currentTab = tab) {
    setLoading(true);
    try {
      if (currentTab === "reports") setReports(await fetchAdminReports());
      if (currentTab === "companies") setCompanies(await fetchAdminCompanies());
      if (currentTab === "jobs") setJobs(await fetchAdminJobs());
      if (currentTab === "users") setUsers(await fetchAdminUsers());
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTabData(tab);
  }, [tab]);

  async function handleReportAction(reportId, statusValue, closeJob = false) {
    try {
      const updated = await updateAdminReport(reportId, {
        status: statusValue,
        close_job: closeJob,
      });
      setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      showToast(
        closeJob ? "Report resolved and job closed." : `Report marked ${updated.status_label}.`,
        "success"
      );
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleToggleCompany(company, field) {
    try {
      const updated = await updateAdminCompany(company.id, { [field]: !company[field] });
      setCompanies((prev) => prev.map((c) => (c.id === company.id ? updated : c)));
      showToast("Company moderation status updated.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleJobUpdate(job, payload) {
    try {
      const updated = await updateAdminJob(job.id, payload);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
      showToast("Job listing updated.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleToggleUserActive(u) {
    try {
      const updated = await updateAdminUser(u.id, { is_active: !u.is_active });
      setUsers((prev) => prev.map((row) => (row.id === u.id ? updated : row)));
      showToast(`User ${updated.is_active ? "activated" : "suspended"}.`, "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-navy-900">
          <ShieldAlert className="h-6 w-6 text-brand-600" />
          Platform Moderation Console
        </h1>
        <p className="text-sm text-slate-600">
          Review flagged job reports, verify employers, feature listings, and manage user accounts.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                tab === t.key
                  ? "bg-navy-800 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading moderation records...</div>
      ) : tab === "reports" ? (
        reports.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No job reports yet"
            description="User-submitted reports on suspicious or expired job postings will appear here."
          />
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <Card key={rep.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/jobs/${rep.job_slug}`}
                        className="text-base font-semibold text-navy-900 hover:text-brand-600"
                      >
                        {rep.job_title}
                      </Link>
                      <Badge tone={rep.status === "pending" ? "amber" : "emerald"}>
                        {rep.status_label}
                      </Badge>
                      <Badge tone="rose">{rep.reason_label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {rep.company_name} · Reported by {rep.reporter_email} · Job Status:{" "}
                      <strong>{rep.job_status}</strong>
                    </p>
                    {rep.details && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        {rep.details}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleReportAction(rep.id, "resolved", true)}
                    >
                      Resolve &amp; Close Job
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleReportAction(rep.id, "dismissed", false)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : tab === "companies" ? (
        <div className="space-y-3">
          {companies.map((c) => (
            <Card key={c.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/companies/${c.slug}`}
                    className="text-base font-semibold text-navy-900 hover:text-brand-600"
                  >
                    {c.name}
                  </Link>
                  {c.is_verified && <Badge tone="emerald">Verified</Badge>}
                  {c.is_featured && <Badge tone="blue">Featured</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {c.industry} · {c.location} · {c.jobs_count} jobs
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={c.is_verified ? "secondary" : "primary"}
                  size="sm"
                  onClick={() => handleToggleCompany(c, "is_verified")}
                >
                  <BadgeCheck className="h-4 w-4" />
                  {c.is_verified ? "Unverify" : "Verify"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleCompany(c, "is_featured")}
                >
                  <Star className="h-4 w-4" />
                  {c.is_featured ? "Unfeature" : "Feature"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : tab === "jobs" ? (
        <div className="space-y-3">
          {jobs.map((j) => (
            <Card key={j.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-navy-900">{j.title}</span>
                  <Badge tone={j.status === "active" ? "emerald" : "slate"}>
                    {j.status_label}
                  </Badge>
                  {j.is_featured && <Badge tone="blue">Featured</Badge>}
                  {j.reports_count > 0 && <Badge tone="rose">{j.reports_count} reports</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {j.company_name} · {j.location} · {j.applications_count} applications
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleJobUpdate(j, { is_featured: !j.is_featured })}
                >
                  {j.is_featured ? "Unfeature" : "Feature"}
                </Button>
                <Button
                  variant={j.status === "active" ? "ghost" : "primary"}
                  size="sm"
                  onClick={() =>
                    handleJobUpdate(j, { status: j.status === "active" ? "closed" : "active" })
                  }
                >
                  {j.status === "active" ? "Close Job" : "Reopen Job"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-navy-900">{u.full_name}</span>
                  <Badge tone="navy">{u.role_label}</Badge>
                  <Badge tone={u.is_active ? "emerald" : "rose"}>
                    {u.is_active ? "Active" : "Suspended"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">{u.email}</p>
              </div>
              <Button
                variant={u.is_active ? "secondary" : "primary"}
                size="sm"
                onClick={() => handleToggleUserActive(u)}
              >
                {u.is_active ? "Suspend Account" : "Activate Account"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
