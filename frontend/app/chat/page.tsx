"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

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

  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const [currentUser, setCurrentUser] = useState<{
    id: number;
    username: string;
    email: string;
  } | null>(null);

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
      const resData = await api.sendMessage(currentConvId, userText); // API call to send the message
      const { user_message, ai_message } = resData; // Backend return { user_message, ai_message }

      // Update state messages from Backend
      setMessages((prev) =>
        prev
          .map((msg) => (msg.id === tempUserMsg.id ? user_message : msg))
          .concat(ai_message)
      );
    } catch (error) {
      console.error("Failed to send message:", error);
      // Delete message if failed
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const handleNewConversation = async () => {
    try {
      setActiveConversationId(null);
      setMessages([]);
    } catch (error) {
      console.error("Failed to create new conversation:", error);
    } finally {
      setLoading(false);
    }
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

  const handleOpenLearningNote = () => {
    // Logic to open the Learning Note page or modal
    console.log("Opening Learning Note...");
  };

  const handleSaveQuickNote = () => {
    if (!noteTitle.trim() && !noteContent.trim()) return;
    console.log("Quick Note Saved:", {
      title: noteTitle,
      content: noteContent,
    });
    // TODO: call API to save the note to backend or local storage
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

          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <button
                key={conv.id}
                onClick={() => handleOpenConversation(conv.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                  isActive
                    ? "bg-sky-100/70 text-sky-800 font-medium border border-sky-200/50"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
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
                  <span className="truncate">{conv.title}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* User Info / Footer Sidebar */}
        <div className="p-3 border-t border-sky-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            {/* Avatar lấy chữ cái đầu của Username */}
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

          {/* Nút Đăng xuất */}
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
      <div className="flex-1 flex flex-col h-full border-r border-sky-100">
        {/* Chat conversation */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-sky-50/50 to-slate-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-sky-500 text-white rounded-br-xs shadow-md shadow-sky-500/10"
                    : "bg-white border border-sky-100/80 text-slate-700 rounded-bl-xs shadow-sm"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        {/* Chatbox */}
        <div className="p-4 border-t border-sky-100 bg-white shadow-lg">
          <div className="flex gap-2 max-w-4xl mx-auto">
            <input
              type="text"
              value={inputValue}
              disabled={sending}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !sending && handleSendMessage()
              }
              placeholder={sending ? "AI is responding..." : "Your question..."}
              className="flex-1 bg-slate-50 border border-sky-100 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 transition-all duration-200"
            />
            <button
              onClick={handleSendMessage}
              disabled={sending}
              className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-md shadow-sky-500/20 cursor-pointer"
            >
              {sending ? "Sending..." : "Send"}
            </button>

            {/* Quick Note Button */}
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
      {/* ================= QUICK NOTE PANEL (Slide-in bên phải) ================= */}
      <div
        className={`h-full border-l border-sky-100 bg-white shadow-xl z-20 flex flex-col transition-all duration-300 ease-in-out shrink-0 overflow-hidden ${
          isNoteOpen ? "w-80 sm:w-96 opacity-100" : "w-0 opacity-0 border-l-0"
        }`}
      >
        <div className="w-80 sm:w-96 flex flex-col h-full">
          {/* Header Popup Note */}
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

          {/* Note Body (Lấy cảm hứng từ iPhone Notes) */}
          <div className="flex-1 p-5 flex flex-col gap-3 overflow-y-auto bg-slate-50/30">
            {/* Note Title */}
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Title"
              className="w-full bg-transparent text-slate-800 font-bold text-lg focus:outline-none placeholder-slate-400 border-b border-sky-100 pb-2"
            />

            {/* Note Content */}
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Start typing your note here..."
              className="w-full flex-1 bg-transparent text-slate-700 text-sm focus:outline-none placeholder-slate-400 resize-none leading-relaxed"
            />
          </div>

          {/* Footer Actions */}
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
