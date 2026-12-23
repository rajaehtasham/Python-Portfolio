import React, { useEffect, useState } from "react";
import { Calendar, Clock, ExternalLink, MapPin, Video } from "lucide-react";
import { fetchInterviews, updateInterview } from "../../services/interviewService";
import { extractApiError } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";

const STATUS_TONE = {
  scheduled: "blue",
  rescheduled: "amber",
  completed: "emerald",
  cancelled: "rose",
};

export default function InterviewsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isEmployer = user?.role === "employer";

  const [interviews, setInterviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await fetchInterviews(statusFilter ? { status: statusFilter } : {});
        if (active) setInterviews(data.results || []);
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

  async function handleStatusUpdate(interviewId, nextStatus) {
    try {
      const updated = await updateInterview(interviewId, { status: nextStatus });
      setInterviews((prev) => prev.map((item) => (item.id === interviewId ? updated : item)));
      showToast(`Interview marked ${updated.status_label}.`, "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Interviews</h1>
          <p className="text-sm text-slate-600">
            {isEmployer
              ? "Manage upcoming candidate interviews and meeting links."
              : "View your scheduled interview rounds and join links."}
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter interviews by status"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading interviews...</div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description={
            isEmployer
              ? "Schedule an interview directly from any candidate card in the Applicants pipeline."
              : "When an employer invites you to an interview, details and meeting links appear here."
          }
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((item) => (
            <Card key={item.id} className="p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-navy-900">{item.job_title}</h2>
                    <Badge tone={STATUS_TONE[item.status] || "slate"}>{item.status_label}</Badge>
                    <Badge tone="navy">{item.interview_type_label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {isEmployer ? (
                      <>
                        Candidate: <strong>{item.candidate_name}</strong> ({item.candidate_email})
                      </>
                    ) : (
                      <>
                        Company: <strong>{item.company_name}</strong>
                      </>
                    )}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-medium text-navy-900">
                      <Calendar className="h-3.5 w-3.5 text-brand-600" />
                      {new Date(item.scheduled_at).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {item.duration_minutes} mins
                    </span>
                    {item.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {item.location}
                      </span>
                    )}
                  </div>

                  {item.notes && (
                    <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  {item.meeting_link && (
                    <a
                      href={item.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Meeting
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {isEmployer && (
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusUpdate(item.id, e.target.value)}
                      aria-label="Update interview status"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="rescheduled">Rescheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
