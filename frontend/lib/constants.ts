const DEFAULT_DEV_API_URL = "http://127.0.0.1:8000";

const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

if (!rawApiBaseUrl && process.env.NODE_ENV === "production") {
  throw new Error("NEXT_PUBLIC_API_URL is required in production.");
}

export const API_BASE_URL = (rawApiBaseUrl || DEFAULT_DEV_API_URL).replace(
  /\/$/,
  ""
);
export const CHAT_API_BASE_URL = `${API_BASE_URL}/api/chat`;
export const AUTH_BASE_URL = `${API_BASE_URL}/api/auth`;
