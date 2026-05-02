import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { user, resetPassword, loading, error, setError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setError(null);
  }, [setError]);

  if (user) {
    return <Navigate to="/chat" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    try {
      await resetPassword(email, password);
      sessionStorage.setItem(
        "whatsapp_login_flash",
        "Password updated. Please login."
      );
      navigate("/login");
    } catch {
      /* error from context */
    }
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
          Reset your password — enter your email and a new password
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-[#2a3942] bg-[#2a3942] px-4 py-3 text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#00a884] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-[#2a3942] bg-[#2a3942] px-4 py-3 text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#00a884] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="rounded-lg border border-[#2a3942] bg-[#2a3942] px-4 py-3 text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#00a884] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          {error ? (
            <p className="text-center text-sm text-red-400">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#00a884] py-3 font-medium text-[#111b21] transition hover:bg-[#06cf9c] disabled:opacity-60"
          >
            {loading ? "Please wait…" : "Update password"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-[#8696a0]">
          <Link
            to="/login"
            className="font-medium text-[#00a884] hover:underline"
          >
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
