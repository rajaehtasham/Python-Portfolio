import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <Badge tone="navy">About WeJob</Badge>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
        Find Opportunities. Build Your Future.
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        WeJob is a full-stack international job marketplace engineered to give job seekers,
        employers, and platform administrators a transparent, reliable hiring experience.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <Card className="p-6">
          <ShieldCheck className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-semibold text-navy-900">Verified Hiring Standards</h2>
          <p className="mt-2 text-sm text-slate-600">
            Role-based backend permissions, company verification, and moderated job postings protect
            candidates and employers alike.
          </p>
        </Card>
        <Card className="p-6">
          <Sparkles className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-lg font-semibold text-navy-900">Built for Clarity</h2>
          <p className="mt-2 text-sm text-slate-600">
            Structured skill matching, clear salary bands, and live application status tracking keep
            every candidate informed.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">Contact WeJob</h1>
      <p className="mt-2 text-sm text-slate-600">
        Have a question about employer verification or candidate accounts? Send our team a note.
      </p>

      <Card className="mt-8 p-6 sm:p-8">
        {submitted ? (
          <div className="flex flex-col items-center py-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">Message Received</h2>
            <p className="mt-1 text-sm text-slate-600">
              Thank you for reaching out. Our support team will respond shortly.
            </p>
            <Button variant="secondary" className="mt-5" onClick={() => setSubmitted(false)}>
              Send Another Message
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            <Input id="contact-name" label="Full Name" placeholder="Your name" required />
            <Input
              id="contact-email"
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              required
            />
            <div>
              <label htmlFor="contact-msg" className="mb-1.5 block text-sm font-medium text-slate-700">
                Message
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                placeholder="How can we help?"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full">
              Send Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function AuthPhasePreviewPage({ mode = "login" }) {
  const isRegister = mode === "register";
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
          <Lock className="h-6 w-6" />
        </div>
        <Badge tone="blue" className="mt-4">
          Scheduled for Phase 2
        </Badge>
        <h1 className="mt-3 text-2xl font-bold text-navy-900">
          {isRegister ? "Create Your WeJob Account" : "Sign In to WeJob"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The custom Django <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">accounts.User</code>{" "}
          model is active in the database. Full JWT registration, login, email verification, and
          role-based dashboards will be implemented next in Phase 2.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <Link to="/jobs">
            <Button variant="primary" className="w-full">
              Explore Open Roles
            </Button>
          </Link>
          <Link to="/">
            <Button variant="secondary" className="w-full">
              Back to Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
