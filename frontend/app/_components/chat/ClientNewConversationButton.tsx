"use client";

import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import React from "react";

export default function ClientNewConversationButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const conv = await api.createConversation();
      if (conv && conv.id) {
        // navigate to the new conversation so server can re-render and show it
        router.push(`/chat?c=${conv.id}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      console.error("Create conversation failed", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-medium text-sm transition-all duration-200 shadow-md shadow-sky-500/15 active:scale-[0.98]"
      disabled={loading}
    >
      <svg
        className="w-5 h-5 stroke-current"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="2"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 4.5v15m7.5-7.5h-15"
        />
      </svg>
      {loading ? "Creating..." : "New Conversation"}
    </button>
  );
}
