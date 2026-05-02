import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { api, backendUrl } from "../api/client.js";
import { useAuth } from "../hooks/useAuth.js";
import ChatList from "../components/ChatList.jsx";
import ChatWindow from "../components/ChatWindow.jsx";
import { contactLabel } from "../utils/contactLabel.js";
import { normalizeServerId } from "../utils/ids.js";

function sortByTime(a, b) {
  const ta = new Date(a.timestamp ?? 0).getTime();
  const tb = new Date(b.timestamp ?? 0).getTime();
  return ta - tb;
}

function threadMatch(msg, meId, peerId) {
  const s = normalizeServerId(msg.senderId);
  const r = normalizeServerId(msg.receiverId);
  return (
    (s === meId && r === peerId) ||
    (s === peerId && r === meId)
  );
}

export default function ChatPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [allUsers, setAllUsers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const selectedIdRef = useRef(selectedId);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState(null);

  const handleSelectPeer = useCallback((id) => {
    setSelectedId(id);
    setMessages([]);
    setDraft("");
    setSendError(null);
  }, []);

  function handleDraftChange(v) {
    setDraft(v);
    if (sendError) setSendError(null);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .get("/users")
      .then(({ data }) => {
        if (!cancelled) setAllUsers(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const peers = useMemo(
    () =>
      allUsers.filter(
        (u) =>
          normalizeServerId(user?._id) !== normalizeServerId(u._id)
      ),
    [allUsers, user]
  );

  const peer = useMemo(
    () =>
      peers.find(
        (p) => normalizeServerId(p._id) === normalizeServerId(selectedId)
      ) ?? null,
    [peers, selectedId]
  );

  useEffect(() => {
    if (!user?._id) return undefined;
    const socket = io(backendUrl, {
      transports: ["polling", "websocket"],
      withCredentials: true,
      reconnection: true,
      reconnectionDelayMax: 10000,
    });

    socket.emit("join_user", { userId: normalizeServerId(user._id) });

    socket.on("receive_message", (msg) => {
      const me = normalizeServerId(user._id);
      const peerCurrent = normalizeServerId(selectedIdRef.current);
      if (!peerCurrent) return;
      if (!threadMatch(msg, me, peerCurrent)) return;
      setMessages((prev) => {
        const mid = String(msg._id).toLowerCase();
        if (prev.some((m) => String(m._id).toLowerCase() === mid)) return prev;
        return [...prev, msg].sort(sortByTime);
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);

  useEffect(() => {
    const myId = normalizeServerId(user?._id);
    const peerSid = normalizeServerId(selectedId);
    if (!myId || !peerSid) return undefined;

    let cancelled = false;

    async function load() {
      await Promise.resolve();
      if (cancelled) return;
      setLoadingMsgs(true);
      try {
        const { data } = await api.get(
          `/messages/${myId}/${peerSid}`
        );
        if (!cancelled) setMessages(data.sort(sortByTime));
      } catch {
        if (!cancelled) setMessages([]);
      } finally {
        if (!cancelled) setLoadingMsgs(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [user?._id, selectedId]);

  async function handleSend() {
    const senderId = normalizeServerId(user?._id);
    const receiverId = normalizeServerId(peer?._id ?? selectedId);
    if (!senderId || !receiverId) {
      setSendError("Missing user id. Try logging out and back in.");
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setSendError(null);
    try {
      const { data } = await api.post("/messages", {
        senderId,
        receiverId,
        text,
      });
      setMessages((prev) => {
        const mid = String(data._id).toLowerCase();
        if (prev.some((m) => String(m._id).toLowerCase() === mid)) return prev;
        return [...prev, data].sort(sortByTime);
      });
    } catch (e) {
      const status = e.response?.status;
      const apiErr =
        typeof e.response?.data?.error === "string"
          ? e.response.data.error
          : "";
      const staleIds =
        status === 404 &&
        /sender or receiver not found/i.test(apiErr.trim());
      if (staleIds) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      const hint =
        typeof e.response?.data?.error === "string"
          ? e.response.data.error
          : typeof e.message === "string"
            ? e.message
            : "Could not send message.";
      setSendError(hint);
      setDraft(text);
    }
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen max-h-dvh flex-col overflow-hidden bg-[#111b21] text-[#e9edef]">
      <header className="flex shrink-0 items-center justify-between border-b border-[#2a3942] px-4 py-3 bg-[#202c33]">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/favicon.svg"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-[#e9edef]">
              WhatsApp Web Clone
            </h1>
            <p className="text-xs text-[#8696a0]">
              Signed in as {contactLabel(user) || "You"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="rounded-lg border border-[#2a3942] px-4 py-2 text-sm text-[#e9edef] hover:bg-[#2a3942]"
        >
          Log out
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <ChatList
          users={peers}
          selectedId={selectedId}
          onSelect={handleSelectPeer}
        />
        <ChatWindow
          peer={peer}
          messages={messages}
          draft={draft}
          onDraftChange={handleDraftChange}
          onSend={handleSend}
          currentUserId={normalizeServerId(user._id)}
          loading={loadingMsgs}
          sendError={sendError}
        />
      </div>
    </div>
  );
}
