const API_BASE_URL = "http://127.0.0.1:8000/api/chat";

const getHeaders = () => {
  if (typeof window === "undefined") {
    return {
      "Content-Type": "application/json",
    };
  }

  const token =
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  // ---- Auth API ----
  login: async (credentials: { username: string; password: string }) => {
    const res = await fetch(`${API_BASE_URL}/auth/login/`, {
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
    throw new Error(result.message || "Loggin failed");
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

  // ---- Chat API ----
  createConversation: async (title: string = "New Conversation") => {
    try {
      const res = await fetch(`${API_BASE_URL}/conversations/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ title }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("Server error:", res.status, errorData);
        throw new Error(`Server error: ${res.status}`);
      }

      const result = await res.json();

      if (res.ok && result.status === "success") {
        return result.data;
      } else {
        throw new Error(
          JSON.stringify(result.errors || "Error creating conversation")
        );
      }
    } catch (error) {
      console.error("Fetch Error Details:", error);
      throw error;
    }
  },

  getConversations: async () => {
    const res = await fetch(`${API_BASE_URL}/conversations/`, {
      method: "GET",
      headers: getHeaders(),
    });
    const result = await res.json();
    if (res.ok && result.status === "success") return result.data;
    throw new Error(result.message || "Error fetching history");
  },

  getMessages: async (conversationId: number) => {
    const res = await fetch(
      `${API_BASE_URL}/conversations/${conversationId}/messages/`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    const result = await res.json();

    if (res.ok && result.status === "success") {
      return result.data;
    }

    throw new Error(result.message || "Error fetching messages");
  },

  sendMessage: async (conversationId: number, content: string) => {
    const url = `${API_BASE_URL}/conversations/${conversationId}/messages/`;

    console.log("REQUEST URL:", url);

    const res = await fetch(url, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ content }),
    });

    console.log("STATUS:", res.status);
    console.log("CONTENT TYPE:", res.headers.get("content-type"));

    if (!res.ok) {
      const errorText = await res.text();

      console.error("SERVER RESPONSE:", errorText);

      throw new Error(`Server error: ${res.status}`);
    }
    const result = await res.json();

    if (res.ok && result.status === "success") {
      return result.data;
    }

    throw new Error(result.message || result.errors || "Error sending message");
  },
};
