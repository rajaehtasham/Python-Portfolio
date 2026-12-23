import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin, Sparkles } from "lucide-react";
import { fetchRecommendedJobs } from "../../services/jobService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton } from "../../components/ui/Skeleton";

export default function RecommendedJobsPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [hasProfileSkills, setHasProfileSkills] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchRecommendedJobs()
      .then((data) => {
        if (!active) return;
        setJobs(data.results || []);
        setHasProfileSkills(Boolean(data.has_profile_skills));
      })
      .catch((err) => {
        if (active) showToast(extractApiError(err), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-navy-900">
            <Sparkles className="h-6 w-6 text-brand-600" />
            Recommended Roles For You
          </h1>
          <p className="text-sm text-slate-600">
            Ranked automatically from your profile skills, career headline, and location preferences.
          </p>
        </div>
        <Link to="/seeker/profile/edit">
          <Button variant="secondary" size="sm">
            Update Skills &amp; CV
          </Button>
        </Link>
      </div>

      {!loading && !hasProfileSkills && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm text-navy-900">
          Add skills to your{" "}
          <Link to="/seeker/profile/edit" className="font-semibold text-brand-600 underline">
            Job Seeker Profile
          </Link>{" "}
          to unlock personalized skill-match percentages.
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No new recommendations available"
          description="You may have already applied to all matching active vacancies. Browse the full marketplace for more roles."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card key={job.id} hover className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-500">
                    {job.company?.name}
                  </span>
                  <Badge tone={job.match_score >= 60 ? "emerald" : "blue"}>
                    {job.match_score}% Match
                  </Badge>
                </div>

                <Link
                  to={`/jobs/${job.slug}`}
                  className="mt-2 block text-base font-semibold text-navy-900 hover:text-brand-600"
                >
                  {job.title}
                </Link>

                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location} · {job.workplace_type_label}
                </p>

                <p className="mt-3 text-xs font-medium text-brand-700">{job.match_reason}</p>

                {job.matched_skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.matched_skills.map((skill) => (
                      <Badge key={skill} tone="emerald">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <Badge tone="navy">{job.employment_type_label}</Badge>
                <Link
                  to={`/jobs/${job.slug}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  View &amp; Apply
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
