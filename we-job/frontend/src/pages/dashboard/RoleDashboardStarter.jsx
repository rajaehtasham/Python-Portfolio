import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Building2, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError, resendVerificationEmail } from "../../services/authService";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";

const ROLE_META = {
  job_seeker: {
    title: "Job Seeker Workspace",
    subtitle: "Manage your career profile, saved roles, and job applications.",
    icon: Briefcase,
    badge: "Job Seeker",
  },
  employer: {
    title: "Employer Workspace",
    subtitle: "Manage your company profile, open vacancies, and candidate pipeline.",
    icon: Building2,
    badge: "Employer",
  },
  admin: {
    title: "Administrator Console",
    subtitle: "Oversee platform users, company verification, and job moderation.",
    icon: ShieldCheck,
    badge: "Administrator",
  },
};

export default function RoleDashboardStarter() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);

  if (!user) return null;
  const meta = ROLE_META[user.role] || ROLE_META.job_seeker;
  const Icon = meta.icon;

  async function handleResend() {
    setSending(true);
    try {
      const res = await resendVerificationEmail();
      showToast(res.detail || "Verification email sent.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {!user.is_email_verified && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-sm text-amber-900">
            <Mail className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              Your email (<strong>{user.email}</strong>) is not verified yet. Check your inbox or
              Django console output for the verification link.
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={handleResend} disabled={sending}>
            {sending ? "Sending..." : "Resend Verification"}
          </Button>
        </div>
      )}

      <Card className="p-7 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-800 text-white">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-900">{meta.title}</h1>
                <Badge tone="blue">{meta.badge}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Signed in as <strong>{user.full_name}</strong> ({user.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user.is_email_verified && (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </Badge>
            )}
            <Button variant="secondary" size="sm" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-600">{meta.subtitle}</p>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
          {user.role === "job_seeker" && (
            <>
              <Link to="/seeker/profile">
                <Button variant="primary" size="sm">
                  View My Profile
                </Button>
              </Link>
              <Link to="/seeker/profile/edit">
                <Button variant="secondary" size="sm">
                  Edit Profile &amp; Upload CV
                </Button>
              </Link>
            </>
          )}
          {user.role === "employer" && (
            <Link to="/employer/company">
              <Button variant="primary" size="sm">
                Manage Company Profile
              </Button>
            </Link>
          )}
          <Link to="/jobs">
            <Button variant="secondary" size="sm">
              Browse Open Jobs
            </Button>
          </Link>
          <Link to="/companies">
            <Button variant="secondary" size="sm">
              View Hiring Companies
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
