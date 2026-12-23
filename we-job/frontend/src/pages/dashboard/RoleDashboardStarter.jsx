import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError, resendVerificationEmail } from "../../services/authService";
import { fetchDashboardSummary } from "../../services/dashboardService";
import { fetchRecommendedJobs } from "../../services/jobService";
import { fetchAdminAnalytics } from "../../services/adminService";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { APPLICATION_STATUS_TONE } from "../seeker/SeekerApplicationsPage";

const ROLE_META = {
  job_seeker: {
    title: "Job Seeker Workspace",
    subtitle: "Track applications, upcoming interviews, and messages from hiring teams.",
    icon: Briefcase,
    badge: "Job Seeker",
  },
  employer: {
    title: "Employer Workspace",
    subtitle: "Monitor open roles, candidate pipelines, and upcoming interviews.",
    icon: Building2,
    badge: "Employer",
  },
  admin: {
    title: "Administrator Console",
    subtitle: "Oversee platform users, company verification, and job moderation.",
    icon: ShieldCheck,
    badge: "Administrator",
  },
};

function StatCard({ label, value, icon: Icon, to }) {
  const content = (
    <Card hover={Boolean(to)} className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-navy-800">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-navy-900 tabular-nums">{value ?? 0}</p>
    </Card>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

export default function RoleDashboardStarter() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);
  const [summary, setSummary] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [adminAnalytics, setAdminAnalytics] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSummary(false);
      });

    if (user.role === "job_seeker") {
      fetchRecommendedJobs()
        .then((res) => {
          if (active) setRecommended((res.results || []).slice(0, 3));
        })
        .catch(() => {});
    }
    if (user.role === "admin") {
      fetchAdminAnalytics()
        .then((res) => {
          if (active) setAdminAnalytics(res);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;
  const meta = ROLE_META[user.role] || ROLE_META.job_seeker;
  const Icon = meta.icon;
  const stats = summary?.stats || {};

  async function handleResend() {
    setSending(true);
    try {
      const res = await resendVerificationEmail();
      showToast(res.detail || "Verification email sent.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {!user.is_email_verified && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-sm text-amber-900">
            <Mail className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              Your email (<strong>{user.email}</strong>) is not verified yet. Check your inbox or
              Django console output for the verification link.
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={handleResend} disabled={sending}>
            {sending ? "Sending..." : "Resend Verification"}
          </Button>
        </div>
      )}

      <Card className="p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-800 text-white">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-900">{meta.title}</h1>
                <Badge tone="blue">{meta.badge}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Welcome back, <strong>{user.full_name}</strong> — {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.is_email_verified && (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </Badge>
            )}
            {user.role === "employer" && (
              <Link to="/employer/jobs/new">
                <Button variant="primary" size="sm">
                  Post New Job
                </Button>
              </Link>
            )}
            {user.role === "job_seeker" && (
              <Link to="/jobs">
                <Button variant="primary" size="sm">
                  Find Jobs
                </Button>
              </Link>
            )}
          </div>
        </div>

        {user.role === "job_seeker" && !loadingSummary && (
          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                Profile &amp; CV Completeness
              </span>
              <span className="tabular-nums">{stats.profile_completion ?? 0}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${stats.profile_completion ?? 0}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* KPI Metrics Grid */}
      {!loadingSummary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {user.role === "job_seeker" && (
            <>
              <StatCard
                label="Total Applications"
                value={stats.applications_total}
                icon={ClipboardList}
                to="/seeker/applications"
              />
              <StatCard
                label="Upcoming Interviews"
                value={stats.interviews_upcoming}
                icon={Calendar}
                to="/seeker/interviews"
              />
              <StatCard
                label="Saved Jobs"
                value={stats.saved_jobs_count}
                icon={Bookmark}
                to="/seeker/saved-jobs"
              />
              <StatCard
                label="Unread Messages"
                value={stats.unread_messages}
                icon={MessageSquare}
                to="/seeker/messages"
              />
            </>
          )}

          {user.role === "employer" && (
            <>
              <StatCard
                label="Active Vacancies"
                value={stats.active_jobs_count}
                icon={Briefcase}
                to="/employer/jobs"
              />
              <StatCard
                label="Total Applicants"
                value={stats.total_applicants}
                icon={Users}
                to="/employer/applicants"
              />
              <StatCard
                label="Upcoming Interviews"
                value={stats.interviews_upcoming}
                icon={Calendar}
                to="/employer/interviews"
              />
              <StatCard
                label="Unread Messages"
                value={stats.unread_messages}
                icon={MessageSquare}
                to="/employer/messages"
              />
            </>
          )}

          {user.role === "admin" && (
            <>
              <StatCard
                label="Registered Users"
                value={adminAnalytics?.overview?.total_users ?? stats.users_count}
                icon={Users}
                to="/admin/moderation"
              />
              <StatCard
                label="Companies"
                value={adminAnalytics?.overview?.total_companies ?? stats.companies_count}
                icon={Building2}
                to="/admin/moderation"
              />
              <StatCard
                label="Active Jobs"
                value={adminAnalytics?.overview?.active_jobs_count ?? stats.active_jobs_count}
                icon={Briefcase}
                to="/admin/moderation"
              />
              <StatCard
                label="Pending Reports"
                value={adminAnalytics?.overview?.pending_reports_count ?? 0}
                icon={Bell}
                to="/admin/moderation"
              />
            </>
          )}
        </div>
      )}

      {/* Admin Analytics Breakdown */}
      {user.role === "admin" && adminAnalytics && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-900">
                Applications by Pipeline Stage
              </h2>
              <Link
                to="/admin/moderation"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Open Moderation &rarr;
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {(adminAnalytics.applications_by_status || []).map((row) => {
                const maxVal = Math.max(
                  1,
                  ...(adminAnalytics.applications_by_status || []).map((r) => r.count)
                );
                const pct = Math.round((row.count / maxVal) * 100);
                return (
                  <div key={row.status}>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{row.label}</span>
                      <span className="tabular-nums">{row.count}</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-navy-900">Active Jobs by Category</h2>
            <div className="mt-4 space-y-3">
              {(adminAnalytics.jobs_by_category || []).map((cat) => {
                const maxVal = Math.max(
                  1,
                  ...(adminAnalytics.jobs_by_category || []).map((c) => c.jobs_count)
                );
                const pct = Math.round((cat.jobs_count / maxVal) * 100);
                return (
                  <div key={cat.id}>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{cat.name}</span>
                      <span className="tabular-nums">{cat.jobs_count}</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-navy-800"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Seeker Skill-Matched Recommendations */}
      {user.role === "job_seeker" && recommended.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
              <Sparkles className="h-4 w-4 text-brand-600" />
              Recommended Roles For Your Skills
            </h2>
            <Link
              to="/seeker/recommended"
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              See all matches &rarr;
            </Link>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {recommended.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.slug}`}
                className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-brand-300 hover:bg-blue-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-slate-500">
                    {job.company?.name}
                  </span>
                  <Badge tone="emerald">{job.match_score}%</Badge>
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold text-navy-900">{job.title}</p>
                <p className="mt-1 truncate text-xs text-slate-500">{job.match_reason}</p>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Activity Columns for Seeker & Employer */}
      {(user.role === "job_seeker" || user.role === "employer") && !loadingSummary && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-900">
                {user.role === "employer" ? "Recent Applicants" : "Recent Applications"}
              </h2>
              <Link
                to={user.role === "employer" ? "/employer/applicants" : "/seeker/applications"}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                View all &rarr;
              </Link>
            </div>
            {(summary?.recent_applications || []).length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No recent applications yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {summary.recent_applications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {user.role === "employer" ? app.applicant?.full_name : app.job?.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.role === "employer"
                          ? app.job?.title
                          : app.job?.company?.name}
                      </p>
                    </div>
                    <Badge tone={APPLICATION_STATUS_TONE[app.status] || "slate"}>
                      {app.status_label}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-900">Upcoming Interviews</h2>
              <Link
                to={user.role === "employer" ? "/employer/interviews" : "/seeker/interviews"}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                View schedule &rarr;
              </Link>
            </div>
            {(summary?.upcoming_interviews || []).length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No upcoming interviews scheduled.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {summary.upcoming_interviews.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">
                        {item.job_title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.role === "employer" ? item.candidate_name : item.company_name} ·{" "}
                        {new Date(item.scheduled_at).toLocaleString()}
                      </p>
                    </div>
                    <Badge tone="blue">{item.interview_type_label}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
