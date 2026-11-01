// Backend origin. Set VITE_API_URL in client/.env.development for local runs;
// production builds fall back to the deployed server.
export const API_ORIGIN = (import.meta.env.VITE_API_URL || "https://hirehut.onrender.com").replace(/\/$/, "");
export const API_URL = `${API_ORIGIN}/api`;
