import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const tokenStorage = {
  getAccess() {
    try {
      return window.localStorage?.getItem('wassup_access_token') || null;
    } catch {
      return null;
    }
  },
  getRefresh() {
    try {
      return window.localStorage?.getItem('wassup_refresh_token') || null;
    } catch {
      return null;
    }
  },
  setTokens(access, refresh) {
    try {
      if (access) window.localStorage?.setItem('wassup_access_token', access);
      if (refresh) window.localStorage?.setItem('wassup_refresh_token', refresh);
    } catch {
      // ignore storage errors
    }
  },
  clear() {
    try {
      window.localStorage?.removeItem('wassup_access_token');
      window.localStorage?.removeItem('wassup_refresh_token');
    } catch {
      // ignore storage errors
    }
  },
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?.url?.includes('/accounts/login/') &&
      !originalRequest?.url?.includes('/accounts/register/') &&
      !originalRequest?.url?.includes('/accounts/token/refresh/')
    ) {
      const refresh = tokenStorage.getRefresh();
      if (!refresh) {
        tokenStorage.clear();
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}/accounts/token/refresh/`, { refresh })
            .then((res) => {
              const { access, refresh: nextRefresh } = res.data;
              tokenStorage.setTokens(access, nextRefresh || refresh);
              return access;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const newAccess = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('wassup:auth-expired'));
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data.detail === 'string') return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length > 0) return String(val[0]);
    if (typeof val === 'string') return val;
  }
  return fallback;
}

export default apiClient;
