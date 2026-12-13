const backendUrl = import.meta.env.VITE_BACKEND_URL?.replace(/\/+$/, "");
const apiBase = import.meta.env.PROD ? "/api" : backendUrl;

export function apiUrl(path = "") {
  if (!apiBase) throw new Error("The backend URL is not configured.");
  return `${apiBase}${path.startsWith("/") || !path ? path : `/${path}`}`;
}
