import { AUTH_BASE_URL, CHAT_API_BASE_URL } from "./constants";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// ---- Token helpers ----

export const getToken = (key: string): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key) || sessionStorage.getItem(key);
};

const setToken = (key: string, value: string) => {
  // Store in the same storage where the original token lives
  if (localStorage.getItem(key) !== null) {
    localStorage.setItem(key, value);
  } else if (sessionStorage.getItem(key) !== null) {
    sessionStorage.setItem(key, value);
  } else {
    // Default to localStorage
    localStorage.setItem(key, value);
  }
};

const getHeaders = (): Record<string, string> => {
  if (typeof window === "undefined") {
    return { "Content-Type": "application/json" };
  }
  let token = getToken("access_token");
  if (token) {
    // Remove non-ASCII characters to prevent fetch TypeError
    token = token.replace(/[^\x20-\x7E]/g, "");
  }
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// ---- Token Refresh Logic ----

let isRefreshing = false;
// Queue of resolve callbacks waiting for the refresh to finish
let refreshQueue: Array<(success: boolean) => void> = [];

const processQueue = (success: boolean) => {
  refreshQueue.forEach((resolve) => resolve(success));
  refreshQueue = [];
};

/**
 * Attempts to refresh the access token using the stored refresh token.
 * Uses a queue to prevent multiple simultaneous refresh requests.
 * Returns true if successful, false otherwise.
 */
const refreshAccessToken = async (): Promise<boolean> => {
  // If a refresh is already in progress, wait for it to complete
  if (isRefreshing) {
    return new Promise((resolve) => {
      refreshQueue.push(resolve);
    });
  }

  const refreshToken = getToken("refresh_token");
  if (!refreshToken) return false;

  isRefreshing = true;

  try {
    const res = await fetch(`${AUTH_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!res.ok) {
      processQueue(false);
      return false;
    }

    const data = await res.json();
    const newAccessToken = data.access;

    if (!newAccessToken) {
      processQueue(false);
      return false;
    }

    setToken("access_token", newAccessToken);
    processQueue(true);
    return true;
  } catch {
    processQueue(false);
    return false;
  } finally {
    isRefreshing = false;
  }
};

/**
 * Authenticated fetch wrapper.
 * On a 401 response: attempts to refresh the access token, then retries once.
 * If refresh also fails: calls api.logout() to clear state and redirect to /login.
 */
const authFetch = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers as Record<string, string>),
    },
  });

  if (res.status !== 401) return res;

  // 401 received — try refreshing
  const refreshed = await refreshAccessToken();

  if (refreshed) {
    // Retry original request with the new token
    return fetch(url, {
      ...options,
      headers: {
        ...getHeaders(),
        ...(options.headers as Record<string, string>),
      },
    });
  }

  // Refresh failed — force logout
  api.logout();
  return res;
};

// ---- Public API ----

export const api = {
  // ---- Auth ----
  login: async (credentials: { username: string; password: string }) => {
    const res = await fetch(`${AUTH_BASE_URL}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const result = await res.json();
    if (res.ok && result.status === "success") {
      localStorage.setItem("access_token", result.data.access_token);
      localStorage.setItem("refresh_token", result.data.refresh_token);
      localStorage.setItem("user", JSON.stringify(result.data.user));
      return result.data;
    }
    throw new Error(result.message || "Login failed");
  },

  logout: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");
    sessionStorage.removeItem("user");
    window.location.href = "/login";
  },

  // ---- Conversations ----
  createConversation: async (title: string = "New Conversation") => {
    const res = await authFetch(`${CHAT_API_BASE_URL}/conversations/`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Server error: ${res.status}`);
    }
    const result = await res.json();
    if (result.status === "success") return result.data;
    throw new Error(
      JSON.stringify(result.errors || "Error creating conversation")
    );
  },

  getConversations: async () => {
    const res = await authFetch(`${CHAT_API_BASE_URL}/conversations/`);
    const result = await res.json();
    if (res.ok && result.status === "success") return result.data;
    throw new Error(result.message || "Error fetching conversations");
  },

  deleteConversation: async (conversationId: number) => {
    const res = await authFetch(
      `${CHAT_API_BASE_URL}/conversations/${conversationId}/`,
      { method: "DELETE" }
    );
    // 204 No Content — success with no body
    if (res.status === 204) return;
    const result = await res.json().catch(() => ({}));
    throw new Error(
      result.message || `Error deleting conversation: ${res.status}`
    );
  },

  // ---- Messages ----
  getMessages: async (conversationId: number) => {
    const res = await authFetch(
      `${CHAT_API_BASE_URL}/conversations/${conversationId}/messages/`
    );
    const result = await res.json();
    if (res.ok && result.status === "success") return result.data;
    throw new Error(result.message || "Error fetching messages");
  },

  sendMessage: async (conversationId: number, content: string) => {
    const url = `${CHAT_API_BASE_URL}/conversations/${conversationId}/messages/`;
    const res = await authFetch(url, {
      method: "POST",
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const errorText = await res.text();
      console.error("SERVER RESPONSE:", errorText);
      throw new Error(`Server error: ${res.status}`);
    }
    const result = await res.json();
    if (result.status === "success") return result.data;
    throw new Error(result.message || result.errors || "Error sending message");
  },

  reviewConversation: async (conversationId: number) => {
    const res = await authFetch(
      `${CHAT_API_BASE_URL}/conversations/${conversationId}/review/`,
      { method: "POST" }
    );
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Server error: ${res.status}`);
    }
    const result = await res.json();
    if (result.status === "success") return result.data;
    throw new Error(result.message || "Error executing review");
  },

  getLearningNotes: async () => {
    const res = await authFetch(`${BASE_URL}/api/note/learning-notes/`);
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Server error: ${res.status}`);
    }
    const result = await res.json();
    return result.data || result;
  },
};
