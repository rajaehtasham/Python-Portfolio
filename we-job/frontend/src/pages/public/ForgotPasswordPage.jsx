import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { extractApiError, requestPasswordReset } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
      showToast("Reset instructions sent if the account exists.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card className="p-7 sm:p-8">
        {sent ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="mt-3 text-xl font-bold text-navy-900">Check Your Inbox</h1>
            <p className="mt-2 text-sm text-slate-600">
              If an active account exists for <strong>{email}</strong>, we have sent a password
              reset link. (In local development, check the Django server console output.)
            </p>
            <Link to="/login" className="mt-6 block">
              <Button variant="primary" className="w-full">
                Return to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight text-navy-900">Reset Password</h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter your registered email and we will send you a password reset link.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                id="reset-email"
                label="Email Address"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting ? "Sending Link..." : "Send Reset Link"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-600">
              Remembered your password?{" "}
              <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
                Sign in
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
