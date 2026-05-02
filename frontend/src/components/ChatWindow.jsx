import { useEffect, useRef } from "react";
import { Avatar } from "./Avatar.jsx";
import MessageBubble from "./MessageBubble.jsx";
import MessageInput from "./MessageInput.jsx";
import { contactLabel } from "../utils/contactLabel.js";

/** @param {{ peer: { _id: string, name?: string } | null, messages: Record<string, unknown>[], draft: string, onDraftChange: (v: string) => void, onSend: () => void, currentUserId: string, loading: boolean, sendError?: string | null }} props */
export default function ChatWindow({
  peer,
  messages,
  draft,
  onDraftChange,
  onSend,
  currentUserId,
  loading,
  sendError = null,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, peer]);

  if (!peer) {
    return (
      <div className="flex flex-1 items-center justify-center border-l border-[#2a3942] bg-[#111b21]">
        <div className="rounded-lg px-12 py-8 text-center shadow-xl">
          <p className="text-lg font-medium text-[#e9edef]">
            Select a chat to start messaging
          </p>
          <p className="mt-2 text-sm text-[#8696a0]">
            Choose a contact from the list on the left
          </p>
        </div>
      </div>
    );
  }

  const peerTitle = contactLabel(peer) || "…";

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#0b141a]">
      <header className="flex items-center gap-3 border-b border-[#222d34] px-6 py-3 bg-[#202c33]">
        <Avatar name={peerTitle} />
        <div className="min-w-0">
          <p className="truncate text-[17px] text-[#e9edef]">{peerTitle}</p>
          <p className="truncate text-[13px] text-[#8696a0]">Online</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-14 py-4">
        {loading ? (
          <p className="text-center text-[#8696a0]">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-[#8696a0]">No messages yet</p>
        ) : (
          messages.map((m) => (
            <MessageBubble
              key={String(m._id)}
              message={m}
              currentUserId={currentUserId}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {sendError ? (
        <p className="border-t border-[#2a3942] bg-[#2a3942]/50 px-4 py-2 text-center text-sm text-red-400">
          {sendError}
        </p>
      ) : null}

      <MessageInput
        disabled={loading}
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
      />
    </div>
  );
}
