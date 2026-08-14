"use client";

import { useUser } from "@/app/_context/UserContext";
import ClientNewConversationButton from "@/app/chat/_components/ClientNewConversationButton";
import { Conversation } from "@/types";
import Link from "next/link";
import { MouseEvent } from "react";

export default function SideBar({
  conversations = [],
  activeConversationId = null,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
  onOpenLearningNote,
  onLogout,
  deletingId = null,
}: {
  conversations?: Conversation[];
  activeConversationId?: number | null;
  onNewConversation?: () => void;
  onSelectConversation?: (conversationId: number) => void;
  onDeleteConversation?: (e: MouseEvent, conversationId: number) => void;
  onOpenLearningNote?: () => void;
  onLogout?: () => void;
  deletingId?: number | null;
}) {
  const { currentUser } = useUser();

  return (
    <aside className="w-60 bg-white border-r border-sky-100 flex flex-col h-full shadow-sm">
      <div className="p-4 border-b border-sky-100 flex items-center justify-between">
        <span className="font-bold text-slate-700 text-base tracking-wide">
          MiraiMind
        </span>
      </div>

      <div className="p-3 space-y-2 border-b border-sky-100/60">
        {onNewConversation ? (
          <button
            onClick={onNewConversation}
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
        ) : (
          <ClientNewConversationButton />
        )}

        {onOpenLearningNote ? (
          <button
            onClick={onOpenLearningNote}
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
        ) : (
          <Link
            href="/notes"
            className="w-full inline-flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100/80 text-sky-700 font-medium text-sm transition-all duration-200 border border-sky-200/60"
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
          </Link>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Chat history
        </div>

        {conversations.map((conv) => {
          const isActive = conv.id === activeConversationId;
          const isDeleting = deletingId === conv.id;

          if (onSelectConversation) {
            return (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between group cursor-pointer ${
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
                  <span className="truncate">{conv.title}</span>
                </div>

                {onDeleteConversation && (
                  <span
                    onClick={(e) => onDeleteConversation(e, conv.id)}
                    title="Delete conversation"
                    className={`ml-1 shrink-0 p-1 rounded-md transition-all duration-150 cursor-pointer ${
                      isDeleting
                        ? "text-rose-400 opacity-100"
                        : "text-slate-300 opacity-0 group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-50"
                    }`}
                  >
                    {isDeleting ? (
                      <svg
                        className="w-3.5 h-3.5 animate-spin"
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
                    )}
                  </span>
                )}
              </button>
            );
          }

          return (
            <button
              key={conv.id}
              onClick={() => handleSelect(conv.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                isActive
                  ? "bg-sky-100/70 text-sky-800 font-medium border border-sky-200/50"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                <svg
                  className={`w-4 h-4 shrink-0 ${isActive ? "text-sky-600" : "text-slate-400 group-hover:text-slate-500"}`}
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

              {onDeleteConversation && (
                <span
                  onClick={(e) => onDeleteConversation(e, conv.id)}
                  title="Delete conversation"
                  className={`ml-1 shrink-0 p-1 rounded-md transition-all duration-150 cursor-pointer ${
                    isDeleting
                      ? "text-rose-400 opacity-100"
                      : "text-slate-300 opacity-0 group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-50"
                  }`}
                >
                  {isDeleting ? (
                    <svg
                      className="w-3.5 h-3.5 animate-spin"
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
                  )}
                </span>
              )}
            </button>
          );
        })}

        {conversations.length === 0 && (
          <p className="px-3 py-4 text-xs text-slate-400 text-center">
            No conversations yet.
          </p>
        )}
      </div>

      <div className="p-3 border-t border-sky-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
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

        {onLogout && (
          <button
            onClick={onLogout}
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
        )}
      </div>
    </aside>
  );
}
