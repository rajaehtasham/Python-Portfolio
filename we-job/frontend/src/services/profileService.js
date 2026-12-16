import api from "./api";

export async function fetchMySeekerProfile() {
  const { data } = await api.get("/profiles/me/");
  return data;
}

export async function updateMySeekerProfile(formData) {
  const { data } = await api.patch("/profiles/me/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function deleteMyResume() {
  const { data } = await api.delete("/profiles/me/resume/");
  return data;
}

export async function addEducation(payload) {
  const { data } = await api.post("/profiles/me/education/", payload);
  return data;
}

export async function deleteEducation(id) {
  await api.delete(`/profiles/me/education/${id}/`);
}

export async function addExperience(payload) {
  const { data } = await api.post("/profiles/me/experience/", payload);
  return data;
}

export async function deleteExperience(id) {
  await api.delete(`/profiles/me/experience/${id}/`);
}

export async function changeUserPassword(payload) {
  const { data } = await api.post("/auth/change-password/", payload);
  return data;
}
