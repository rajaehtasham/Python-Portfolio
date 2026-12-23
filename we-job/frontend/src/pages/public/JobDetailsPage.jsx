import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import { fetchJobDetail, reportJob, toggleSavedJob } from "../../services/jobService";
import { applyToJob } from "../../services/applicationService";
import { fetchMySeekerProfile } from "../../services/profileService";
import { extractApiError } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

export default function JobDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Application form state
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [profileResume, setProfileResume] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [submittingApp, setSubmittingApp] = useState(false);

  // Job report state
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchJobDetail(slug)
      .then((data) => {
        if (active) setJob(data);
      })
      .catch(() => {
        if (active) setJob(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "job_seeker") return;
    let active = true;
    fetchMySeekerProfile()
      .then((profile) => {
        if (active && profile?.resume_filename) {
          setProfileResume(profile.resume_filename);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.role]);

  async function handleApplySubmit(e) {
    e.preventDefault();
    setSubmittingApp(true);
    try {
      const created = await applyToJob({
        jobId: job.id,
        coverLetter,
        resumeFile,
      });
      setJob((prev) => ({
        ...prev,
        has_applied: true,
        my_application: {
          id: created.id,
          status: created.status,
          status_label: created.status_label,
          created_at: created.created_at,
        },
      }));
      setShowApplyForm(false);
      setCoverLetter("");
      setResumeFile(null);
      showToast("Application submitted successfully!", "success");
    } catch (err) {
      showToast(extractApiError(err, "Unable to submit application."), "error");
    } finally {
      setSubmittingApp(false);
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    setSubmittingReport(true);
    try {
      await reportJob({
        job_id: job.id,
        reason: reportReason,
        details: reportDetails,
      });
      setShowReportForm(false);
      setReportDetails("");
      showToast("Thank you. Your report has been sent to moderation.", "success");
    } catch (err) {
      showToast(extractApiError(err, "Unable to submit report."), "error");
    } finally {
      setSubmittingReport(false);
    }
  }

  async function handleToggleSave() {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (user?.role !== "job_seeker") {
      showToast("Only job seekers can bookmark roles.", "info");
      return;
    }
    setSavingBookmark(true);
    try {
      const res = await toggleSavedJob(job.id);
      setJob((prev) => ({ ...prev, is_saved: res.saved }));
      showToast(res.saved ? "Job saved to your bookmarks." : "Removed from saved jobs.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSavingBookmark(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          title="Job posting not found"
          description="This role may have been closed or removed by the employer."
        />
      </div>
    );
  }

  const company = job.company || {};
  const salaryText =
    job.min_salary && job.max_salary
      ? `${job.salary_currency} ${job.min_salary.toLocaleString()} - ${job.max_salary.toLocaleString()}`
      : "Competitive salary";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/jobs"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Jobs
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Job Details */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Link
                  to={`/companies/${company.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
                >
                  <span>{company.name}</span>
                  {company.is_verified && <BadgeCheck className="h-4 w-4" />}
                </Link>
                <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                  {job.title}
                </h1>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleToggleSave}
                disabled={savingBookmark}
              >
                <Bookmark
                  className={`h-4 w-4 ${job.is_saved ? "fill-brand-600 text-brand-600" : ""}`}
                />
                {job.is_saved ? "Saved" : "Save Job"}
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="blue">{job.workplace_type_label}</Badge>
              <Badge tone="navy">{job.employment_type_label}</Badge>
              <Badge tone="slate">{job.experience_level_label}</Badge>
              {job.category?.name && <Badge tone="slate">{job.category.name}</Badge>}
            </div>

            <div className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-2">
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
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>
                  {job.application_deadline
                    ? `Apply before ${job.application_deadline}`
                    : "Rolling applications"}
                </span>
              </div>
            </div>

            <div className="mt-8 space-y-6">
              <div>
                <h2 className="text-base font-semibold text-navy-900">Job Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {job.description}
                </p>
              </div>

              {job.responsibilities && (
                <div>
                  <h2 className="text-base font-semibold text-navy-900">Key Responsibilities</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.responsibilities}
                  </p>
                </div>
              )}

              {job.requirements && (
                <div>
                  <h2 className="text-base font-semibold text-navy-900">Requirements</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.requirements}
                  </p>
                </div>
              )}

              {job.required_skills?.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-navy-900">Required Skills</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {job.required_skills.map((skill) => (
                      <Badge key={skill.id} tone="navy">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Sidebar Action + Company Info */}
        <div className="space-y-5 lg:col-span-4">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-navy-900">Interested in this role?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {!isAuthenticated
                ? "Sign in or create a Job Seeker account to apply with your profile or PDF resume."
                : user?.role !== "job_seeker"
                ? "Switch to a Job Seeker account to submit applications to vacancies."
                : job.has_applied
                ? "Your application is on file. Track status updates from your dashboard."
                : "Submit your saved profile resume or attach a tailored PDF resume for this role."}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              {!isAuthenticated ? (
                <Link to="/register">
                  <Button variant="primary" className="w-full">
                    <Briefcase className="h-4 w-4" />
                    Sign Up to Apply
                  </Button>
                </Link>
              ) : user?.role === "job_seeker" ? (
                job.has_applied ? (
                  <>
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Applied · {job.my_application?.status_label || "Submitted"}
                      </span>
                    </div>
                    <Link to="/seeker/applications">
                      <Button variant="secondary" className="w-full">
                        Track Application Status
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      className="w-full"
                      onClick={() => setShowApplyForm((prev) => !prev)}
                    >
                      <Send className="h-4 w-4" />
                      {showApplyForm ? "Hide Application Form" : "Apply Now"}
                    </Button>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={handleToggleSave}
                      disabled={savingBookmark}
                    >
                      <Bookmark className="h-4 w-4" />
                      {job.is_saved ? "Bookmarked in Saved Jobs" : "Bookmark This Role"}
                    </Button>
                  </>
                )
              ) : (
                <Button variant="secondary" className="w-full" disabled>
                  Job Seeker Account Required to Apply
                </Button>
              )}
            </div>

            {showApplyForm && user?.role === "job_seeker" && !job.has_applied && (
              <form
                onSubmit={handleApplySubmit}
                className="mt-5 space-y-3 border-t border-slate-100 pt-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Resume (PDF)
                  </label>
                  {profileResume && !resumeFile && (
                    <p className="mb-1.5 flex items-center gap-1 text-xs text-emerald-700">
                      <FileText className="h-3.5 w-3.5" />
                      Using profile resume: <strong>{profileResume}</strong>
                    </p>
                  )}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-navy-800 hover:file:bg-slate-200"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Optional if you already uploaded a CV on your profile. Max 5 MB PDF.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cover Letter (Optional)
                  </label>
                  <textarea
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly highlight why you're a strong fit for this role..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full" disabled={submittingApp}>
                  <Send className="h-4 w-4" />
                  {submittingApp ? "Submitting..." : "Submit Application"}
                </Button>
              </form>
            )}

            <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>Posted {new Date(job.published_at).toLocaleDateString()}</span>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-navy-900">{company.name}</h3>
                <p className="text-xs text-slate-500">{company.industry}</p>
              </div>
            </div>
            {company.tagline && (
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{company.tagline}</p>
            )}
            <Link
              to={`/companies/${company.slug}`}
              className="mt-4 inline-block text-xs font-semibold text-brand-600 hover:underline"
            >
              View Company Profile &rarr;
            </Link>
          </Card>

          {isAuthenticated && (
            <Card className="p-5">
              <button
                type="button"
                onClick={() => setShowReportForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" />
                Report this job posting
              </button>

              {showReportForm && (
                <form onSubmit={handleReportSubmit} className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="spam">Spam or Misleading</option>
                    <option value="scam">Scam or Fraudulent</option>
                    <option value="inappropriate">Inappropriate Content</option>
                    <option value="expired">Expired or Filled</option>
                    <option value="duplicate">Duplicate Listing</option>
                    <option value="other">Other</option>
                  </select>
                  <textarea
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide brief details for moderators..."
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                  />
                  <Button type="submit" variant="secondary" size="sm" className="w-full" disabled={submittingReport}>
                    {submittingReport ? "Submitting..." : "Submit Report"}
                  </Button>
                </form>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
