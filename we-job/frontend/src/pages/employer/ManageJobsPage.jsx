import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, ExternalLink, Pencil, Plus, Trash2, Users } from "lucide-react";
import {
  deleteEmployerJob,
  fetchEmployerJobs,
  updateEmployerJob,
} from "../../services/jobService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "closed", label: "Closed" },
  { key: "expired", label: "Expired" },
];

const STATUS_TONE = {
  active: "emerald",
  draft: "amber",
  closed: "slate",
  expired: "slate",
};

export default function ManageJobsPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadJobs(statusKey = statusFilter) {
    try {
      setLoading(true);
      const data = await fetchEmployerJobs(statusKey ? { status: statusKey } : {});
      setJobs(data.results || []);
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs(statusFilter);
  }, [statusFilter]);

  async function handleStatusChange(jobId, nextStatus) {
    try {
      const updated = await updateEmployerJob(jobId, { status: nextStatus });
      setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
      showToast(`Job status updated to ${updated.status_label}.`, "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleDelete(jobId) {
    try {
      await deleteEmployerJob(jobId);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      showToast("Job deleted.", "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Manage Job Postings</h1>
          <p className="text-sm text-slate-600">
            Track active, draft, closed, and expired vacancies for your company.
          </p>
        </div>
        <Link to="/employer/jobs/new">
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            Post New Job
          </Button>
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key || "all"}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === tab.key
                ? "bg-navy-800 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading your job postings...</div>
      ) : jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card
              key={job.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-navy-900">{job.title}</h2>
                  <Badge tone={STATUS_TONE[job.status] || "slate"}>{job.status_label}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {job.workplace_type_label} · {job.employment_type_label} · {job.location} ·{" "}
                  {job.vacancies} {job.vacancies === 1 ? "vacancy" : "vacancies"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/employer/applicants?job=${job.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-blue-100"
                >
                  <Users className="h-3.5 w-3.5" />
                  Applicants ({job.applications_count ?? 0})
                </Link>
                {job.status === "active" && (
                  <Link
                    to={`/jobs/${job.slug}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Public View
                  </Link>
                )}

                <select
                  value={job.status}
                  onChange={(e) => handleStatusChange(job.id, e.target.value)}
                  aria-label="Change job status"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                  <option value="expired">Expired</option>
                </select>

                <Link to={`/employer/jobs/${job.id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </Link>

                <Button variant="ghost" size="sm" onClick={() => handleDelete(job.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title="No job postings found"
          description="Create your first job vacancy to start receiving applications from candidates."
        />
      )}
    </div>
  );
}
