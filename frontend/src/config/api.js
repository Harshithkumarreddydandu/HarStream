const configuredUrl = import.meta.env.VITE_API_URL;
export const API_URL = (configuredUrl ?? (import.meta.env.DEV ? "http://localhost:5001" : "")).replace(/\/+$/, "");
export const API = { BASE_URL: API_URL };
