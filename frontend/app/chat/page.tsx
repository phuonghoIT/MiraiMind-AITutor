"use client";

import SideBar from "@/app/_components/SideBar";
import { api } from "@/lib/api";
import openapiClient from "@/lib/openapiClient";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useUser } from "../_context/UserContext";
import QuickNotePanel from "./_components/QuicNotePanel";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

interface Conversation {
  id: number;
  title: string;
  created_at: string;
}

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { logout } = useUser();

  // Read query param
  const queryId = searchParams.get("conversationId");
  const urlConversationId = queryId ? parseInt(queryId, 10) : null;

  // ---- STATE ---- //
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [isNoteOpen, setIsNoteOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input when AI finishes responding
  useEffect(() => {
    if (!sending && !loading) {
      inputRef.current?.focus();
    }
  }, [sending, loading]);

  useEffect(() => {
    if (searchParams.get("openNote") === "true") {
      setIsNoteOpen(true);
    }
  }, [searchParams]);

  // Auto-scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  // ---- HANDLERS ---- //
  const handleSendMessage = async () => {
    if (inputValue.trim() === "" || sending) return;

    const userText = inputValue;
    setInputValue("");
    setSending(true);

    const tempUserMsg: Message = {
      id: Date.now(),
      role: "user",
      content: userText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    let currentConvId = activeConversationId;

    try {
      if (!currentConvId) {
        const convTitle =
          userText.length > 20 ? userText.slice(0, 20) + "..." : userText;

        const newConv = await api.createConversation(convTitle);

        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConv.id);
        currentConvId = newConv.id;
      }

      if (!currentConvId) return;
      const resData = await api.sendMessage(currentConvId, userText);
      const { user_message, ai_message } = resData;

      setMessages((prev) =>
        prev
          .map((msg) => (msg.id === tempUserMsg.id ? user_message : msg))
          .concat(ai_message)
      );
    } catch (error) {
      console.error("Failed to send message:", error);
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const handleAIReview = async (noteContent: string) => {
    setSending(true);

    const tempUserMsg: Message = {
      id: Date.now(),
      role: "user",
      content: noteContent,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    if (!activeConversationId) {
      setSending(false);
      const errorMsg: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Failed to review note.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      return;
    }

    // POST /api/chat/conversations/{conversation_id}/review/
    const { data: resData } = await openapiClient.POST(
      "/api/chat/conversations/{conversation_id}/review/",
      {
        params: {
          path: {
            conversation_id: activeConversationId,
          },
        },
      }
    );

    if (!resData?.data) {
      setSending(false);
      const errorMsg: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Failed to review note.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      return;
    }

    const { user_message, ai_message } = resData.data;

    // Replace temp message with real one from backend, then append AI reply
    setMessages((prev) =>
      prev
        .map((msg) => (msg.id === tempUserMsg.id ? user_message : msg))
        .concat(ai_message)
    );

    setSending(false);
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setIsNoteOpen(false);
    router.replace("/chat");
  };

  const handleOpenConversation = async (conversationId: number) => {
    if (conversationId === activeConversationId) return;
    router.push(`/chat?conversationId=${conversationId}`);
  };

  const handleDeleteConversation = async (
    e: React.MouseEvent,
    conversationId: number
  ) => {
    e.stopPropagation();
    if (deletingId === conversationId) return;

    setDeletingId(conversationId);
    try {
      await api.deleteConversation(conversationId);
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));

      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setMessages([]);
        router.replace("/chat");
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenLearningNote = () => {
    router.push("/notes");
  };

  const handleLogout = async () => {
    logout();
    await api.logout();
    router.push("/login");
  };

  // ---- EFFECTS ---- //
  useEffect(() => {
    const loadConversations = async () => {
      try {
        setLoading(true);
        const data = await api.getConversations();
        setConversations(data);

        if (!urlConversationId && data.length > 0) {
          router.replace(`/chat?id=${data[0].id}`);
        }
      } catch (error) {
        console.error("Failed to load conversations:", error);
      } finally {
        setLoading(false);
      }
    };

    loadConversations();
  }, []);

  const hasStarted = messages.length > 0 || sending || loading;
  useEffect(() => {
    const loadMessages = async () => {
      if (urlConversationId) {
        setActiveConversationId(urlConversationId);
        try {
          setLoading(true);
          const messagesData = await api.getMessages(urlConversationId);
          setMessages(messagesData);
        } catch (error) {
          console.error(
            "Failed to load messages for id:",
            urlConversationId,
            error
          );
          setMessages([]);
        } finally {
          setLoading(false);
        }
      } else {
        setActiveConversationId(null);
        setMessages([]);
        setLoading(false);
      }
    };
    loadMessages();
  }, [urlConversationId]);

  // ---- RENDER ---- //
  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      <SideBar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleOpenConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenLearningNote={handleOpenLearningNote}
        onLogout={handleLogout}
        deletingId={deletingId}
      />

      {/* ================= CHAT AREA ================= */}
      <div className="flex-1 flex flex-col h-full border-r border-sky-100 relative overflow-hidden bg-linear-to-b from-sky-50/50 to-slate-50">
        {/* Welcome Message (Animated) */}
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[150%] w-full text-center transition-all duration-700 ease-in-out transform ${
            hasStarted
              ? "opacity-0 scale-95 pointer-events-none"
              : "opacity-100 scale-100"
          }`}
        >
          <div className="flex flex-col items-center justify-center gap-3 select-none">
            <div className="w-14 h-14 rounded-2xl bg-sky-100 flex items-center justify-center shadow-inner">
              <svg
                className="w-7 h-7 text-sky-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-1.074-.85 5.258 5.258 0 001.047-3.078C4.388 15.64 3 13.91 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
                />
              </svg>
            </div>
            <p className="text-slate-700 font-semibold text-2xl">
              Ask a programming question
            </p>
            <p className="text-slate-500 text-base max-w-sm">
              I won&apos;t give you the answer directly — I&apos;ll guide you to
              find it yourself.
            </p>
          </div>
        </div>

        {/* Message list (Chat History) */}
        <div
          className={`absolute inset-0 w-full overflow-y-auto p-4 space-y-4 pb-[120px] transition-opacity duration-700 ease-in-out ${
            hasStarted
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Loading skeleton */}
          {loading && (
            <div className="flex flex-col gap-4 animate-pulse pt-4">
              <div className="flex justify-end">
                <div className="h-9 w-40 bg-sky-200/60 rounded-2xl rounded-br-sm" />
              </div>
              <div className="flex justify-start">
                <div className="h-16 w-64 bg-slate-200/60 rounded-2xl rounded-bl-sm" />
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-sky-500 text-white rounded-br-xs shadow-md shadow-sky-500/10"
                    : "bg-white border border-sky-100/80 text-slate-700 rounded-bl-xs shadow-sm"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-start">
              <div className="bg-white border border-sky-100/80 text-slate-400 rounded-2xl rounded-bl-xs shadow-sm px-4 py-3 flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">
                  AI is reviewing / thinking
                </span>
                <span
                  className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Chatbox (Animated Input) */}
        <div
          className={`absolute top-1/2 left-1/2 w-full max-w-4xl px-4 transition-transform duration-700 ease-in-out -translate-x-1/2 ${
            hasStarted
              ? "translate-y-[calc(50vh-100%-2rem)]"
              : "-translate-y-1/2"
          }`}
        >
          <div className="flex gap-2 max-w-4xl mx-auto bg-white p-2.5 rounded-2xl shadow-xl shadow-sky-500/5 border border-sky-100/80">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              disabled={sending || loading}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !sending && handleSendMessage()
              }
              placeholder={sending ? "AI is responding..." : "Your question..."}
              className="flex-1 bg-transparent px-4 py-2 text-sm text-slate-700 placeholder-slate-400 focus:outline-none transition-all duration-200"
            />
            <button
              onClick={handleSendMessage}
              disabled={sending || loading}
              className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-md shadow-sky-500/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center shrink-0"
            >
              {sending ? "Sending..." : "Send"}
            </button>

            {/* Quick Note Button */}
            {activeConversationId && (
              <button
                onClick={() => setIsNoteOpen(!isNoteOpen)}
                title="Quick Note"
                className={`px-4 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
                  isNoteOpen
                    ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20"
                    : "bg-amber-50 hover:bg-amber-100/80 text-amber-600 border-amber-200/70"
                }`}
              >
                <svg
                  className="w-5 h-5 stroke-current"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.8"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================= QUICK NOTE PANEL ================= */}
      {activeConversationId && (
        <QuickNotePanel
          conversationId={activeConversationId}
          isNoteOpen={isNoteOpen}
          setIsNoteOpen={setIsNoteOpen}
          onAIReview={handleAIReview}
        />
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ChatContent />
    </Suspense>
  );
}
