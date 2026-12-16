import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  ExternalLink,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  MapPin,
  Pencil,
  Phone,
} from "lucide-react";
import { fetchMySeekerProfile } from "../../services/profileService";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";

export default function SeekerProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchMySeekerProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!profile) return null;

  const initials = (profile.full_name || "WJ")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {profile.profile_picture_url ? (
              <img
                src={profile.profile_picture_url}
                alt={profile.full_name}
                className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-navy-800 text-xl font-bold text-white">
                {initials}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-navy-900">{profile.full_name}</h1>
                {profile.open_to_work && <Badge tone="emerald">Open to Work</Badge>}
              </div>
              <p className="mt-1 text-base font-medium text-slate-700">
                {profile.headline || "Add a professional headline to stand out to employers"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                )}
                {profile.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link to="/seeker/profile/edit">
            <Button variant="primary" size="sm">
              <Pencil className="h-4 w-4" />
              Edit Profile
            </Button>
          </Link>
        </div>

        {profile.bio && (
          <p className="mt-6 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">
            {profile.bio}
          </p>
        )}

        {/* Resume + Social Links */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {profile.resume_url ? (
            <a
              href={profile.resume_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
            >
              <FileText className="h-4 w-4" />
              {profile.resume_filename || "View PDF Resume"}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link
              to="/seeker/profile/edit"
              className="text-xs font-medium text-amber-700 hover:underline"
            >
              No PDF resume uploaded yet &rarr; Upload CV
            </Link>
          )}

          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Linkedin className="h-3.5 w-3.5 text-brand-600" />
              LinkedIn
            </a>
          )}
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>
          )}
          {profile.portfolio_url && (
            <a
              href={profile.portfolio_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-3.5 w-3.5 text-brand-600" />
              Portfolio
            </a>
          )}
        </div>
      </Card>

      {/* Skills */}
      <Card className="p-6">
        <h2 className="text-base font-semibold text-navy-900">Skills</h2>
        {profile.skills?.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <Badge key={skill.id} tone="navy">
                {skill.name}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            No skills added yet. Add skills to receive better job matches.
          </p>
        )}
      </Card>

      {/* Work Experience */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-semibold text-navy-900">Work Experience</h2>
        </div>
        {profile.experiences?.length > 0 ? (
          <div className="mt-4 divide-y divide-slate-100">
            {profile.experiences.map((exp) => (
              <div key={exp.id} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-sm font-semibold text-navy-900">{exp.job_title}</h3>
                <p className="text-sm text-slate-600">
                  {exp.company_name}
                  {exp.location ? ` · ${exp.location}` : ""}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {exp.start_date} — {exp.is_current ? "Present" : exp.end_date || ""}
                </p>
                {exp.description && (
                  <p className="mt-2 text-sm text-slate-600">{exp.description}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No work experience entries yet.</p>
        )}
      </Card>

      {/* Education */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-navy-800" />
          <h2 className="text-base font-semibold text-navy-900">Education</h2>
        </div>
        {profile.educations?.length > 0 ? (
          <div className="mt-4 divide-y divide-slate-100">
            {profile.educations.map((edu) => (
              <div key={edu.id} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-sm font-semibold text-navy-900">
                  {edu.degree}
                  {edu.field_of_study ? ` in ${edu.field_of_study}` : ""}
                </h3>
                <p className="text-sm text-slate-600">{edu.institution}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {edu.start_date} — {edu.is_current ? "Present" : edu.end_date || ""}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No education entries yet.</p>
        )}
      </Card>
    </div>
  );
}
