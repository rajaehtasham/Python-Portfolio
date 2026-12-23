import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2 } from "lucide-react";
import { fetchSavedJobs, toggleSavedJob } from "../../services/jobService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton } from "../../components/ui/Skeleton";

export default function SavedJobsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchSavedJobs()
      .then((data) => {
        if (active) setItems(data.results || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleUnsave(jobId) {
    await toggleSavedJob(jobId);
    setItems((prev) => prev.filter((item) => item.job.id !== jobId));
    showToast("Removed from saved jobs.", "info");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Saved Jobs</h1>
        <p className="text-sm text-slate-600">Roles you bookmarked to review and apply to later.</p>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map(({ id, job }) => (
            <Card key={id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{job.company?.name}</p>
                    <Link
                      to={`/jobs/${job.slug}`}
                      className="mt-0.5 block text-base font-semibold text-navy-900 hover:text-brand-600"
                    >
                      {job.title}
                    </Link>
                  </div>
                  <Bookmark className="h-4 w-4 shrink-0 fill-brand-600 text-brand-600" />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="blue">{job.workplace_type_label}</Badge>
                  <Badge tone="navy">{job.employment_type_label}</Badge>
                  <Badge tone="slate">{job.location}</Badge>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <Link to={`/jobs/${job.slug}`}>
                  <Button variant="primary" size="sm">
                    View Details
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={() => handleUnsave(job.id)}>
                  <Trash2 className="h-4 w-4 text-rose-600" />
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Browse open roles and click the bookmark icon to keep track of opportunities."
        />
      )}
    </div>
  );
}
