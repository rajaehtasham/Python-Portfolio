import api from "./api";

export async function applyToJob({ jobId, coverLetter = "", resumeFile = null }) {
  const formData = new FormData();
  formData.append("job_id", String(jobId));
  formData.append("cover_letter", coverLetter);
  if (resumeFile) {
    formData.append("resume", resumeFile);
  }
  const { data } = await api.post("/applications/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function fetchSeekerApplications(params = {}) {
  const { data } = await api.get("/applications/", { params });
  return data;
}

export async function fetchSeekerApplicationDetail(id) {
  const { data } = await api.get(`/applications/${id}/`);
  return data;
}

export async function withdrawApplication(id) {
  const { data } = await api.post(`/applications/${id}/withdraw/`);
  return data;
}

export async function fetchEmployerApplications(params = {}) {
  const { data } = await api.get("/applications/employer/", { params });
  return data;
}

export async function fetchEmployerApplicationDetail(id) {
  const { data } = await api.get(`/applications/employer/${id}/`);
  return data;
}

export async function updateEmployerApplication(id, payload) {
  const { data } = await api.patch(`/applications/employer/${id}/`, payload);
  return data;
}
