"use client";

import SideBar from "@/app/_components/SideBar";
import { useUser } from "@/app/_context/UserContext";
import { api } from "@/lib/api";
import openapiClient from "@/lib/openapiClient";
import { Conversation } from "@/types";
import { useRouter } from "next/navigation";
import { MouseEvent, useEffect, useState } from "react";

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
  const [deleteTarget, setDeleteTarget] = useState<LearningNote | null>(null);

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
  const handleViewChat = () => {
    if (!selectedNote) return;
    router.push(
      `/chat?conversationId=${selectedNote.conversation}&openNote=true`
    );
  };

  const handleDeleteNote = (event: MouseEvent, note: LearningNote) => {
    event.stopPropagation();
    setDeleteTarget(note);
  };

  const confirmDeleteNote = async () => {
    if (!deleteTarget) return;

    const { error } = await openapiClient.DELETE(
      "/api/note/learning-notes/{id}/",
      { params: { path: { id: deleteTarget.id } } }
    );

    if (error) {
      console.error("Failed to delete note:", error);
      setDeleteTarget(null);
      return;
    }

    setNotes((prevNotes) =>
      prevNotes.filter((note) => note.id !== deleteTarget.id)
    );

    if (selectedNote?.id === deleteTarget.id) {
      setSelectedNote(null);
    }

    setDeleteTarget(null);
  };

  const cancelDeleteNote = () => {
    setDeleteTarget(null);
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
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-3">
                    <h2 className="font-bold text-lg text-slate-800 group-hover:text-sky-600 transition-colors">
                      {note.title || "Untitled Note"}
                    </h2>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-slate-400">
                        {new Date(note.created_at).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => handleDeleteNote(event, note)}
                        aria-label={`Delete note ${note.title || "Untitled Note"}`}
                        title="Delete note"
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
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
                            d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                          />
                        </svg>
                      </button>
                    </div>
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
            <div className="p-5 border-b border-sky-100 flex items-center justify-between bg-sky-50/50 gap-3">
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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(event) => handleDeleteNote(event, selectedNote)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  Delete
                </button>
                <button
                  onClick={handleCloseModal}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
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
                onClick={handleViewChat}
                className="bg-sky-500 hover:bg-sky-600 active:scale-95 text-white font-medium px-4 py-1.5 rounded-lg text-xs transition-all shadow-sm shadow-sky-500/20 cursor-pointer"
              >
                View Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
          onClick={cancelDeleteNote}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-rose-100 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600 text-lg">
                !
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-800">
                  Delete note?
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Are you sure you want to delete "
                  {deleteTarget.title || "Untitled Note"}"?
                  <br />
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={cancelDeleteNote}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteNote}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-500 hover:bg-rose-600 rounded-xl transition-colors cursor-pointer shadow-sm shadow-rose-500/20"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
