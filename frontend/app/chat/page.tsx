"use client";

import { useEffect, useState } from "react";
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
    loadConversations();
  }, []);

  // ---- RENDER ---- //
  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* ================= SIDEBAR ================= */}
      <SideBar
        conversations={conversations}
        activeConversationId={activeConversationId}
      />  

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
