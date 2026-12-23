import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, X } from "lucide-react";
import {
  createEmployerJob,
  fetchEmployerJob,
  fetchJobCategories,
  updateEmployerJob,
} from "../../services/jobService";
import { fetchMyCompany } from "../../services/companyService";
import { extractApiError } from "../../services/authService";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

export default function CreateJobPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [hasCompany, setHasCompany] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]);

  const [form, setForm] = useState({
    title: "",
    category_id: "",
    description: "",
    responsibilities: "",
    requirements: "",
    employment_type: "full_time",
    workplace_type: "remote",
    experience_level: "mid",
    location: "",
    min_salary: "",
    max_salary: "",
    salary_currency: "USD",
    vacancies: 1,
    application_deadline: "",
    status: "active",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, companyRes] = await Promise.all([fetchJobCategories(), fetchMyCompany()]);
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : cats.results || []);
        setHasCompany(Boolean(companyRes.company));

        if (isEdit) {
          const job = await fetchEmployerJob(id);
          if (!active) return;
          setForm({
            title: job.title || "",
            category_id: job.category?.id ? String(job.category.id) : "",
            description: job.description || "",
            responsibilities: job.responsibilities || "",
            requirements: job.requirements || "",
            employment_type: job.employment_type || "full_time",
            workplace_type: job.workplace_type || "remote",
            experience_level: job.experience_level || "mid",
            location: job.location || "",
            min_salary: job.min_salary ?? "",
            max_salary: job.max_salary ?? "",
            salary_currency: job.salary_currency || "USD",
            vacancies: job.vacancies ?? 1,
            application_deadline: job.application_deadline || "",
            status: job.status || "active",
          });
          setSkills((job.required_skills || []).map((s) => s.name));
        }
      } catch (err) {
        showToast(extractApiError(err), "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit, showToast]);

  function addSkill() {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        min_salary: form.min_salary === "" ? null : Number(form.min_salary),
        max_salary: form.max_salary === "" ? null : Number(form.max_salary),
        vacancies: Number(form.vacancies) || 1,
        application_deadline: form.application_deadline || null,
        skill_names: skills,
      };
      if (isEdit) {
        await updateEmployerJob(id, payload);
        showToast("Job posting updated.", "success");
      } else {
        await createEmployerJob(payload);
        showToast("Job vacancy published.", "success");
      }
      navigate("/employer/jobs");
    } catch (err) {
      showToast(extractApiError(err, "Unable to save job posting."), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading job form...</div>;

  if (!hasCompany && !isEdit) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-8 text-center">
          <h1 className="text-xl font-bold text-navy-900">Complete Your Company Profile First</h1>
          <p className="mt-2 text-sm text-slate-600">
            Candidates see your company name, location, and industry on every job listing. Set up
            your company profile before posting a vacancy.
          </p>
          <Link to="/employer/company" className="mt-5 inline-block">
            <Button variant="primary">Create Company Profile</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            to="/employer/jobs"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Manage Jobs
          </Link>
          <h1 className="text-2xl font-bold text-navy-900">
            {isEdit ? "Edit Job Posting" : "Post a New Job Vacancy"}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="space-y-5 p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Job Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Senior Python / Django Engineer"
              required
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Employment Type
              </label>
              <select
                value={form.employment_type}
                onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Workplace Type
              </label>
              <select
                value={form.workplace_type}
                onChange={(e) => setForm({ ...form, workplace_type: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="on_site">On-site</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Experience Level
              </label>
              <select
                value={form.experience_level}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="entry">Entry-level</option>
                <option value="junior">Junior</option>
                <option value="mid">Mid-level</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Remote (EMEA) or London, UK"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Vacancies"
                type="number"
                min="1"
                value={form.vacancies}
                onChange={(e) => setForm({ ...form, vacancies: e.target.value })}
                required
              />
              <Input
                label="Deadline"
                type="date"
                value={form.application_deadline}
                onChange={(e) => setForm({ ...form, application_deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Minimum Salary"
              type="number"
              min="0"
              value={form.min_salary}
              onChange={(e) => setForm({ ...form, min_salary: e.target.value })}
              placeholder="90000"
            />
            <Input
              label="Maximum Salary"
              type="number"
              min="0"
              value={form.max_salary}
              onChange={(e) => setForm({ ...form, max_salary: e.target.value })}
              placeholder="130000"
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Currency</label>
              <select
                value={form.salary_currency}
                onChange={(e) => setForm({ ...form, salary_currency: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="CAD">CAD</option>
                <option value="PKR">PKR</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Job Description *
            </label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the team mission, core problems, and impact of this role."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Responsibilities
              </label>
              <textarea
                rows={4}
                value={form.responsibilities}
                onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
                placeholder="Key day-to-day deliverables and ownership."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Requirements
              </label>
              <textarea
                rows={4}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                placeholder="Must-have technical background and experience."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Required Skills
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill (e.g., Python, PostgreSQL, React)"
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none"
              />
              <Button type="button" variant="secondary" size="sm" onClick={addSkill}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            {skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <Badge key={skill} tone="navy" className="pr-1.5">
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((s) => s !== skill))}
                      className="ml-1 rounded-full p-0.5 hover:bg-navy-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-slate-700">Status:</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
              >
                <option value="active">Active (Published)</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : isEdit ? "Update Job" : "Publish Job"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
