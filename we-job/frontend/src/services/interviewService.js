import api from "./api";

export async function fetchInterviews(params = {}) {
  const { data } = await api.get("/applications/interviews/", { params });
  return data;
}

export async function scheduleInterview(payload) {
  const { data } = await api.post("/applications/interviews/", payload);
  return data;
}

export async function updateInterview(id, payload) {
  const { data } = await api.patch(`/applications/interviews/${id}/`, payload);
  return data;
}
