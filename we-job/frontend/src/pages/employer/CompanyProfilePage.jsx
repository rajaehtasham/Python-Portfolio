import React, { useEffect, useState } from "react";
import { BadgeCheck, Building2, Save, Upload } from "lucide-react";
import { fetchMyCompany, saveMyCompany } from "../../services/companyService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

export default function CompanyProfilePage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    industry: "",
    company_size: "",
    website: "",
    location: "",
    description: "",
    employer_job_title: "",
    employer_phone: "",
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  useEffect(() => {
    let active = true;
    fetchMyCompany()
      .then((data) => {
        if (!active) return;
        const comp = data.company || {};
        setIsVerified(Boolean(comp.is_verified));
        setLogoPreview(comp.logo_url || null);
        setForm({
          name: comp.name || "",
          tagline: comp.tagline || "",
          industry: comp.industry || "",
          company_size: comp.company_size || "",
          website: comp.website || "",
          location: comp.location || "",
          description: comp.description || "",
          employer_job_title: data.employer_job_title || "",
          employer_phone: data.employer_phone || "",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (logoFile) fd.append("logo", logoFile);
      const updated = await saveMyCompany(fd);
      setLogoPreview(updated.company?.logo_url || logoPreview);
      setLogoFile(null);
      setIsVerified(Boolean(updated.company?.is_verified));
      showToast("Company profile saved.", "success");
    } catch (err) {
      showToast(extractApiError(err, "Unable to save company profile."), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading company profile...</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Company Profile</h1>
          <p className="text-sm text-slate-600">
            Present your organization and brand to candidates browsing WeJob.
          </p>
        </div>
        {isVerified ? (
          <Badge tone="emerald">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified Company
          </Badge>
        ) : (
          <Badge tone="amber">Pending Admin Verification</Badge>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="space-y-5 p-6 sm:p-8">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Company Logo (PNG/JPG/WebP, max 2 MB)
            </label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Company logo"
                  className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                  <Building2 className="h-7 w-7" />
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>{logoFile ? logoFile.name : "Upload Logo"}</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setLogoFile(file);
                      setLogoPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Company Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="Industry"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="e.g., Financial Technology"
              required
            />
          </div>

          <Input
            label="Tagline"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            placeholder="One-sentence overview of your company mission"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Headquarters / Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., London, United Kingdom"
              required
            />
            <Input
              label="Company Size"
              value={form.company_size}
              onChange={(e) => setForm({ ...form, company_size: e.target.value })}
              placeholder="e.g., 50-200 employees"
            />
          </div>

          <Input
            label="Website URL"
            type="url"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            placeholder="https://company.com"
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Company Description
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Tell candidates about your products, engineering culture, and benefits."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <Input
              label="Your Recruiter / Hiring Title"
              value={form.employer_job_title}
              onChange={(e) => setForm({ ...form, employer_job_title: e.target.value })}
              placeholder="e.g., Talent Acquisition Lead"
            />
            <Input
              label="Recruiter Phone"
              value={form.employer_phone}
              onChange={(e) => setForm({ ...form, employer_phone: e.target.value })}
              placeholder="+44 20 7946 0000"
            />
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Company Profile"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
