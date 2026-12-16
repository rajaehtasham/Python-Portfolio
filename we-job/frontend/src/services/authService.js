import api from "./api";

export function extractApiError(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
    return data.non_field_errors[0];
  }
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length > 0) return `${firstKey.replace(/_/g, " ")}: ${val[0]}`;
    if (typeof val === "string") return val;
  }
  return fallback;
}

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register/", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login/", payload);
  return data;
}

export async function logoutUser(refresh) {
  const { data } = await api.post("/auth/logout/", { refresh });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/auth/me/");
  return data;
}

export async function verifyEmailToken(uid, token) {
  const { data } = await api.post("/auth/verify-email/", { uid, token });
  return data;
}

export async function resendVerificationEmail() {
  const { data } = await api.post("/auth/resend-verification/");
  return data;
}

export async function requestPasswordReset(email) {
  const { data } = await api.post("/auth/password-reset/", { email });
  return data;
}

export async function confirmPasswordReset(payload) {
  const { data } = await api.post("/auth/password-reset/confirm/", payload);
  return data;
}
