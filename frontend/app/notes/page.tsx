"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

interface LearningNote {
  id: number;
  title: string;
  content: string;
  created_at: string;
  conversation: number;
}

interface Conversation {
  id: number;
  title: string;
  created_at: string;
}

export default function LearningNotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<LearningNote[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  // ---- FETCH DATA ---- //
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        // 1. ノート一覧を取得
        const res = await fetch("http://127.0.0.1:8000/api/learning-notes/", {
          headers: { "Content-Type": "application/json" },
        });
        if (res.ok) {
          const notesData = await res.json();
          setNotes(notesData);
        }

        // 2. サイドバー用のチャット履歴を取得
        const convData = await api.getConversations();
        setConversations(convData);
      } catch (error) {
        console.error("Failed to load notes or conversations:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // ---- HANDLERS ---- //
  const handleNewConversation = () => {
    router.push("/chat");
  };

  const handleOpenConversation = (conversationId: number) => {
    // ※ 選択したチャットを開く処理（/chat へ遷移）
    router.push("/chat");
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* ================= SIDEBAR ================= */}
      <aside className="w-60 bg-white border-r border-sky-100 flex flex-col h-full shadow-sm shrink-0">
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

          {/* Learning Note button (Active State) */}
          <button
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-100 text-sky-800 font-semibold text-sm border border-sky-200/80 shadow-xs cursor-default"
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

          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => handleOpenConversation(conv.id)}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between group cursor-pointer text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
            >
              <div className="flex items-center gap-2.5 truncate">
                <svg
                  className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-slate-500"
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
          ))}
        </div>

        {/* User Info / Footer Sidebar */}
        <div className="p-3 border-t border-sky-100 bg-slate-50/50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-sky-200 text-sky-800 font-bold text-xs flex items-center justify-center">
            US
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-xs font-semibold text-slate-700 truncate">
              Name
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              email@gmail.com
            </p>
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="flex-1 h-full overflow-y-auto bg-gradient-to-b from-sky-50/30 to-slate-50 p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-sky-100 pb-4">
            <h1 className="text-2xl font-bold text-slate-800 tracking-wide flex items-center gap-2">
               Learning Notes
            </h1>
          </div>

          {/* List Content */}
          {loading ? (
            <div className="text-center py-16 text-slate-400 font-medium text-sm">
              Loading...
            </div>
          ) : notes.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 border border-sky-100 text-center text-slate-400 shadow-sm">
              <p className="text-base font-medium">
                No learning notes saved yet.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Create quick notes during your chat sessions to see them here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="bg-white p-6 rounded-2xl border border-sky-100 shadow-sm hover:shadow-md transition-shadow duration-200 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h2 className="font-bold text-lg text-slate-800">
                      {note.title || "Untitled Note"}
                    </h2>
                    <span className="text-xs text-slate-400">
                      {new Date(note.created_at).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
