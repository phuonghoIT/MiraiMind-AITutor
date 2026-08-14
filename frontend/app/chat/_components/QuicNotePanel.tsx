"use client";

import openapiClient from "@/lib/openapiClient";
import { useCallback, useEffect, useState } from "react";

interface props {
  conversationId: number;
  isNoteOpen: boolean;
  setIsNoteOpen: (isOpen: boolean) => void;
  onAIReview: (noteContent: string) => void;
}

export default function QuickNotePanel({
  conversationId,
  isNoteOpen,
  setIsNoteOpen,
  onAIReview,
}: props) {
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const getCurrentConversation = useCallback(async () => {
    const { data, error } = await openapiClient.GET(
      "/api/chat/conversations/{conversation_id}/",
      {
        params: {
          path: {
            conversation_id: conversationId,
          },
        },
      }
    );

    if (error) throw error;

    // The endpoint wraps the conversation in { status, data }, while the
    // generated OpenAPI type describes the conversation as the top-level body.
    const response = data as unknown as {
      data?: typeof data;
      learning_note?: number | null;
    };
    return response.data ?? response;
  }, [conversationId]);

  useEffect(() => {
    // Ja: Quick Noteパネルが開かれたときに、現在のConversationに紐づくLearning Noteを取得する
    // En: When the Quick Note panel is opened, fetch the Learning Note associated with the current Conversation
    if (isNoteOpen) {
      (async () => {
        try {
          const currentConversation = await getCurrentConversation();

          if (currentConversation?.learning_note == null) {
            setNoteTitle("");
            setNoteContent("");
            return;
          }

          const { data: learningNote, error } = await openapiClient.GET(
            "/api/note/learning-notes/{id}/",
            {
              params: {
                path: {
                  id: currentConversation.learning_note,
                },
              },
            }
          );

          if (error) throw error;

          setNoteTitle(learningNote?.title || "");
          setNoteContent(learningNote?.content || "");
        } catch (error) {
          console.error("Failed to load learning note:", error);
        }
      })();
    }
  }, [isNoteOpen, conversationId, getCurrentConversation]);

  const saveNote = async () => {
    if (!noteTitle.trim() && !noteContent.trim()) return;

    const currentConversation = await getCurrentConversation();

    if (currentConversation?.learning_note != null) {
      // Ja: Learning Noteが存在する場合は、既存のLearning Noteを更新する
      // En: If a Learning Note exists, update the existing Learning Note
      await openapiClient.PATCH("/api/note/learning-notes/{id}/", {
        params: {
          path: {
            id: currentConversation.learning_note,
          },
        },
        body: {
          title: noteTitle,
          content: noteContent,
        },
      });
    } else {
      // Ja: Learning Noteと紐づいていなければ、新しいLearning Noteを作成する
      // En: If not associated with a Learning Note, create a new Learning Note
      await openapiClient.POST("/api/note/learning-notes/", {
        body: {
          conversation: conversationId,
          title: noteTitle,
          content: noteContent,
        },
      });
    }

    console.log("Quick Note Saved:", {
      title: noteTitle,
      content: noteContent,
    });
  };

  const handleSaveQuickNote = async () => {
    await saveNote();
    setIsNoteOpen(false);
  };

  const handleAIReview = async () => {
    if (!noteContent.trim()) return;
    await saveNote();
    console.log("AI Review:", {
      title: noteTitle,
      content: noteContent,
    });
    onAIReview(noteContent);
  };

  return (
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
          <span className="text-[11px] text-slate-400">Auto-saves locally</span>

          <div className="flex gap-2">
            {/* AI Review Button */}
            <button
              onClick={handleAIReview}
              className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-medium px-4 py-1.5 rounded-lg text-xs transition-all shadow-sm shadow-amber-500/20 cursor-pointer"
            >
              AI Review
            </button>

            {/* Save Note Button */}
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
