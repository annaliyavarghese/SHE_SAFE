
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://shesafe-backend-4c9z.onrender.com/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getStoredTokens() {
  try {
    const raw = localStorage.getItem("shesafe_tokens");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens) {
  if (tokens) {
    localStorage.setItem("shesafe_tokens", JSON.stringify(tokens));
  } else {
    localStorage.removeItem("shesafe_tokens");
  }
}

export function extractErrorMessage(
  err,
  fallback = "Something went wrong. Please try again."
) {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (data.message) return data.message;

  if (
    Array.isArray(data.non_field_errors) &&
    data.non_field_errors.length > 0
  ) {
    return data.non_field_errors[0];
  }

  const firstKey = Object.keys(data)[0];

  if (firstKey) {
    const val = data[firstKey];

    if (Array.isArray(val) && val.length > 0) {
      return `${firstKey}: ${val[0]}`;
    }

    if (typeof val === "string") {
      return `${firstKey}: ${val}`;
    }
  }

  return fallback;
}

api.interceptors.request.use(
  (config) => {
    const tokens = getStoredTokens();

    if (tokens?.access) {
      config.headers.Authorization = `Bearer ${tokens.access}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });

  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login/") &&
      !originalRequest.url?.includes("/auth/register/") &&
      !originalRequest.url?.includes("/auth/token/refresh/")
    ) {
      const tokens = getStoredTokens();

      if (!tokens?.refresh) {
        setStoredTokens(null);
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newAccess) => {
            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${API_BASE_URL}/auth/token/refresh/`,
          {
            refresh: tokens.refresh,
          }
        );

        const updatedTokens = {
          access: res.data.access,
          refresh: res.data.refresh || tokens.refresh,
        };

        setStoredTokens(updatedTokens);
        processQueue(null, updatedTokens.access);

        originalRequest.headers.Authorization =
          `Bearer ${updatedTokens.access}`;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        setStoredTokens(null);
        localStorage.removeItem("shesafe_user");

        window.dispatchEvent(new Event("shesafe:session-expired"));

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
