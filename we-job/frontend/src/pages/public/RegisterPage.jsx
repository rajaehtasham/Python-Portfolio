import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Briefcase, Building2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { getDashboardPathForRole } from "../../context/AuthContext";
import { extractApiError } from "../../services/authService";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [role, setRole] = useState("job_seeker");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password !== passwordConfirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await register({
        role,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
      });
      showToast("Account created! Check your email for the verification link.", "success");
      navigate(getDashboardPathForRole(data.user.role), { replace: true });
    } catch (err) {
      const message = extractApiError(err, "Unable to create account.");
      setError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Card className="p-7 sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Create Your WeJob Account</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose your account type to get started on WeJob.
          </p>
        </div>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account role">
          <button
            type="button"
            onClick={() => setRole("job_seeker")}
            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
              role === "job_seeker"
                ? "border-navy-800 bg-navy-50/70 ring-1 ring-navy-800"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <Briefcase
              className={`h-5 w-5 ${role === "job_seeker" ? "text-navy-800" : "text-slate-400"}`}
            />
            <span className="mt-2 text-sm font-semibold text-navy-900">Job Seeker</span>
            <span className="mt-0.5 text-xs text-slate-500">Find roles &amp; track applications</span>
          </button>

          <button
            type="button"
            onClick={() => setRole("employer")}
            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
              role === "employer"
                ? "border-navy-800 bg-navy-50/70 ring-1 ring-navy-800"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <Building2
              className={`h-5 w-5 ${role === "employer" ? "text-navy-800" : "text-slate-400"}`}
            />
            <span className="mt-2 text-sm font-semibold text-navy-900">Employer</span>
            <span className="mt-0.5 text-xs text-slate-500">Post jobs &amp; hire talent</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="reg-first-name"
              label="First Name"
              icon={User}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Amina"
              required
            />
            <Input
              id="reg-last-name"
              label="Last Name"
              icon={User}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Khan"
              required
            />
          </div>

          <Input
            id="reg-email"
            label="Work or Personal Email"
            type="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Input
            id="reg-password-confirm"
            label="Confirm Password"
            type={showPassword ? "text" : "password"}
            icon={Lock}
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            required
          />

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
