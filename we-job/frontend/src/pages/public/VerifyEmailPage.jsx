import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { extractApiError, verifyEmailToken } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!uid || !token) {
        if (active) {
          setStatus("error");
          setMessage("Missing verification parameters.");
        }
        return;
      }
      try {
        const res = await verifyEmailToken(uid, token);
        await refreshUser();
        if (active) {
          setStatus("success");
          setMessage(res.detail || "Your email address has been verified.");
        }
      } catch (err) {
        if (active) {
          setStatus("error");
          setMessage(extractApiError(err, "This verification link is invalid or expired."));
        }
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [uid, token, refreshUser]);

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card className="p-8 text-center">
        {status === "verifying" && (
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-navy-800" />
        )}
        {status === "success" && <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />}
        {status === "error" && <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />}

        <h1 className="mt-4 text-xl font-bold text-navy-900">
          {status === "success"
            ? "Email Verified"
            : status === "error"
            ? "Verification Failed"
            : "Verifying Email"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>

        <div className="mt-6">
          <Link to="/login">
            <Button variant="primary" className="w-full">
              Continue to Sign In
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
