import api from "./api";

export async function fetchAdminAnalytics() {
  const { data } = await api.get("/admin/analytics/");
  return data;
}

export async function fetchAdminUsers(params = {}) {
  const { data } = await api.get("/admin/users/", { params });
  return data;
}

export async function updateAdminUser(id, payload) {
  const { data } = await api.patch(`/admin/users/${id}/`, payload);
  return data;
}

export async function fetchAdminCompanies(params = {}) {
  const { data } = await api.get("/admin/companies/", { params });
  return data;
}

export async function updateAdminCompany(id, payload) {
  const { data } = await api.patch(`/admin/companies/${id}/`, payload);
  return data;
}

export async function fetchAdminJobs(params = {}) {
  const { data } = await api.get("/admin/jobs/", { params });
  return data;
}

export async function updateAdminJob(id, payload) {
  const { data } = await api.patch(`/admin/jobs/${id}/`, payload);
  return data;
}

export async function fetchAdminReports(params = {}) {
  const { data } = await api.get("/admin/reports/", { params });
  return data;
}

export async function updateAdminReport(id, payload) {
  const { data } = await api.patch(`/admin/reports/${id}/`, payload);
  return data;
}
