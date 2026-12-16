import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Cloud,
  Code2,
  FileCheck2,
  Globe2,
  Landmark,
  MapPin,
  Palette,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { fetchLandingSummary } from "../../services/publicService";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import { JobCardSkeleton, Skeleton } from "../../components/ui/Skeleton";
import JobCard from "../../components/jobs/JobCard";
import JobQuickModal from "../../components/jobs/JobQuickModal";
import CompanyCard from "../../components/companies/CompanyCard";

const CATEGORY_ICONS = {
  Code2,
  Palette,
  BarChart3,
  Cloud,
  ShieldCheck,
  Landmark,
  Briefcase,
};

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: UserCheck,
    title: "Build Your Verified Profile",
    description:
      "Create a structured candidate profile with your skills, experience, portfolio links, and PDF resume.",
  },
  {
    step: "02",
    icon: Search,
    title: "Discover Matched Roles",
    description:
      "Filter global remote, hybrid, and on-site openings by compensation, seniority, and required skills.",
  },
  {
    step: "03",
    icon: Send,
    title: "Apply & Track Every Stage",
    description:
      "Submit tailored applications and follow real-time status updates from review to scheduled interviews.",
  },
];

const CAREER_PILLARS = [
  {
    icon: Globe2,
    title: "Global Remote & Local Hubs",
    description:
      "Explore distributed engineering, product, finance, and operations roles across Europe, North America, MENA, and APAC.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Employers Only",
    description:
      "Every company profile undergoes verification and active moderation so candidates apply with confidence.",
  },
  {
    icon: FileCheck2,
    title: "Transparent Compensation",
    description:
      "Compare salary bands, workplace expectations, and core skill requirements before investing time in an application.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [landingData, setLandingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadLanding() {
      try {
        setLoading(true);
        const data = await fetchLandingSummary();
        if (active) {
          setLandingData(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError("Unable to reach the WeJob API. Start the Django server to load live roles.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadLanding();
    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("q", keyword.trim());
    if (location.trim()) params.set("location", location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ""}`);
  }

  const stats = landingData?.stats || {};
  const categories = landingData?.categories || [];
  const featuredJobs = landingData?.featured_jobs || [];
  const featuredCompanies = landingData?.featured_companies || [];

  return (
    <div>
      {/* 2, 3, 4. Hero Section + Supporting Copy + Prominent Job Search Bar */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="blue" className="mb-5 px-3 py-1">
              Find Opportunities. Build Your Future.
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Find the Job That Moves You Forward.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              WeJob connects ambitious professionals with verified employers worldwide. Search
              transparent roles, showcase your technical portfolio, and track every stage of your
              hiring journey in one place.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-slate-200 bg-white p-2.5 shadow-card-hover sm:p-3"
          >
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Job title, skill, or company"
                  aria-label="Job title, skill, or company"
                  className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-brand-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="relative sm:col-span-4">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, country, or Remote"
                  aria-label="City, country, or Remote"
                  className="w-full rounded-xl border border-transparent bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-brand-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <Button type="submit" variant="primary" size="lg" className="h-full w-full rounded-xl">
                  Search Jobs
                </Button>
              </div>
            </div>
          </form>

          {/* Quick Filters & Live Platform Counts */}
          <div className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-600">Popular searches:</span>
              {["Remote", "Python", "React", "Cybersecurity"].map((term) => (
                <Link
                  key={term}
                  to={`/jobs?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 transition-colors hover:border-navy-100 hover:bg-navy-50 hover:text-navy-800"
                >
                  {term}
                </Link>
              ))}
            </div>

            {!loading && !error && (
              <div className="flex items-center gap-4 font-medium text-slate-600 tabular-nums">
                <span>{stats.active_jobs_count ?? 0} Active Roles</span>
                <span className="text-slate-300">|</span>
                <span>{stats.companies_count ?? 0} Verified Companies</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        </div>
      )}

      {/* 5. Popular Job Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Popular Job Categories
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore active openings organized by discipline and specialization.
            </p>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            All Categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <Card key={idx} className="p-6">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <Skeleton className="mt-4 h-5 w-40" />
                  <Skeleton className="mt-2 h-4 w-full" />
                </Card>
              ))
            : categories.map((cat) => {
                const IconComponent = CATEGORY_ICONS[cat.icon_name] || Briefcase;
                return (
                  <Link key={cat.id} to={`/jobs?category=${encodeURIComponent(cat.slug)}`}>
                    <Card hover className="h-full p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <Badge tone="blue" className="tabular-nums">
                          {cat.jobs_count} {cat.jobs_count === 1 ? "job" : "jobs"}
                        </Badge>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-navy-900">{cat.name}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {cat.description}
                      </p>
                    </Card>
                  </Link>
                );
              })}
        </div>
      </section>

      {/* 6. Featured Jobs */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Featured Opportunities
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Curated roles from verified international employers actively hiring now.
              </p>
            </div>
            <Link to="/jobs">
              <Button variant="secondary" size="sm">
                Browse All Jobs
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => <JobCardSkeleton key={idx} />)
            ) : featuredJobs.length > 0 ? (
              featuredJobs.map((job) => (
                <JobCard key={job.id} job={job} onSelect={setSelectedJob} />
              ))
            ) : (
              <div className="md:col-span-2 lg:col-span-3">
                <EmptyState
                  title="No featured roles published yet"
                  description="Run the seed command or post a vacancy to populate live roles."
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Featured Companies */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Featured Companies Hiring on WeJob
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Verified organizations scaling distributed engineering, product, and security teams.
            </p>
          </div>
          <Link to="/companies">
            <Button variant="secondary" size="sm">
              Explore Companies
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => <JobCardSkeleton key={idx} />)
            : featuredCompanies.map((company) => (
                <CompanyCard key={company.id} company={company} />
              ))}
        </div>
      </section>

      {/* 8. How WeJob Works */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              How WeJob Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              A structured workflow designed to eliminate guesswork for candidates and hiring teams.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="p-7">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-300 tabular-nums">{item.step}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Career Opportunities Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge tone="navy">Career Opportunities</Badge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Built for Long-Term Career Mobility
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Whether you are stepping into your first engineering role or leading global
              infrastructure teams, WeJob gives you clear visibility into skills, pay ranges, and
              hiring progress.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/jobs?workplace_type=remote">
                <Button variant="primary">Explore Remote Roles</Button>
              </Link>
              <Link to="/jobs">
                <Button variant="secondary">View All Openings</Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            {CAREER_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-900">{pillar.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {pillar.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Employer Call-To-Action */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-navy-800 px-6 py-12 text-white shadow-card-hover sm:px-12 lg:flex lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>For Employers &amp; Recruiting Teams</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Hire Verified Global Talent Faster
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-200 sm:text-base">
              Publish structured job vacancies, review candidate resumes, schedule interviews, and
              track pipeline metrics from a single employer workspace.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-500" />
                Skill-aligned applicant filtering
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-500" />
                Verified company badge
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-500" />
                Interview &amp; status workflow
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Link to="/register">
              <Button variant="accent" size="lg">
                <Building2 className="h-4 w-4" />
                Start Hiring
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="outline-white" size="lg">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <JobQuickModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
