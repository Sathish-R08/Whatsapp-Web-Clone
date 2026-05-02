/** API user shape ({ _id, createdAt }); chat lists use mapUserPublic — name-only. */
export function mapUser(row) {
  if (!row || row.id == null) return row;
  const trimmed =
    typeof row.name === "string" && row.name.trim() !== ""
      ? row.name.trim()
      : null;
  const rawEmail =
    typeof row.email === "string"
      ? row.email.trim()
      : "";
  const out = {
    _id: row.id,
    ...(trimmed ? { name: trimmed } : {}),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at,
  };
  if (rawEmail) out.email = rawEmail;
  return out;
}

/** For GET /users (chat sidebar): IDs + optional display name only — no login id. */
export function mapUserPublic(row) {
  if (!row || row.id == null) return row;
  const trimmed =
    typeof row.name === "string" && row.name.trim() !== ""
      ? row.name.trim()
      : null;
  const out = { _id: row.id };
  if (trimmed) out.name = trimmed;
  return out;
}
