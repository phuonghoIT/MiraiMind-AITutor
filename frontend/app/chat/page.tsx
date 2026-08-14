"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function ChatPage() {
  const router = useRouter();

  // ---- STATE ---- //
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  // Menu and Actions state
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const [currentUser, setCurrentUser] = useState<{
    id: number;
    username: string;
    email: string;
  } | null>(null);

  // Ref for auto-scroll to bottom of message list
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ---- AUTO SCROLL ---- //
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

    // Temporary message (Optimistic Update)
    const tempUserMsg: Message = {
      id: Date.now(),
      role: "user",
      content: userText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    let currentConvId = activeConversationId;

    try {
      // If no active conversation, create a new one
      if (!currentConvId) {
        const convTitle =
          userText.length > 20 ? userText.slice(0, 20) + "..." : userText;

        const newConv = await api.createConversation(convTitle);

        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConv.id);
        currentConvId = newConv.id;
      }

      if (!currentConvId) return; // Safety check
      const resData = await api.sendMessage(currentConvId, userText);
      const { user_message, ai_message } = resData;

      // Replace temp message with real one from backend, then append AI reply
      setMessages((prev) =>
        prev
          .map((msg) => (msg.id === tempUserMsg.id ? user_message : msg))
          .concat(ai_message)
      );
    } catch (error) {
      console.error("Failed to send message:", error);
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
  };

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await api.getConversations();
      setConversations(data);

      if (data.length > 0) {
        const firstConversation = data[0];
        setActiveConversationId(firstConversation.id);
        const messagesData = await api.getMessages(firstConversation.id);
        setMessages(messagesData);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenConversation = async (conversationId: number) => {
    if (conversationId === activeConversationId) return; // Already open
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

  const handleDeleteConversation = async (conversationId: number) => {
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
      setConfirmDeleteId(null);
    }
  };

  const handleRenameSubmit = async (conversationId: number) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      const updated = await api.renameConversation(conversationId, renameValue);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, title: updated.title } : c
        )
      );
    } catch (error) {
      console.error("Failed to rename conversation:", error);
    } finally {
      setRenamingId(null);
    }
  };

  const handleOpenLearningNote = () => {
    router.push("/notes");
  };

  const handleSaveQuickNote = () => {
    if (!noteTitle.trim() && !noteContent.trim()) return;
    console.log("Quick Note Saved:", {
      title: noteTitle,
      content: noteContent,
    });
    // TODO: call API to save the note to backend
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
    loadConversations();
  }, []);

  // ---- RENDER ---- //
  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* ================= SIDEBAR ================= */}
      <aside className="w-60 bg-white border-r border-sky-100 flex flex-col h-full shadow-sm">
        {/* Header Sidebar / Logo */}
        <div className="p-4 border-b border-sky-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 text-base tracking-wide">
              MiraiMind
            </span>
          </div>
        </div>

        {/* Main feature buttons */}
        <div className="p-3 space-y-2 border-b border-sky-100/60">
          {/* New conversation button */}
          <button
            onClick={handleNewConversation}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-medium text-sm transition-all duration-200 shadow-md shadow-sky-500/15 active:scale-[0.98] cursor-pointer"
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
            New Conversation
          </button>

          {/* Learning Note button */}
          <button
            onClick={handleOpenLearningNote}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100/80 text-sky-700 font-medium text-sm transition-all duration-200 border border-sky-200/60 cursor-pointer"
          >
            <svg
              className="w-5 h-5 stroke-current text-sky-600"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18c-2.305 0-4.408.867-6 2.292m0-14.25v14.25"
              />
            </svg>
            Learning Note
          </button>
        </div>

        {/* History chat list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Chat history
          </div>

          {/* Overlay to close menu when clicking outside */}
          {openMenuId !== null && (
            <div
              className="fixed inset-0 z-10"
              onClick={() => setOpenMenuId(null)}
            />
          )}

          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isDeleting = deletingId === conv.id;
            const isMenuOpen = openMenuId === conv.id;
            const isRenaming = renamingId === conv.id;
            const isConfirmingDelete = confirmDeleteId === conv.id;

            return (
              <div key={conv.id} className="relative group">
                <button
                  onClick={() => handleOpenConversation(conv.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between cursor-pointer ${
                    isActive
                      ? "bg-sky-100/70 text-sky-800 font-medium border border-sky-200/50"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                    <svg
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? "text-sky-600"
                          : "text-slate-400 group-hover:text-slate-500"
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-1.074-.85 5.258 5.258 0 001.047-3.078C4.388 15.64 3 13.91 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
                      />
                    </svg>

                    {isRenaming ? (
                      <input
                        type="text"
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => handleRenameSubmit(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleRenameSubmit(conv.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 min-w-0 bg-white border border-sky-300 rounded px-1.5 py-0.5 text-slate-800 focus:outline-none"
                      />
                    ) : (
                      <span className="truncate">{conv.title}</span>
                    )}
                  </div>

                  {/* 3-dots Menu Button */}
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(isMenuOpen ? null : conv.id);
                    }}
                    className={`ml-1 shrink-0 p-1 rounded-md transition-all duration-150 cursor-pointer ${
                      isMenuOpen
                        ? "text-sky-600 bg-sky-100 opacity-100"
                        : "text-slate-300 opacity-0 group-hover:opacity-100 hover:text-sky-600 hover:bg-sky-50"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z"
                      />
                    </svg>
                  </span>
                </button>

                {/* Dropdown Menu */}
                {isMenuOpen && (
                  <div className="absolute right-0 top-10 mt-1 w-32 bg-white rounded-lg shadow-lg border border-slate-100 z-20 py-1 overflow-hidden">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenameValue(conv.title);
                        setRenamingId(conv.id);
                        setOpenMenuId(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 hover:text-sky-600 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.862 4.487zm0 0L19.5 7.125"
                        />
                      </svg>
                      Rename
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(conv.id);
                        setOpenMenuId(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-rose-500 hover:bg-rose-50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                        />
                      </svg>
                      Delete
                    </button>
                  </div>
                )}

                {/* Delete Confirmation Modal/Overlay */}
                {isConfirmingDelete && (
                  <div className="fixed inset-0 bg-slate-900/20 z-50 flex items-center justify-center p-4">
                    <div
                      className="bg-white rounded-xl shadow-xl max-w-sm w-full p-5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <h3 className="font-semibold text-slate-800 text-lg mb-2">
                        Delete Conversation?
                      </h3>
                      <p className="text-sm text-slate-500 mb-5">
                        Are you sure you want to permanently delete "
                        {conv.title}"? This action cannot be undone.
                      </p>
                      <div className="flex gap-3 justify-end">
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDeleteConversation(conv.id)}
                          disabled={isDeleting}
                          className="px-4 py-2 text-sm font-medium text-white bg-rose-500 hover:bg-rose-600 rounded-lg transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <>
                              <svg
                                className="w-4 h-4 animate-spin"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                />
                              </svg>
                              Deleting...
                            </>
                          ) : (
                            "Delete Permanently"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Empty state */}
          {!loading && conversations.length === 0 && (
            <p className="px-3 py-4 text-xs text-slate-400 text-center">
              No conversations yet.
              <br />
              Start a new one above!
            </p>
          )}
        </div>

        {/* User Info / Footer Sidebar */}
        <div className="p-3 border-t border-sky-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            {/* Avatar — first 2 chars of username */}
            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold text-xs flex items-center justify-center shrink-0 uppercase">
              {currentUser?.username ? currentUser.username.slice(0, 2) : "US"}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-semibold text-slate-700 truncate">
                {currentUser?.username || "Guest"}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {currentUser?.email || "No email"}
              </p>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={() => api.logout()}
            title="Logout"
            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l3 3m0 0l-3 3m3-3H2.25"
              />
            </svg>
          </button>
        </div>
      </aside>

      {/* ================= CHAT AREA ================= */}
      {(() => {
        const isChatActive = messages.length > 0 || sending || loading;

        return (
          <div className="flex-1 flex flex-col h-full border-r border-sky-100 relative overflow-hidden bg-gradient-to-b from-sky-50/50 to-slate-50">
            {/* Message list area (Fades in smoothly when chat is active) */}
            <div
              className={`flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 pb-28 transition-opacity duration-700 ease-in-out ${
                isChatActive
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              {/* Loading skeleton */}
              {loading && (
                <div className="flex flex-col gap-4 animate-pulse max-w-3xl mx-auto">
                  <div className="flex justify-end">
                    <div className="h-9 w-40 bg-sky-200/60 rounded-2xl rounded-br-sm" />
                  </div>
                  <div className="flex justify-start">
                    <div className="h-16 w-64 bg-slate-200/60 rounded-2xl rounded-bl-sm" />
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className="max-w-3xl mx-auto space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-sky-500 text-white rounded-br-xs shadow-md shadow-sky-500/10"
                          : "bg-white border border-sky-100/80 text-slate-700 rounded-bl-xs shadow-sm"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}

                {/* ---- TYPING INDICATOR ---- */}
                {sending && (
                  <div className="flex items-start">
                    <div className="bg-white border border-sky-100/80 text-slate-400 rounded-2xl rounded-bl-xs shadow-sm px-4 py-3 flex items-center gap-1.5">
                      <span className="text-xs text-slate-400 mr-1">
                        AI is thinking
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
              </div>

              {/* Invisible anchor div for auto-scroll */}
              <div ref={messagesEndRef} />
            </div>

            {/* Center/Bottom Animated Wrapper */}
            <div
              className={`absolute left-1/2 -translate-x-1/2 w-full max-w-3xl px-4 transition-all duration-700 ease-in-out z-20 ${
                isChatActive
                  ? "top-full -translate-y-full pb-4"
                  : "top-1/2 -translate-y-1/2"
              }`}
            >
              {/* Welcome Header (Fades out when chat becomes active) */}
              <div
                className={`flex flex-col items-center justify-center text-center mb-6 transition-all duration-500 ease-in-out transform ${
                  isChatActive
                    ? "opacity-0 scale-95 pointer-events-none -translate-y-4"
                    : "opacity-100 scale-100"
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-sky-100/80 border border-sky-200/60 flex items-center justify-center mb-4 shadow-sm">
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
                <h1 className="text-2xl font-bold text-slate-800 mb-2">
                  Ask a programming question
                </h1>
                <p className="text-slate-500 text-sm max-w-sm">
                  I won&apos;t give you the answer directly — I&apos;ll guide
                  you to find it yourself.
                </p>
              </div>

              {/* Chatbox Input Container */}
              <div className="bg-white border border-sky-100/90 rounded-2xl shadow-xl p-2 sm:p-3 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputValue}
                    disabled={sending || loading}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && !sending && handleSendMessage()
                    }
                    placeholder={
                      sending ? "AI is responding..." : "Your question..."
                    }
                    className="flex-1 bg-slate-50/80 border border-sky-100/70 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 transition-all duration-200"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || loading || !inputValue.trim()}
                    className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-5 py-3 rounded-xl text-sm transition-all duration-200 shadow-md shadow-sky-500/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0"
                  >
                    {sending ? (
                      <svg
                        className="w-5 h-5 animate-spin"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                    ) : (
                      "Send"
                    )}
                  </button>

                  {/* Quick Note Button */}
                  <button
                    onClick={() => setIsNoteOpen(!isNoteOpen)}
                    title="Quick Note"
                    className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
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
          </div>
        );
      })()}

      {/* ================= QUICK NOTE PANEL ================= */}
      <div
        className={`h-full border-l border-sky-100 bg-white shadow-xl z-20 flex flex-col transition-all duration-300 ease-in-out shrink-0 overflow-hidden ${
          isNoteOpen ? "w-80 sm:w-96 opacity-100" : "w-0 opacity-0 border-l-0"
        }`}
      >
        <div className="w-80 sm:w-96 flex flex-col h-full">
          {/* Header */}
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

          {/* Note Body */}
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

          {/* Footer */}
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
