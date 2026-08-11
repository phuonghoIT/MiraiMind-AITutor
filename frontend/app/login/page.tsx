"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  // UI State
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const endpoint = isLogin ? "/api/auth/login/" : "/api/auth/register/";
      const payload = isLogin
        ? { username, password }
        : { username, email, password, confirm_password: confirmPassword };

      const res = await fetch(`http://localhost:8000${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          const firstErrorKey = Object.keys(data.errors)[0];
          setErrorMsg(`${firstErrorKey}: ${data.errors[firstErrorKey][0]}`);
        } else {
          setErrorMsg(data.message || "Something went wrong");
        }
        return;
      }

      if (isLogin) {
        localStorage.setItem("access_token", data.data.access_token);
        localStorage.setItem("refresh_token", data.data.refresh_token);
        router.push("/chat");
      } else {
        setIsLogin(true);
        setPassword("");
        setConfirmPassword("");
        setErrorMsg("");
        alert("Registration successful! Please login.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 font-sans relative overflow-hidden">
      {/* Decorative blobs for modern aesthetic */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-sky-500 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse"></div>
      <div
        className="absolute top-[20%] right-[-10%] w-96 h-96 bg-purple-500 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse"
        style={{ animationDelay: "2s" }}
      ></div>
      <div
        className="absolute bottom-[-20%] left-[20%] w-[500px] h-[500px] bg-indigo-500 rounded-full mix-blend-screen filter blur-[120px] opacity-20 animate-pulse"
        style={{ animationDelay: "4s" }}
      ></div>

      <div className="w-full max-w-md relative z-10">
        {/* Glassmorphism Card */}
        <div className="bg-white/10 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-[2rem] p-8 sm:p-10 transition-all duration-500">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-indigo-300 tracking-tight mb-2">
              MiraiMind
            </h1>
            <p className="text-slate-300 text-sm font-medium">
              {isLogin
                ? "Welcome back! Log in to your account."
                : "Create your account to get started."}
            </p>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm text-center font-medium backdrop-blur-md">
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-slate-300 text-sm font-semibold px-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full bg-slate-900/40 border border-white/10 text-white placeholder-slate-500 rounded-2xl px-4 py-3.5 outline-none focus:bg-slate-900/60 focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/20 transition-all duration-200"
                placeholder="Enter your username"
              />
            </div>

            {!isLogin && (
              <div className="space-y-1.5 transition-all duration-300">
                <label className="text-slate-300 text-sm font-semibold px-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-slate-900/40 border border-white/10 text-white placeholder-slate-500 rounded-2xl px-4 py-3.5 outline-none focus:bg-slate-900/60 focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/20 transition-all duration-200"
                  placeholder="Enter your email"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-slate-300 text-sm font-semibold px-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-slate-900/40 border border-white/10 text-white placeholder-slate-500 rounded-2xl px-4 py-3.5 outline-none focus:bg-slate-900/60 focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/20 transition-all duration-200"
                placeholder="••••••••"
              />
            </div>

            {!isLogin && (
              <div className="space-y-1.5 transition-all duration-300">
                <label className="text-slate-300 text-sm font-semibold px-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full bg-slate-900/40 border border-white/10 text-white placeholder-slate-500 rounded-2xl px-4 py-3.5 outline-none focus:bg-slate-900/60 focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/20 transition-all duration-200"
                  placeholder="••••••••"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-gradient-to-r from-sky-400 to-indigo-500 text-white font-bold text-base py-4 rounded-2xl shadow-[0_0_20px_rgba(56,189,248,0.3)] hover:shadow-[0_0_30px_rgba(56,189,248,0.5)] active:scale-[0.98] transition-all duration-300 flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              ) : isLogin ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* Toggle Button */}
          <div className="mt-8 text-center text-slate-400 text-sm">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setErrorMsg("");
              }}
              className="font-bold text-sky-400 hover:text-sky-300 hover:underline decoration-2 underline-offset-4 transition-all cursor-pointer"
            >
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
