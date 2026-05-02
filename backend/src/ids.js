/**
 * UUID identifiers (PostgreSQL UUID type).
 * Use canonical lowercase hex so routes, sockets, and clients compare safely across versions/drivers.
 */

const UUID_HEX =
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export function isUuid(s) {
  return typeof s === "string" && UUID_HEX.test(s.trim());
}

/**
 * Normalize any client/param input to canonical lowercase UUID, or null if invalid.
 * @param {unknown} value
 * @returns {string | null}
 */
export function canonicalUuid(value) {
  if (value == null) return null;
  const s =
    typeof value === "string" ? value.trim() : String(value).trim();
  if (!s) return null;
  const lowered = s.toLowerCase();
  return UUID_HEX.test(lowered) ? lowered : null;
}
