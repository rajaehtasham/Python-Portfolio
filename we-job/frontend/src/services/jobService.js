import api from "./api";

export async function fetchJobCategories() {
  const { data } = await api.get("/jobs/categories/");
  return data;
}

export async function fetchJobDetail(slug) {
  const { data } = await api.get(`/jobs/${slug}/`);
  return data;
}

export async function toggleSavedJob(jobId) {
  const { data } = await api.post("/saved-jobs/toggle/", { job_id: jobId });
  return data;
}

export async function fetchSavedJobs(page = 1) {
  const { data } = await api.get("/saved-jobs/", { params: { page } });
  return data;
}

export async function fetchEmployerJobs(params = {}) {
  const { data } = await api.get("/jobs/manage/", { params });
  return data;
}

export async function fetchEmployerJob(id) {
  const { data } = await api.get(`/jobs/manage/${id}/`);
  return data;
}

export async function createEmployerJob(payload) {
  const { data } = await api.post("/jobs/manage/", payload);
  return data;
}

export async function updateEmployerJob(id, payload) {
  const { data } = await api.patch(`/jobs/manage/${id}/`, payload);
  return data;
}

export async function deleteEmployerJob(id) {
  await api.delete(`/jobs/manage/${id}/`);
}

export async function fetchRecommendedJobs() {
  const { data } = await api.get("/jobs/recommended/");
  return data;
}

export async function reportJob(payload) {
  const { data } = await api.post("/applications/reports/", payload);
  return data;
}
