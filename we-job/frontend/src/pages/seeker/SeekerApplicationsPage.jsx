import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  MessageSquare,
  Undo2,
} from "lucide-react";
import {
  fetchSeekerApplications,
  withdrawApplication,
} from "../../services/applicationService";
import { startOrGetConversation } from "../../services/messagingService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton } from "../../components/ui/Skeleton";

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under Review" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "interview_scheduled", label: "Interview Scheduled" },
  { key: "offered", label: "Offered" },
  { key: "rejected", label: "Rejected" },
  { key: "withdrawn", label: "Withdrawn" },
];

export const APPLICATION_STATUS_TONE = {
  submitted: "blue",
  under_review: "amber",
  shortlisted: "navy",
  interview_scheduled: "blue",
  offered: "emerald",
  rejected: "rose",
  withdrawn: "slate",
};

const NON_WITHDRAWABLE = new Set(["withdrawn", "rejected", "offered"]);

export default function SeekerApplicationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState("");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await fetchSeekerApplications(
          statusFilter ? { status: statusFilter } : {}
        );
        if (active) setApplications(data.results || []);
      } catch (err) {
        if (active) showToast(extractApiError(err), "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [statusFilter, showToast]);

  async function handleWithdraw(applicationId) {
    setWithdrawingId(applicationId);
    try {
      const updated = await withdrawApplication(applicationId);
      setApplications((prev) =>
        prev.map((item) => (item.id === applicationId ? updated : item))
      );
      showToast("Application withdrawn.", "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setWithdrawingId(null);
    }
  }

  async function handleMessageEmployer(applicationId) {
    try {
      const conv = await startOrGetConversation(applicationId);
      navigate(`/seeker/messages?thread=${conv.id}`);
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Applications</h1>
          <p className="text-sm text-slate-600">
            Track your application pipeline and status history across submitted roles.
          </p>
        </div>
        <Link to="/jobs">
          <Button variant="primary" size="sm">
            <Briefcase className="h-4 w-4" />
            Browse More Jobs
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
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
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
        <div className="space-y-4">
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : applications.length > 0 ? (
        <div className="space-y-4">
          {applications.map((app) => {
            const isExpanded = expandedId === app.id;
            const job = app.job || {};
            const company = job.company || {};
            const canWithdraw = !NON_WITHDRAWABLE.has(app.status);

            return (
              <Card key={app.id} className="p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/jobs/${job.slug}`}
                        className="text-lg font-semibold text-navy-900 hover:text-brand-600"
                      >
                        {job.title}
                      </Link>
                      <Badge tone={APPLICATION_STATUS_TONE[app.status] || "slate"}>
                        {app.status_label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      <Link
                        to={`/companies/${company.slug}`}
                        className="font-medium hover:text-brand-600"
                      >
                        {company.name}
                      </Link>{" "}
                      · {job.location} · {job.workplace_type_label}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Applied {new Date(app.created_at).toLocaleDateString()}
                      </span>
                      {app.resume_url && (
                        <a
                          href={app.resume_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {app.resume_filename || "Submitted Resume"}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleMessageEmployer(app.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message
                    </Button>
                    <Link to={`/jobs/${job.slug}`}>
                      <Button variant="secondary" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Job
                      </Button>
                    </Link>
                    {canWithdraw && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={withdrawingId === app.id}
                        onClick={() => handleWithdraw(app.id)}
                      >
                        <Undo2 className="h-3.5 w-3.5 text-rose-600" />
                        {withdrawingId === app.id ? "Withdrawing..." : "Withdraw"}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : app.id)}
                    >
                      Timeline
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                    {app.cover_letter && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Cover Letter
                        </h3>
                        <p className="mt-1.5 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                          {app.cover_letter}
                        </p>
                      </div>
                    )}

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Status History
                      </h3>
                      <ol className="mt-2.5 space-y-2.5 border-l-2 border-slate-200 pl-4">
                        {(app.status_history || []).map((entry) => (
                          <li key={entry.id} className="relative text-sm">
                            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-navy-900">
                                {entry.to_status_label}
                              </span>
                              <span className="text-xs text-slate-400">
                                {new Date(entry.created_at).toLocaleString()}
                              </span>
                            </div>
                            {entry.note && (
                              <p className="mt-0.5 text-xs text-slate-600">{entry.note}</p>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title="No applications yet"
          description="Find a role matching your skills and submit your profile or PDF resume in seconds."
        />
      )}
    </div>
  );
}
