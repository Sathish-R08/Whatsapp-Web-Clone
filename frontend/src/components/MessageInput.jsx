/** @param {{ value: string, onChange: (v: string) => void, onSend: () => void, disabled?: boolean }} props */
export default function MessageInput({ value, onChange, onSend, disabled }) {
  function submit(e) {
    e.preventDefault();
    if (!disabled && value.trim()) onSend();
  }

  return (
    <footer className="flex items-end gap-2 border-t border-[#2a3942] bg-[#202c33] px-4 py-2">
      <textarea
        rows={1}
        placeholder="Type a message"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit(e);
          }
        }}
        className="max-h-32 min-h-[44px] flex-1 resize-y rounded-lg border border-[#2a3942] bg-[#2a3942] px-4 py-2.5 text-[15px] text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#00a884] focus:outline-none focus:ring-1 focus:ring-[#00a884] disabled:opacity-60"
      />
      <button
        type="button"
        disabled={disabled || !value.trim()}
        onClick={() => !disabled && value.trim() && onSend()}
        className="mb-px rounded-full bg-[#00a884] p-3 text-[#111b21] hover:bg-[#06cf9c] disabled:opacity-40"
        aria-label="Send"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          height="22"
          viewBox="0 0 24 24"
          width="22"
          fill="currentColor"
          aria-hidden
        >
          <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
        </svg>
      </button>
    </footer>
  );
}
