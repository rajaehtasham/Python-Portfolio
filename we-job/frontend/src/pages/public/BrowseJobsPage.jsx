import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, Search, SlidersHorizontal } from "lucide-react";
import { fetchPublicJobs } from "../../services/publicService";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton } from "../../components/ui/Skeleton";
import JobCard from "../../components/jobs/JobCard";
import JobQuickModal from "../../components/jobs/JobQuickModal";

export default function BrowseJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [workplaceType, setWorkplaceType] = useState(searchParams.get("workplace_type") || "");
  const [employmentType, setEmploymentType] = useState(searchParams.get("employment_type") || "");
  const category = searchParams.get("category") || "";

  const [jobs, setJobs] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadJobs() {
      try {
        setLoading(true);
        const data = await fetchPublicJobs({
          q: searchParams.get("q") || "",
          location: searchParams.get("location") || "",
          category: searchParams.get("category") || "",
          workplace_type: searchParams.get("workplace_type") || "",
          employment_type: searchParams.get("employment_type") || "",
        });
        if (active) {
          setJobs(data.results || []);
          setCount(data.count ?? (data.results ? data.results.length : 0));
          setError("");
        }
      } catch (err) {
        if (active) setError("Could not load jobs from the API.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadJobs();
    return () => {
      active = false;
    };
  }, [searchParams]);

  function applyFilters(e) {
    e.preventDefault();
    const next = {};
    if (q.trim()) next.q = q.trim();
    if (location.trim()) next.location = location.trim();
    if (workplaceType) next.workplace_type = workplaceType;
    if (employmentType) next.employment_type = employmentType;
    if (category) next.category = category;
    setSearchParams(next);
  }

  function resetFilters() {
    setQ("");
    setLocation("");
    setWorkplaceType("");
    setEmploymentType("");
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900">Browse Open Roles</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {loading ? "Loading active opportunities..." : `${count} active opportunities found`}
        </p>
      </div>

      <Card className="mb-8 p-4 sm:p-5">
        <form onSubmit={applyFilters} className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Title, skill, or company"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="relative md:col-span-3">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={workplaceType}
              onChange={(e) => setWorkplaceType(e.target.value)}
              aria-label="Workplace type"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Workplaces</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="on_site">On-site</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              aria-label="Employment type"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Types</option>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
              <option value="freelance">Freelance</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <Button type="submit" variant="primary" className="w-full">
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Card>

      {error && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <JobCardSkeleton key={idx} />
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} onSelect={setSelectedJob} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No jobs match your current filters"
          description="Try broadening your keyword or resetting workplace and employment filters."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      )}

      <JobQuickModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
