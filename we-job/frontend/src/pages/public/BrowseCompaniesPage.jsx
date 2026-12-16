import React, { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { fetchPublicCompanies } from "../../services/publicService";
import CompanyCard from "../../components/companies/CompanyCard";
import EmptyState from "../../components/ui/EmptyState";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { JobCardSkeleton } from "../../components/ui/Skeleton";

export default function BrowseCompaniesPage() {
  const [search, setSearch] = useState("");
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadCompanies(query = "") {
    try {
      setLoading(true);
      const data = await fetchPublicCompanies(query ? { search: query } : {});
      setCompanies(data.results || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    loadCompanies(search.trim());
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">Hiring Companies</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Verified employers building distributed and on-site teams on WeJob.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full gap-2 sm:w-auto">
          <Input
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or industry"
            className="w-full sm:w-72"
          />
          <Button type="submit" variant="primary">
            Search
          </Button>
        </form>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => <JobCardSkeleton key={idx} />)
        ) : companies.length > 0 ? (
          companies.map((company) => <CompanyCard key={company.id} company={company} />)
        ) : (
          <div className="md:col-span-2 lg:col-span-3">
            <EmptyState
              title="No companies matched"
              description="Clear your search query to view all active employers."
              actionLabel="Reset Search"
              onAction={() => {
                setSearch("");
                loadCompanies("");
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
