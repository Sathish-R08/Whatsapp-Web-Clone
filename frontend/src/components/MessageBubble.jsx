import { normalizeServerId } from "../utils/ids.js";import { contactLabel } from "../utils/contactLabel.js";

/** @param {{ message: Record<string, unknown>, currentUserId: string }} props */
export default function MessageBubble({ message, currentUserId }) {
  const mine =
    normalizeServerId(message.senderId) === normalizeServerId(currentUserId);
  const ts = message.timestamp ?? message.createdAt;

  let timeLabel = "";
  try {
    if (ts) {
      const d = new Date(ts);
      timeLabel = d.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch {
    /* ignore */
  }

  const text = typeof message.text === "string" ? message.text : "";

  return (
    <div
      className={`mb-3 flex ${mine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[min(560px,calc(100%-3rem))] rounded-lg px-3 py-1.5 shadow-sm ${mine
            ? "rounded-br-none bg-[#005c4b]"
            : "rounded-bl-none bg-[#202c33]"
          }`}
      >
        {!mine ? (
          <p className="mb-1 text-xs font-medium text-[#8696a0]">
            {contactLabel(
              typeof message.senderId === "object" && message.senderId != null
                ? message.senderId
                : null
            ) || "User"}
          </p>
        ) : null}
        <p className="wrap-break-word whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#e9edef]">
          {text}
        </p>
        <p className={`mt-0.5 text-right text-[11px] text-[#8696a0]`}>
          {timeLabel}
        </p>
      </div>
    </div>
  );
}
