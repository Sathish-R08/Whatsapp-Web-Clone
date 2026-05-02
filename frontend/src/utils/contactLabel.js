/**
 * Display name in chat UI only ({@link MessageBubble}, lists, headers).
 * @param {{ name?: string } | null | undefined} user
 */
export function contactLabel(user) {
  if (!user || typeof user !== "object") return "";
  const n = typeof user.name === "string" ? user.name.trim() : "";
  return n || "";
}
