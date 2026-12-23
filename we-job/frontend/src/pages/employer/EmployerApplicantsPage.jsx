import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import {
  fetchEmployerApplications,
  updateEmployerApplication,
} from "../../services/applicationService";
import { fetchEmployerJobs } from "../../services/jobService";
import { scheduleInterview } from "../../services/interviewService";
import { startOrGetConversation } from "../../services/messagingService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { APPLICATION_STATUS_TONE } from "../seeker/SeekerApplicationsPage";

const PIPELINE_STATUSES = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview_scheduled", label: "Interview Scheduled" },
  { value: "offered", label: "Offered" },
  { value: "rejected", label: "Rejected" },
];

export default function EmployerApplicantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [jobFilter, setJobFilter] = useState(searchParams.get("job") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [q, setQ] = useState(searchParams.get("q") || "");

  // Review panel state
  const [nextStatus, setNextStatus] = useState("submitted");
  const [statusNote, setStatusNote] = useState("");
  const [employerNotes, setEmployerNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Interview scheduling state
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    interview_type: "video",
    scheduled_at: "",
    duration_minutes: 45,
    meeting_link: "",
    location: "",
    notes: "",
  });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    fetchEmployerJobs()
      .then((data) => setJobs(data.results || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadApplications() {
      try {
        setLoading(true);
        const params = {};
        if (jobFilter) params.job = jobFilter;
        if (statusFilter) params.status = statusFilter;
        if (q.trim()) params.q = q.trim();
        const data = await fetchEmployerApplications(params);
        if (!active) return;
        const rows = data.results || [];
        setApplications(rows);
        if (rows.length > 0) {
          setSelectedId((prev) =>
            prev && rows.some((r) => r.id === prev) ? prev : rows[0].id
          );
        } else {
          setSelectedId(null);
        }
      } catch (err) {
        if (active) showToast(extractApiError(err), "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadApplications();
    return () => {
      active = false;
    };
  }, [jobFilter, statusFilter, q, showToast]);

  const selectedApp = applications.find((a) => a.id === selectedId) || null;

  useEffect(() => {
    if (selectedApp) {
      setNextStatus(selectedApp.status);
      setEmployerNotes(selectedApp.employer_notes || "");
      setStatusNote("");
    }
  }, [selectedApp?.id, selectedApp?.status, selectedApp?.employer_notes]);

  function syncParams(nextJob, nextStatusFilter, nextQuery) {
    const next = {};
    if (nextJob) next.job = nextJob;
    if (nextStatusFilter) next.status = nextStatusFilter;
    if (nextQuery.trim()) next.q = nextQuery.trim();
    setSearchParams(next);
  }

  async function handleSaveReview(e) {
    e.preventDefault();
    if (!selectedApp) return;
    setSaving(true);
    try {
      const updated = await updateEmployerApplication(selectedApp.id, {
        status: nextStatus,
        employer_notes: employerNotes,
        status_note: statusNote,
      });
      setApplications((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setStatusNote("");
      showToast("Candidate review updated.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleStartChat(applicationId) {
    try {
      const conv = await startOrGetConversation(applicationId);
      navigate(`/employer/messages?thread=${conv.id}`);
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleScheduleInterview(e) {
    e.preventDefault();
    if (!selectedApp || !interviewForm.scheduled_at) return;
    setScheduling(true);
    try {
      await scheduleInterview({
        application_id: selectedApp.id,
        ...interviewForm,
        scheduled_at: new Date(interviewForm.scheduled_at).toISOString(),
        duration_minutes: Number(interviewForm.duration_minutes) || 45,
      });
      setShowInterviewForm(false);
      setInterviewForm({
        interview_type: "video",
        scheduled_at: "",
        duration_minutes: 45,
        meeting_link: "",
        location: "",
        notes: "",
      });
      const refreshed = await fetchEmployerApplications({
        ...(jobFilter ? { job: jobFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(q.trim() ? { q: q.trim() } : {}),
      });
      setApplications(refreshed.results || []);
      showToast("Interview scheduled and candidate notified!", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Applicant Review Pipeline</h1>
        <p className="text-sm text-slate-600">
          Evaluate candidate resumes, skills, and move applicants through your hiring stages.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                syncParams(jobFilter, statusFilter, e.target.value);
              }}
              placeholder="Search candidate name, email, or job title"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={jobFilter}
              onChange={(e) => {
                setJobFilter(e.target.value);
                syncParams(e.target.value, statusFilter, q);
              }}
              aria-label="Filter by job"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Job Postings</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.applications_count ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                syncParams(jobFilter, e.target.value, q);
              }}
              aria-label="Filter by status"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {PIPELINE_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
              <option value="withdrawn">Withdrawn</option>
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading applications...</div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants found"
          description="Applications submitted to your company's vacancies will appear here for review."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Candidate List */}
          <div className="space-y-3 lg:col-span-5">
            {applications.map((app) => {
              const active = app.id === selectedId;
              const applicant = app.applicant || {};
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedId(app.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-all ${
                    active
                      ? "border-brand-600 bg-blue-50/40 ring-2 ring-brand-600/15"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">
                        {applicant.full_name}
                      </p>
                      <p className="text-xs text-slate-500">{applicant.headline || applicant.email}</p>
                    </div>
                    <Badge tone={APPLICATION_STATUS_TONE[app.status] || "slate"}>
                      {app.status_label}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs font-medium text-brand-700">{app.job?.title}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Applied {new Date(app.created_at).toLocaleDateString()}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Candidate Detail + Review Panel */}
          {selectedApp && (
            <div className="space-y-5 lg:col-span-7">
              <Card className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-bold text-navy-900">
                        {selectedApp.applicant?.full_name}
                      </h2>
                      <Badge tone={APPLICATION_STATUS_TONE[selectedApp.status] || "slate"}>
                        {selectedApp.status_label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {selectedApp.applicant?.headline || "Job Seeker"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>{selectedApp.applicant?.email}</span>
                      {selectedApp.applicant?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {selectedApp.applicant.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleStartChat(selectedApp.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message
                    </Button>
                    {selectedApp.status !== "withdrawn" && selectedApp.status !== "rejected" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowInterviewForm((prev) => !prev)}
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Schedule Interview
                      </Button>
                    )}
                    {selectedApp.resume_url && (
                      <a
                        href={selectedApp.resume_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-900"
                      >
                        <FileText className="h-4 w-4" />
                        Open Resume PDF
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {showInterviewForm && (
                  <form
                    onSubmit={handleScheduleInterview}
                    className="mt-5 space-y-3 rounded-xl border border-brand-200 bg-blue-50/40 p-4"
                  >
                    <h3 className="text-sm font-semibold text-navy-900">Schedule Interview</h3>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Type
                        </label>
                        <select
                          value={interviewForm.interview_type}
                          onChange={(e) =>
                            setInterviewForm({ ...interviewForm, interview_type: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                        >
                          <option value="video">Video Call</option>
                          <option value="phone">Phone Screen</option>
                          <option value="technical">Technical Assessment</option>
                          <option value="on_site">On-site</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Date &amp; Time *
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={interviewForm.scheduled_at}
                          onChange={(e) =>
                            setInterviewForm({ ...interviewForm, scheduled_at: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">
                          Duration (mins)
                        </label>
                        <input
                          type="number"
                          min="10"
                          max="480"
                          value={interviewForm.duration_minutes}
                          onChange={(e) =>
                            setInterviewForm({
                              ...interviewForm,
                              duration_minutes: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="url"
                        value={interviewForm.meeting_link}
                        onChange={(e) =>
                          setInterviewForm({ ...interviewForm, meeting_link: e.target.value })
                        }
                        placeholder="Meeting URL (e.g., https://meet.google.com/...)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={interviewForm.location}
                        onChange={(e) =>
                          setInterviewForm({ ...interviewForm, location: e.target.value })
                        }
                        placeholder="Location (if on-site)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={interviewForm.notes}
                      onChange={(e) =>
                        setInterviewForm({ ...interviewForm, notes: e.target.value })
                      }
                      placeholder="Agenda or preparation notes for the candidate"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowInterviewForm(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" disabled={scheduling}>
                        {scheduling ? "Scheduling..." : "Confirm Interview"}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Links & Skills */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedApp.applicant?.linkedin_url && (
                    <a
                      href={selectedApp.applicant.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      LinkedIn
                    </a>
                  )}
                  {selectedApp.applicant?.github_url && (
                    <a
                      href={selectedApp.applicant.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      GitHub
                    </a>
                  )}
                  {selectedApp.applicant?.portfolio_url && (
                    <a
                      href={selectedApp.applicant.portfolio_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      Portfolio
                    </a>
                  )}
                </div>

                {selectedApp.applicant?.skills?.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Candidate Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedApp.applicant.skills.map((skill) => (
                        <Badge key={skill.id} tone="navy">
                          {skill.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedApp.cover_letter && (
                  <div className="mt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Cover Letter
                    </h3>
                    <p className="mt-1.5 whitespace-pre-line rounded-lg bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                      {selectedApp.cover_letter}
                    </p>
                  </div>
                )}

                {/* Experience & Education Snapshot */}
                {(selectedApp.applicant?.experiences?.length > 0 ||
                  selectedApp.applicant?.educations?.length > 0) && (
                  <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                    {selectedApp.applicant.experiences?.length > 0 && (
                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          <Briefcase className="h-3.5 w-3.5" />
                          Experience
                        </h3>
                        <ul className="mt-2 space-y-2 text-xs text-slate-700">
                          {selectedApp.applicant.experiences.map((exp) => (
                            <li key={exp.id}>
                              <p className="font-semibold text-navy-900">{exp.job_title}</p>
                              <p className="text-slate-500">
                                {exp.company_name} · {exp.start_date} –{" "}
                                {exp.is_current ? "Present" : exp.end_date || ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {selectedApp.applicant.educations?.length > 0 && (
                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          <GraduationCap className="h-3.5 w-3.5" />
                          Education
                        </h3>
                        <ul className="mt-2 space-y-2 text-xs text-slate-700">
                          {selectedApp.applicant.educations.map((edu) => (
                            <li key={edu.id}>
                              <p className="font-semibold text-navy-900">{edu.degree}</p>
                              <p className="text-slate-500">
                                {edu.institution}
                                {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </Card>

              {/* Status & Internal Notes Form */}
              <Card className="p-6">
                <h3 className="text-base font-semibold text-navy-900">
                  Update Pipeline Stage &amp; Review Notes
                </h3>
                {selectedApp.status === "withdrawn" ? (
                  <p className="mt-2 text-sm text-slate-500">
                    This candidate withdrew their application and can no longer be updated.
                  </p>
                ) : (
                  <form onSubmit={handleSaveReview} className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700">
                          Application Stage
                        </label>
                        <select
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                        >
                          {PIPELINE_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700">
                          Candidate-Visible Status Note (Optional)
                        </label>
                        <input
                          type="text"
                          value={statusNote}
                          onChange={(e) => setStatusNote(e.target.value)}
                          placeholder="e.g., Moving to technical interview round"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        Internal Employer Notes (Private to your team)
                      </label>
                      <textarea
                        rows={3}
                        value={employerNotes}
                        onChange={(e) => setEmployerNotes(e.target.value)}
                        placeholder="Record screening impressions, compensation notes, or interview feedback..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" variant="primary" size="sm" disabled={saving}>
                        <CheckCircle2 className="h-4 w-4" />
                        {saving ? "Saving..." : "Save Review"}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Status History Timeline */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Application Timeline
                  </h4>
                  <ol className="mt-3 space-y-2.5 border-l-2 border-slate-200 pl-4">
                    {(selectedApp.status_history || []).map((entry) => (
                      <li key={entry.id} className="relative text-xs">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-navy-900">
                            {entry.to_status_label}
                          </span>
                          <span className="text-slate-400">
                            {new Date(entry.created_at).toLocaleString()} · {entry.changed_by_name}
                          </span>
                        </div>
                        {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
