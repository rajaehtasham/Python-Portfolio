import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, Globe } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
                <Briefcase className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold tracking-tight">WeJob</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Find Opportunities. Build Your Future. Connecting ambitious professionals with verified global employers.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Globe className="h-3.5 w-3.5 text-brand-500" />
              <span>Global Remote &amp; On-site Marketplace</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">For Candidates</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/jobs" className="hover:text-white transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-white transition-colors">
                  Explore Companies
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create Seeker Profile
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">For Employers</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Post a Vacancy
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-white transition-colors">
                  Verified Company Profiles
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Employer Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About WeJob
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <a
                  href="/api/docs/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  API Documentation
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} WeJob. Built with Django REST Framework &amp; React.</p>
          <p>Phase 1 Foundation &middot; Production-Oriented Architecture</p>
        </div>
      </div>
    </footer>
  );
}
