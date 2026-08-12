"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import SideBar from "@/app/_components/SideBar";
import { Conversation } from "@/types";

interface LearningNote {
  id: number;
  title: string;
  content: string;
  created_at: string;
  conversation: number;
}

export default function LearningNotesPage() {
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

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* ================= SIDEBAR ================= */}
      <SideBar conversations={conversations} />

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
