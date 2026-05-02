/** Consistent persisted/user id coercion for URLs, bodies, Socket rooms (case-insensitive UUID hex). */

export function idOf(ref) {
  if (ref == null) return null;
  if (typeof ref === "object" && ref._id != null) return String(ref._id);
  return String(ref);
}

/**
 * Coerce API/persisted ids to trimmed lowercase strings (stable vs DB / future drivers).
 * @param {unknown} ref
 */
export function normalizeServerId(ref) {
  if (ref == null) return "";
  if (typeof ref === "object" && ref !== null && "_id" in ref) {
    const v = /** @type {{ _id?: unknown }} */ (ref)._id;
    return (v == null ? "" : String(v).trim()).toLowerCase();
  }
  return String(ref).trim().toLowerCase();
}
