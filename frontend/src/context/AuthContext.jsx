import { useCallback, useMemo, useState } from "react";
import { api } from "../api/client.js";
import { AuthContext } from "./auth-context.js";

const STORAGE_KEY = "whatsapp_clone_user";

function pickAxiosMessage(err) {
  const data = err?.response?.data;
  if (!data || typeof data !== "object") return "";
  const e =
    typeof data.error === "string"
      ? data.error
      : typeof data.message === "string"
        ? data.message
        : "";
  return e.trim();
}

function looksLikeMongoObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

/** Normalize persisted session from legacy shapes. */
function normalizeStoredUser(u) {
  if (!u || typeof u !== "object") return u;
  const next = { ...u };
  if (typeof next.username === "string" && !next.email) {
    next.email = next.username.trim();
  }
  if ("username" in next) delete next.username;
  return next;
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?._id && looksLikeMongoObjectId(parsed._id)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    const u = normalizeStoredUser(parsed);
    if (parsed && typeof parsed.username === "string" && !parsed.email) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    }
    return u;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => readStoredUser());
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const setUser = useCallback((next) => {
    setUserState(next);
    if (next) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(normalizeStoredUser(next))
      );
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  /** POST /auth/login — session in localStorage only */
  const login = useCallback(
    async (identifier, password) => {
      const email = typeof identifier === "string" ? identifier.trim() : "";
      const pass = typeof password === "string" ? password : "";

      if (!email) {
        setError("Enter your email");
        throw new Error("empty");
      }
      if (!pass) {
        setError("Enter a password");
        throw new Error("empty-password");
      }

      setError(null);
      setLoading(true);
      try {
        const { data } = await api.post("/auth/login", {
          email,
          password: pass,
        });
        setUser(data);
        return data;
      } catch (e) {
        const msg = pickAxiosMessage(e);
        const status = e.response?.status;
        if (msg) {
          setError(msg);
        } else if (status === 404) {
          setError("Email not found. Please register first.");
        } else if (status === 401) {
          setError("Invalid password. Please try again.");
        } else if (typeof e.message === "string" && e.message) {
          setError(e.message);
        } else {
          setError(
            "Could not reach the server. Check that the API is running."
          );
        }
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [setUser]
  );

  /** POST /auth/register — on success persists session same as login (localStorage). */
  const register = useCallback(
    async (displayName, emailRaw, password) => {
      const email = typeof emailRaw === "string" ? emailRaw.trim() : "";
      const pass = typeof password === "string" ? password : "";
      const nameTrim =
        typeof displayName === "string" ? displayName.trim() : "";

      if (!nameTrim) {
        setError("Enter your name");
        throw new Error("empty-name");
      }
      if (!email) {
        setError("Enter your email");
        throw new Error("empty");
      }
      if (!pass) {
        setError("Enter a password");
        throw new Error("empty-password");
      }

      setError(null);
      setLoading(true);
      try {
        const { data } = await api.post("/auth/register", {
          name: nameTrim,
          email,
          password: pass,
        });
        setUser(data);
        return data;
      } catch (e) {
        const msg =
          e.response?.data?.error ?? e.message ?? "Something went wrong";
        setError(typeof msg === "string" ? msg : "Registration failed");
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [setUser]
  );

  /** POST /auth/reset-password — no session */
  const resetPassword = useCallback(async (identifier, newPassword) => {
    const email = typeof identifier === "string" ? identifier.trim() : "";
    const pass = typeof newPassword === "string" ? newPassword : "";

    if (!email) {
      setError("Enter your email");
      throw new Error("empty");
    }
    if (!pass) {
      setError("Enter a password");
      throw new Error("empty-password");
    }

    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        email,
        password: pass,
      });
    } catch (e) {
      const msg =
        e.response?.data?.error ?? e.message ?? "Something went wrong";
      setError(typeof msg === "string" ? msg : "Password reset failed");
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, [setUser]);

  const value = useMemo(
    () => ({
      user,
      error,
      loading,
      login,
      register,
      resetPassword,
      logout,
      setError,
    }),
    [user, error, loading, login, register, resetPassword, logout]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}
