import axios from "axios";
import { registerUserRequest } from "./authFlow.js";
import { API_URL } from "../config/api.js";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const getStoredToken = () => {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("harstream_token");
};

export const setAuthToken = (token) => {
  if (typeof window === "undefined") return;

  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    window.localStorage.setItem("harstream_token", token);
  } else {
    delete api.defaults.headers.common["Authorization"];
    window.localStorage.removeItem("harstream_token");
  }
};

const savedToken = getStoredToken();
if (savedToken) {
  setAuthToken(savedToken);
}

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRoute =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/refresh") ||
      originalRequest?.url?.includes("/auth/logout") ||
      originalRequest?.url?.includes("/auth/send-otp") ||
      originalRequest?.url?.includes("/auth/verify-otp") ||
      originalRequest?.url?.includes("/auth/verify-reset-code") ||
      originalRequest?.url?.includes("/auth/reset-password");

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        const { data } = await api.post("/auth/refresh");
        if (data?.token) {
          setAuthToken(data.token);
          api.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
          originalRequest.headers["Authorization"] = `Bearer ${data.token}`;
          processQueue(null, data.token);
          isRefreshing = false;
          return api(originalRequest);
        }
        throw new Error("Session refresh did not return an access token.");
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        isRefreshing = false;
        logout();
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);


export const sendOtp = async (email, mode = "login", name) => {
  const { data } = await api.post("/auth/send-otp", { email, mode, name });
  return data;
};

export const verifyOtp = async (email, otp, mode = "login", name) => {
  const { data } = await api.post("/auth/verify-otp", { email, otp, mode, name });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const register = async (name, email, password, confirmPassword, plan, avatar) => {
  const { data } = await registerUserRequest(api, {
    name,
    email,
    password,
    confirmPassword,
    plan,
    avatar,
  });
  return data;
};

export const forgotPassword = async (email) => {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
};

export const verifyResetCode = async (email, otp) => {
  const { data } = await api.post("/auth/verify-reset-code", { email, otp });
  return data;
};

export const resetPassword = async (email, otp, password, confirmPassword) => {
  const { data } = await api.post("/auth/reset-password", { email, otp, password, confirmPassword });
  return data;
};

export const getSettings = async () => (await api.get("/user/settings")).data;
export const updateProfile = async (profile) => (await api.patch("/user/profile", profile)).data;
export const changePassword = async (passwords) => (await api.post("/user/change-password", passwords)).data;
export const requestEmailChange = async (details) => (await api.post("/user/change-email/request", details)).data;
export const verifyEmailChange = async (details) => (await api.post("/user/change-email/verify", details)).data;
export const updatePhoneNumber = async (details) => (await api.patch("/user/phone", details)).data;
export const savePreferences = async (preferences) => (await api.patch("/user/preferences", preferences)).data;
export const updateSubscription = async (subscription) => (await api.patch("/user/subscription", subscription)).data;
export const logoutOtherSessions = async () => (await api.post("/user/sessions/logout-others")).data;
export const clearWatchHistory = async () => (await api.delete("/user/history")).data;
export const clearAiHistory = async () => (await api.delete("/user/ai-history")).data;

export const getCurrentUser = async () => {
  const token = getStoredToken();
  if (!token) return null;

  try {
    setAuthToken(token);
    const { data } = await api.get("/auth/me");
    return data.user;
  } catch {
    // try refreshing token via cookie
    try {
      const r = await api.post('/auth/refresh');
      if (r?.data?.token) {
        setAuthToken(r.data.token);
        return r.data.user || null;
      }
    } catch {
      // ignore
    }
    logout();
    return null;
  }
};

export const logout = () => {
  try {
    api.post('/auth/logout').catch((_error) => {
      console.debug('Logout request failed gracefully');
    });
  } catch (_error) {
    console.debug('Logout cleanup failed gracefully');
  }
  setAuthToken(null);
};

export default api;
