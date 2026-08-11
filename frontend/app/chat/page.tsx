"use client";

import { useState } from "react";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  conversation_id: number;
}

interface Conversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export default function ChatPage() {
  // ---- STATE ---- //
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content: "Hi! How can I help you today?",
      created_at: new Date().toISOString(),
      conversation_id: 1,
    },
  ]);

  const [inputValue, setInputValue] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<number>(1);
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 1,
      title: "Default Conversation",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]);

  // ---- HANDLERS ---- //
  const handleSendMessage = () => {
    if (inputValue.trim() === "") return;

    const newMessage: Message = {
      id: Date.now(),
      role: "user",
      content: inputValue,
      created_at: new Date().toISOString(),
      conversation_id: activeConversationId,
    };

    setMessages((prevMessages) => [...prevMessages, newMessage]);
    setInputValue("");

    setTimeout(() => {
      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Response from the assistant.",
        created_at: new Date().toISOString(),
        conversation_id: activeConversationId,
      };
      setMessages((prevMessages) => [...prevMessages, assistantMessage]);
    }, 1000);
  };

  const handleNewConversation = () => {
    const newConversation: Conversation = {
      id: Date.now(),
      title: "New Conversation",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setConversations((prevConversations) => [
      ...prevConversations,
      newConversation,
    ]);
    setActiveConversationId(newConversation.id);
    setMessages([]);
  };

  const handleOpenLearningNote = () => {
    // Logic to open the Learning Note page or modal
    console.log("Opening Learning Note...");
  };

  // ---- RENDER ---- //
  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* ================= SIDEBAR ================= */}
      <aside className="w-72 bg-white border-r border-sky-100 flex flex-col h-full shadow-sm">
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

          {/* Nút Learning Note */}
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
                onClick={() => setActiveConversationId(conv.id)}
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
        <div className="p-3 border-t border-sky-100 bg-slate-50/50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-sky-200 text-sky-800 font-bold text-xs flex items-center justify-center">
            US
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-xs font-semibold text-slate-700 truncate">
              {" "}
              Name{" "}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {" "}
              email@gmail.com
            </p>
          </div>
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
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder="Your question..."
              className="flex-1 bg-slate-50 border border-sky-100 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 transition-all duration-200"
            />
            <button
              onClick={handleSendMessage}
              className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-md shadow-sky-500/20 cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
