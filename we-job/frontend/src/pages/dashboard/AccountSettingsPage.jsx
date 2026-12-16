import React, { useState } from "react";
import { Lock, Mail } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError, resendVerificationEmail } from "../../services/authService";
import { changeUserPassword } from "../../services/profileService";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function AccountSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await changeUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(res.detail || "Password updated.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleResend() {
    try {
      const res = await resendVerificationEmail();
      showToast(res.detail || "Verification link sent.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Account Settings</h1>
        <p className="text-sm text-slate-600">Manage your email verification and password security.</p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-navy-800" />
            <div>
              <p className="text-sm font-semibold text-navy-900">{user?.email}</p>
              <p className="text-xs text-slate-500">Account login identifier</p>
            </div>
          </div>
          {user?.is_email_verified ? (
            <Badge tone="emerald">Email Verified</Badge>
          ) : (
            <Button variant="secondary" size="sm" onClick={handleResend}>
              Verify Email
            </Button>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-navy-900">Change Password</h2>
        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
          <Input
            label="Current Password"
            type="password"
            icon={Lock}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New Password"
            type="password"
            icon={Lock}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            icon={Lock}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
