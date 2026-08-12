const API_BASE_URL = "http://127.0.0.1:8000/api/chat";

const getHeaders = () => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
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
