"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import SideBar from "@/app/_components/SideBar";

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
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const [currentUser, setCurrentUser] = useState<{
    id: number;
    username: string;
    email: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    router.replace("/chat");
  };

  const loadConversations = async (targetConvId?: number) => {
    try {
      setLoading(true);
      const data = await api.getConversations();
      setConversations(data);

      // 指定されたIDがあればそれを優先、なければ先頭の会話を開く
      const convToOpen = targetConvId
        ? data.find((c: Conversation) => c.id === targetConvId)
        : data[0];

      if (convToOpen) {
        setActiveConversationId(convToOpen.id);
        const messagesData = await api.getMessages(convToOpen.id);
        setMessages(messagesData);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenConversation = async (conversationId: number) => {
    if (conversationId === activeConversationId) return;
    try {
      setActiveConversationId(conversationId);
      setLoading(true);
      const data = await api.getMessages(conversationId);
      setMessages(data);
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setLoading(false);
    }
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
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveQuickNote = () => {
    if (!noteTitle.trim() && !noteContent.trim()) return;
    // API連携が入るまではフォームを閉じるだけの処理に整理
    setIsNoteOpen(false);
    setNoteTitle("");
    setNoteContent("");
  };

  // ---- EFFECTS ---- //
  useEffect(() => {
    const storedUser =
      localStorage.getItem("user") || sessionStorage.getItem("user");
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse stored user", e);
      }
    }

    const convIdParam = searchParams.get("conversationId");
    const reviewParam = searchParams.get("review");

    const initChat = async () => {
      const targetId = convIdParam ? Number(convIdParam) : undefined;
      await loadConversations(targetId);

      // AI レビューの自動実行判定
      if (reviewParam === "true" && targetId) {
        setSending(true);
        try {
          // 💡 api.ts の関数を使用（トークン付与＆401自動解決が働きます）
          const reviewData = await api.reviewConversation(targetId);

          if (reviewData?.ai_message) {
            setMessages((prev) => [...prev, reviewData.ai_message]);
          }
        } catch (error: any) {
          console.error("Failed to execute AI Review:", error);
          alert(error.message || "Failed to run the AI review.");
        } finally {
          setSending(false);
        }
      }
    };

    initChat();
  }, [searchParams]);

  // ---- RENDER ---- //
  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      <SideBar
        conversations={conversations}
        activeConversationId={activeConversationId}
        currentUser={currentUser}
        onSelectConversation={handleOpenConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        deletingId={deletingId}
      />

      {/* CHAT AREA */}
      <div className="flex-1 flex flex-col h-full border-r border-sky-100">
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-sky-50/50 to-slate-50">
          {loading && (
            <div className="flex flex-col gap-4 animate-pulse">
              <div className="flex justify-end">
                <div className="h-9 w-40 bg-sky-200/60 rounded-2xl rounded-br-sm" />
              </div>
              <div className="flex justify-start">
                <div className="h-16 w-64 bg-slate-200/60 rounded-2xl rounded-bl-sm" />
              </div>
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 pb-20 text-center select-none">
              <div className="w-14 h-14 rounded-2xl bg-sky-100 flex items-center justify-center">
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
              <p className="text-slate-700 font-semibold text-base">
                Ask a programming question
              </p>
              <p className="text-slate-400 text-sm max-w-xs">
                I won&apos;t give you the answer directly — I&apos;ll guide you
                to find it yourself.
              </p>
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

        {/* Chatbox */}
        <div className="p-4 border-t border-sky-100 bg-white shadow-lg">
          <div className="flex gap-2 max-w-4xl mx-auto">
            <input
              type="text"
              value={inputValue}
              disabled={sending || loading}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !sending && handleSendMessage()
              }
              placeholder={sending ? "AI is responding..." : "Your question..."}
              className="flex-1 bg-slate-50 border border-sky-100 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 transition-all duration-200"
            />
            <button
              onClick={handleSendMessage}
              disabled={sending || loading}
              className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-md shadow-sky-500/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {sending ? "Sending..." : "Send"}
            </button>

            <button
              onClick={() => setIsNoteOpen(!isNoteOpen)}
              title="Quick Note"
              className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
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
          </div>
        </div>
      </div>

      {/* QUICK NOTE PANEL */}
      <div
        className={`h-full border-l border-sky-100 bg-white shadow-xl z-20 flex flex-col transition-all duration-300 ease-in-out shrink-0 overflow-hidden ${
          isNoteOpen ? "w-80 sm:w-96 opacity-100" : "w-0 opacity-0 border-l-0"
        }`}
      >
        <div className="w-80 sm:w-96 flex flex-col h-full">
          <div className="p-4 border-b border-sky-100 flex items-center justify-between bg-sky-50/50">
            <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm">
              <svg
                className="w-4 h-4 stroke-current"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125"
                />
              </svg>
              Quick Note
            </div>
            <button
              onClick={() => setIsNoteOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex-1 p-5 flex flex-col gap-3 overflow-y-auto bg-slate-50/30">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Title"
              className="w-full bg-transparent text-slate-800 font-bold text-lg focus:outline-none placeholder-slate-400 border-b border-sky-100 pb-2"
            />
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Start typing your note here..."
              className="w-full flex-1 bg-transparent text-slate-700 text-sm focus:outline-none placeholder-slate-400 resize-none leading-relaxed"
            />
          </div>

          <div className="p-4 border-t border-sky-100 bg-white flex justify-between items-center">
            <span className="text-[11px] text-slate-400">
              Auto-saves locally
            </span>
            <button
              onClick={handleSaveQuickNote}
              className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-4 py-1.5 rounded-lg text-xs transition-all shadow-sm shadow-sky-500/20 cursor-pointer"
            >
              Save Note
            </button>
          </div>
        </div>
      </div>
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
