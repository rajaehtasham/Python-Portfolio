import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { fetchPublicJobs } from "../../services/publicService";
import { fetchJobCategories } from "../../services/jobService";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton } from "../../components/ui/Skeleton";
import JobCard from "../../components/jobs/JobCard";

export default function BrowseJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [workplaceType, setWorkplaceType] = useState(searchParams.get("workplace_type") || "");
  const [employmentType, setEmploymentType] = useState(searchParams.get("employment_type") || "");
  const [experienceLevel, setExperienceLevel] = useState(
    searchParams.get("experience_level") || ""
  );
  const [minSalary, setMinSalary] = useState(searchParams.get("min_salary") || "");
  const [ordering, setOrdering] = useState(searchParams.get("ordering") || "-published_at");
  const currentPage = Number(searchParams.get("page") || 1);

  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchJobCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : data.results || []))
      .catch(() => {});
  }, []);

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
          experience_level: searchParams.get("experience_level") || "",
          min_salary: searchParams.get("min_salary") || "",
          ordering: searchParams.get("ordering") || "-published_at",
          page: searchParams.get("page") || 1,
        });
        if (active) {
          setJobs(data.results || []);
          setCount(data.count ?? (data.results ? data.results.length : 0));
          setHasNext(Boolean(data.next));
          setHasPrev(Boolean(data.previous));
          setError("");
        }
      } catch {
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

  function applyFilters(e, pageOverride = 1) {
    if (e) e.preventDefault();
    const next = {};
    if (q.trim()) next.q = q.trim();
    if (location.trim()) next.location = location.trim();
    if (category) next.category = category;
    if (workplaceType) next.workplace_type = workplaceType;
    if (employmentType) next.employment_type = employmentType;
    if (experienceLevel) next.experience_level = experienceLevel;
    if (minSalary) next.min_salary = minSalary;
    if (ordering && ordering !== "-published_at") next.ordering = ordering;
    if (pageOverride > 1) next.page = String(pageOverride);
    setSearchParams(next);
  }

  function resetFilters() {
    setQ("");
    setLocation("");
    setCategory("");
    setWorkplaceType("");
    setEmploymentType("");
    setExperienceLevel("");
    setMinSalary("");
    setOrdering("-published_at");
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">Browse Open Roles</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {loading ? "Loading active opportunities..." : `${count} active opportunities found`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="job-sort" className="text-xs font-medium text-slate-500">
            Sort by:
          </label>
          <select
            id="job-sort"
            value={ordering}
            onChange={(e) => {
              const val = e.target.value;
              setOrdering(val);
              const next = Object.fromEntries(searchParams.entries());
              next.ordering = val;
              delete next.page;
              setSearchParams(next);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-600 focus:outline-none"
          >
            <option value="-published_at">Newest First</option>
            <option value="-min_salary">Highest Salary</option>
            <option value="min_salary">Lowest Salary</option>
          </select>
        </div>
      </div>

      <Card className="mb-8 p-4 sm:p-5">
        <form onSubmit={(e) => applyFilters(e, 1)} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Job title, skill, or company"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div className="relative md:col-span-4">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, country, or Remote"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 flex gap-2">
              <Button type="submit" variant="primary" className="flex-1">
                <SlidersHorizontal className="h-4 w-4" />
                Filter Jobs
              </Button>
              <Button type="button" variant="secondary" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={workplaceType}
              onChange={(e) => setWorkplaceType(e.target.value)}
              aria-label="Workplace type"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Workplaces</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="on_site">On-site</option>
            </select>

            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              aria-label="Employment type"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
            >
              <option value="">All Job Types</option>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
              <option value="freelance">Freelance</option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                aria-label="Experience level"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
              >
                <option value="">All Levels</option>
                <option value="entry">Entry</option>
                <option value="junior">Junior</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </select>

              <input
                type="number"
                min="0"
                step="5000"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                placeholder="Min $"
                aria-label="Minimum salary"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
              />
            </div>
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
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>

          {(hasPrev || hasNext) && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={!hasPrev}
                onClick={() => applyFilters(null, currentPage - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm font-medium text-slate-600 tabular-nums">
                Page {currentPage}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={!hasNext}
                onClick={() => applyFilters(null, currentPage + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No jobs match your current filters"
          description="Try broadening your keyword or resetting workplace and employment filters."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      )}
    </div>
  );
}
