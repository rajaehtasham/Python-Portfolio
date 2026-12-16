import api from "./api";

export async function fetchCompanyDetail(slug) {
  const { data } = await api.get(`/companies/${slug}/`);
  return data;
}

export async function fetchMyCompany() {
  const { data } = await api.get("/companies/me/");
  return data;
}

export async function saveMyCompany(formData) {
  const { data } = await api.patch("/companies/me/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
