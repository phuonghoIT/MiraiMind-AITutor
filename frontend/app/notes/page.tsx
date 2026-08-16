"use client";

import SideBar from "@/app/_components/SideBar";
import { api } from "@/lib/api";
import { Conversation } from "@/types";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/app/_context/UserContext";

interface LearningNote {
  id: number;
  title: string;
  content: string;
  created_at: string;
  conversation: number;
}

export default function LearningNotesPage() {
  const router = useRouter();
  const { logout } = useUser();
  const [notes, setNotes] = useState<LearningNote[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<LearningNote | null>(null);

  // ユーザー情報の State
  const [currentUser, setCurrentUser] = useState<{
    id: number;
    username: string;
    email: string;
  } | null>(null);

  // 初回読み込み時に localStorage / sessionStorage からユーザー情報を復元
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
  }, []);

  // モーダルを閉じるときの処理
  const handleCloseModal = () => {
    setSelectedNote(null);
  };

  // AIレビューボタンを押したら /chat にクエリ付きでリダイレクトする
  const handleAiReview = () => {
    if (!selectedNote) return;
    router.push(
      `/chat?conversationId=${selectedNote.conversation}&review=true`
    );
  };

  const handleLogout = () => {
    logout();
    api.logout();
    router.push("/login");
  };

  // ---- FETCH DATA ---- //
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        //  api.ts の関数を使って認証付きでノートを取得
        const notesData = await api.getLearningNotes();
        setNotes(Array.isArray(notesData) ? notesData : []);

        const convData = await api.getConversations();
        setConversations(convData);
      } catch (error) {
        console.error("Failed to load notes or conversations:", error);
        setNotes([]);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      <SideBar
        conversations={conversations}
        onSelectConversation={(id) => router.push(`/chat?conversationId=${id}`)}
        onLogout={handleLogout}
      />

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="flex-1 h-full overflow-y-auto bg-linear-to-b from-sky-50/30 to-slate-50 p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-sky-100 pb-4">
            <h1 className="text-2xl font-bold text-slate-800 tracking-wide">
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
            </div>
          ) : (
            <div className="grid gap-4">
              {notes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className="bg-white p-6 rounded-2xl border border-sky-100 shadow-sm hover:shadow-md hover:border-sky-300 transition-all duration-200 space-y-3 cursor-pointer group"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h2 className="font-bold text-lg text-slate-800 group-hover:text-sky-600 transition-colors">
                      {note.title || "Untitled Note"}
                    </h2>
                    <span className="text-xs text-slate-400 shrink-0 ml-2">
                      {new Date(note.created_at).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed line-clamp-2">
                    {note.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* 個別閲覧モーダル */}
      {selectedNote && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={handleCloseModal}
        >
          <div
            className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-sky-100 flex flex-col max-h-[85vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-sky-100 flex items-center justify-between bg-sky-50/50">
              <div>
                <h2 className="font-bold text-xl text-slate-800">
                  {selectedNote.title || "Untitled Note"}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Created at:{" "}
                  {new Date(selectedNote.created_at).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">
                  {selectedNote.content}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-sky-100 bg-white flex justify-end gap-3">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>

              <button
                onClick={handleAiReview}
                className="px-4 py-2 text-xs font-medium bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-all shadow-sm shadow-amber-500/20 flex items-center justify-center cursor-pointer"
              >
                AI Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
