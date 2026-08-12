import { Conversation } from "@/types";
import Link from "next/link";
import ClientNewConversationButton from "./chat/ClientNewConversationButton";

export default function SideBar({
  conversations,
  activeConversationId = null,
}: {
  conversations: Conversation[];
  activeConversationId: number | null;
}) {
  return (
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
        {/* New conversation button (small client component) */}
        <ClientNewConversationButton />

        {/* Learning Note link */}
        <Link
          href="/learning-note"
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
      </div>

      {/* History chat list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Chat history
        </div>

        {conversations.map((conv) => {
          const isActive = conv.id === activeConversationId;
          return (
            <Link
              key={conv.id}
              href={{ pathname: "/chat", query: { c: String(conv.id) } }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-150 flex items-center justify-between group ${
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
            </Link>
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
  );
}
