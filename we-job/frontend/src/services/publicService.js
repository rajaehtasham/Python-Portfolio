import api from "./api";

export async function fetchHealth() {
  const { data } = await api.get("/health/");
  return data;
}

export async function fetchLandingSummary() {
  const { data } = await api.get("/public/landing/");
  return data;
}

export async function fetchPublicJobs(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  );
  const { data } = await api.get("/jobs/", { params: cleanParams });
  return data;
}

export async function fetchPublicCompanies(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  );
  const { data } = await api.get("/companies/", { params: cleanParams });
  return data;
}
