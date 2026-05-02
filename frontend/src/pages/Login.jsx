import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../hooks/useAuth.js";

export default function LoginPage() {
  const { user, login, loading, error, setError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const flash = useMemo(() => {
    try {
      const f = sessionStorage.getItem("whatsapp_login_flash");
      if (f) {
        sessionStorage.removeItem("whatsapp_login_flash");
        return f;
      }
    } catch {
      /* ignore */
    }
    return null;
  }, []);

  useEffect(() => {
    setError(null);
  }, [setError]);

  if (user) {
    return <Navigate to="/chat" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await login(email, password);
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-[#111b21] p-6">
      <div className="w-full max-w-sm rounded-lg border border-[#2a3942] bg-[#222e35] p-8 shadow-xl">
        <div className="mb-6 flex items-center justify-center gap-3">
          <img
            src="/favicon.svg"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-xl"
          />
          <h1 className="text-2xl font-semibold text-[#e9edef]">
            WhatsApp Web Clone
          </h1>
        </div>
        <p className="mb-6 text-center text-sm text-[#8696a0]">
          Sign in with your email and password
        </p>
        {flash ? (
          <p className="mb-4 text-center text-sm text-[#00a884]">{flash}</p>
        ) : null}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-[#2a3942] bg-[#2a3942] px-4 py-3 text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#00a884] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          <PasswordField
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-sm text-[#00a884] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          {error ? (
            <p className="text-center text-sm text-red-400">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#00a884] py-3 font-medium text-[#111b21] transition hover:bg-[#06cf9c] disabled:opacity-60"
          >
            {loading ? "Please wait…" : "Continue"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-[#8696a0]">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-medium text-[#00a884] hover:underline"
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
