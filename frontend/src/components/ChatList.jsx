import { Avatar } from "./Avatar.jsx";
import { contactLabel } from "../utils/contactLabel.js";
import { normalizeServerId } from "../utils/ids.js";

/**
 * @param {{ users: { _id: string, name?: string }[], selectedId: string | null, onSelect: (id: string) => void }} props
 */
export default function ChatList({ users, selectedId, onSelect }) {
  return (
    <aside className="flex w-[380px] min-w-[260px] flex-col border-r border-[#2a3942] bg-[#111b21]">
      <header className="flex items-center justify-between border-b border-[#222d34] px-4 py-3 bg-[#202c33]">
        <span className="truncate font-medium text-[#e9edef]">Chats</span>
      </header>
      <ul className="flex-1 overflow-y-auto">
        {users.map((u) => {
          const uid = normalizeServerId(u._id);
          const active = normalizeServerId(selectedId) === uid;
          const label = contactLabel(u) || "…";
          return (
            <li key={uid}>
              <button
                type="button"
                onClick={() => onSelect(uid)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${active ? "bg-[#2a3942]" : "bg-transparent hover:bg-[#2a3942]"
                  }`}
              >
                <Avatar name={label} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-[#e9edef]">
                    {label}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
