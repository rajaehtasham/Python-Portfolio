import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  addEducation,
  addExperience,
  deleteEducation,
  deleteExperience,
  deleteMyResume,
  fetchMySeekerProfile,
  updateMySeekerProfile,
} from "../../services/profileService";
import { extractApiError } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

export default function SeekerEditProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    headline: "",
    location: "",
    phone: "",
    bio: "",
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    open_to_work: true,
  });
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [currentResume, setCurrentResume] = useState({ url: null, filename: null });

  const [educations, setEducations] = useState([]);
  const [experiences, setExperiences] = useState([]);

  const [newEdu, setNewEdu] = useState({
    institution: "",
    degree: "",
    field_of_study: "",
    start_date: "",
    end_date: "",
    is_current: false,
  });
  const [newExp, setNewExp] = useState({
    company_name: "",
    job_title: "",
    location: "",
    start_date: "",
    end_date: "",
    is_current: false,
    description: "",
  });

  useEffect(() => {
    let active = true;
    fetchMySeekerProfile()
      .then((data) => {
        if (!active) return;
        setForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          headline: data.headline || "",
          location: data.location || "",
          phone: data.phone || "",
          bio: data.bio || "",
          linkedin_url: data.linkedin_url || "",
          github_url: data.github_url || "",
          portfolio_url: data.portfolio_url || "",
          open_to_work: Boolean(data.open_to_work),
        });
        setSkills((data.skills || []).map((s) => s.name));
        setAvatarPreview(data.profile_picture_url || null);
        setCurrentResume({ url: data.resume_url, filename: data.resume_filename });
        setEducations(data.educations || []);
        setExperiences(data.experiences || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function addSkillTag() {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput("");
  }

  function removeSkillTag(name) {
    setSkills((prev) => prev.filter((s) => s !== name));
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => fd.append(key, val));
      fd.append("skill_names", JSON.stringify(skills));
      if (avatarFile) fd.append("profile_picture", avatarFile);
      if (resumeFile) fd.append("resume", resumeFile);

      const updated = await updateMySeekerProfile(fd);
      setAvatarPreview(updated.profile_picture_url || avatarPreview);
      setCurrentResume({ url: updated.resume_url, filename: updated.resume_filename });
      setAvatarFile(null);
      setResumeFile(null);
      await refreshUser();
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(extractApiError(err, "Unable to save profile."), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveResume() {
    try {
      await deleteMyResume();
      setCurrentResume({ url: null, filename: null });
      showToast("Resume removed.", "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleAddExperience(e) {
    e.preventDefault();
    try {
      const created = await addExperience({
        ...newExp,
        end_date: newExp.is_current ? null : newExp.end_date || null,
      });
      setExperiences((prev) => [created, ...prev]);
      setNewExp({
        company_name: "",
        job_title: "",
        location: "",
        start_date: "",
        end_date: "",
        is_current: false,
        description: "",
      });
      showToast("Experience added.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleDeleteExperience(id) {
    try {
      await deleteExperience(id);
      setExperiences((prev) => prev.filter((item) => item.id !== id));
      showToast("Experience removed.", "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleAddEducation(e) {
    e.preventDefault();
    try {
      const created = await addEducation({
        ...newEdu,
        end_date: newEdu.is_current ? null : newEdu.end_date || null,
      });
      setEducations((prev) => [created, ...prev]);
      setNewEdu({
        institution: "",
        degree: "",
        field_of_study: "",
        start_date: "",
        end_date: "",
        is_current: false,
      });
      showToast("Education added.", "success");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  async function handleDeleteEducation(id) {
    try {
      await deleteEducation(id);
      setEducations((prev) => prev.filter((item) => item.id !== id));
      showToast("Education removed.", "info");
    } catch (err) {
      showToast(extractApiError(err), "error");
    }
  }

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading profile editor...</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Edit Profile &amp; Resume</h1>
          <p className="text-sm text-slate-600">
            Keep your skills, portfolio links, and PDF resume up to date for employers.
          </p>
        </div>
        <Link to="/seeker/profile">
          <Button variant="secondary" size="sm">
            View Public Profile
          </Button>
        </Link>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleProfileSave}>
        <Card className="space-y-6 p-6 sm:p-8">
          {/* Avatar + Resume Uploads */}
          <div className="grid gap-6 border-b border-slate-100 pb-6 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Profile Picture (PNG/JPG/WebP, max 2 MB)
              </label>
              <div className="flex items-center gap-4">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Profile preview"
                    className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-navy-50 text-xs font-semibold text-navy-800">
                    Avatar
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{avatarFile ? avatarFile.name : "Choose Image"}</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setAvatarFile(file);
                        setAvatarPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                CV / Resume (PDF only, max 5 MB)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <FileText className="h-3.5 w-3.5 text-brand-600" />
                  <span>{resumeFile ? resumeFile.name : "Upload PDF"}</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  />
                </label>
                {currentResume.url && (
                  <Button type="button" variant="ghost" size="sm" onClick={handleRemoveResume}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    Remove
                  </Button>
                )}
              </div>
              {currentResume.filename && (
                <p className="mt-2 text-xs text-slate-500">
                  Current file:{" "}
                  <a
                    href={currentResume.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {currentResume.filename}
                  </a>
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              required
            />
            <Input
              label="Last Name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              required
            />
          </div>

          <Input
            label="Professional Headline"
            value={form.headline}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            placeholder="e.g., Full-Stack Developer (Django & React)"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="City, Country or Remote"
            />
            <Input
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555 012 3456"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Bio / Summary</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Summarize your technical focus, achievements, and career goals."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          {/* Skills */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Skills</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkillTag();
                  }
                }}
                placeholder="Add a skill (e.g., Python, React, PostgreSQL)"
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-600 focus:outline-none"
              />
              <Button type="button" variant="secondary" size="sm" onClick={addSkillTag}>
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
                      onClick={() => removeSkillTag(skill)}
                      className="ml-1 rounded-full p-0.5 hover:bg-navy-100"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Social Links */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="LinkedIn URL"
              type="url"
              value={form.linkedin_url}
              onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
              placeholder="https://linkedin.com/in/..."
            />
            <Input
              label="GitHub URL"
              type="url"
              value={form.github_url}
              onChange={(e) => setForm({ ...form, github_url: e.target.value })}
              placeholder="https://github.com/..."
            />
            <Input
              label="Portfolio URL"
              type="url"
              value={form.portfolio_url}
              onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
              placeholder="https://yoursite.dev"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.open_to_work}
              onChange={(e) => setForm({ ...form, open_to_work: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-navy-800"
            />
            <span>Actively open to new job opportunities</span>
          </label>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </Card>
      </form>

      {/* Work Experience Section */}
      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-navy-900">Work Experience</h2>
        <form onSubmit={handleAddExperience} className="mt-4 grid gap-3 border-b border-slate-100 pb-6 sm:grid-cols-2">
          <Input
            label="Job Title"
            value={newExp.job_title}
            onChange={(e) => setNewExp({ ...newExp, job_title: e.target.value })}
            required
          />
          <Input
            label="Company Name"
            value={newExp.company_name}
            onChange={(e) => setNewExp({ ...newExp, company_name: e.target.value })}
            required
          />
          <Input
            label="Start Date"
            type="date"
            value={newExp.start_date}
            onChange={(e) => setNewExp({ ...newExp, start_date: e.target.value })}
            required
          />
          <Input
            label="End Date"
            type="date"
            disabled={newExp.is_current}
            value={newExp.end_date}
            onChange={(e) => setNewExp({ ...newExp, end_date: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={newExp.is_current}
              onChange={(e) => setNewExp({ ...newExp, is_current: e.target.checked })}
            />
            I currently work here
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" size="sm">
              <Plus className="h-4 w-4" />
              Add Work Experience
            </Button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-slate-100">
          {experiences.map((exp) => (
            <div key={exp.id} className="flex items-start justify-between py-3">
              <div>
                <p className="text-sm font-semibold text-navy-900">{exp.job_title}</p>
                <p className="text-xs text-slate-600">
                  {exp.company_name} · {exp.start_date} — {exp.is_current ? "Present" : exp.end_date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteExperience(exp.id)}
                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Delete experience"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Education Section */}
      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-navy-900">Education</h2>
        <form onSubmit={handleAddEducation} className="mt-4 grid gap-3 border-b border-slate-100 pb-6 sm:grid-cols-2">
          <Input
            label="Institution"
            value={newEdu.institution}
            onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })}
            required
          />
          <Input
            label="Degree"
            value={newEdu.degree}
            onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })}
            placeholder="e.g., BS Computer Science"
            required
          />
          <Input
            label="Start Date"
            type="date"
            value={newEdu.start_date}
            onChange={(e) => setNewEdu({ ...newEdu, start_date: e.target.value })}
            required
          />
          <Input
            label="End Date"
            type="date"
            disabled={newEdu.is_current}
            value={newEdu.end_date}
            onChange={(e) => setNewEdu({ ...newEdu, end_date: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={newEdu.is_current}
              onChange={(e) => setNewEdu({ ...newEdu, is_current: e.target.checked })}
            />
            Currently enrolled
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" size="sm">
              <Plus className="h-4 w-4" />
              Add Education
            </Button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-slate-100">
          {educations.map((edu) => (
            <div key={edu.id} className="flex items-start justify-between py-3">
              <div>
                <p className="text-sm font-semibold text-navy-900">{edu.degree}</p>
                <p className="text-xs text-slate-600">
                  {edu.institution} · {edu.start_date} — {edu.is_current ? "Present" : edu.end_date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteEducation(edu.id)}
                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Delete education"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
