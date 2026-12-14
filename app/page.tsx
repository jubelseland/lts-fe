/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { User, Lock, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import { useLogin } from "@/lib/auth/use-login";
import { loginInputSchema } from "@/lib/api/auth/auth.schemas";

import { authService } from "@/lib/api/auth/auth.service";

function formatAuthErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  if (!msg) return "Terjadi kesalahan. Silakan coba beberapa saat lagi.";
  if (/too many (attempts|requests)/i.test(msg) || /throttle/i.test(msg)) {
    const matchSeconds = msg.match(/(\d+)\s*(?:seconds?|detik|s\b)/i);
    if (matchSeconds) {
      return `Terlalu banyak percobaan. Harap tunggu ${matchSeconds[1]} detik sebelum mencoba lagi.`;
    }
    return "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali.";
  }
  return msg;
}

export default function AuthPage() {
  const login = useLogin();
  const [view, setView] = useState<
    "welcome" | "form" | "forgot-password" | "reset-password"
  >("welcome");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
  }>({});

  // Lupa Password State
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const parsed = loginInputSchema.safeParse({
      username,
      password,
    });
    if (!parsed.success) {
      const next: { username?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (key === "username" || key === "password") next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    login.mutate(parsed.data, {
      onSuccess: ({ user }) => {
        toast.success("Login Berhasil!", {
          description: `Selamat datang, ${user.name}.`,
          duration: 1500,
        });
      },
      onError: (error) => {
        toast.error("Gagal masuk", {
          description: formatAuthErrorMessage(error),
          duration: 3500,
        });
      },
    });
  };

  const isLoading = login.isPending;

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error("Gagal", { description: "Email harus diisi" });
      return;
    }
    try {
      setIsResetting(true);
      const res = await authService.forgotPassword(forgotEmail);
      if (res.data?.token) {
        setResetToken(res.data.token);
        setView("reset-password");
        toast.success("Berhasil", {
          description: "Token reset diterima (Staging Mode)",
        });
      } else {
        toast.error("Gagal", {
          description: "Token tidak ditemukan di respon",
        });
      }
    } catch (error: any) {
      toast.error("Gagal mengirim email reset", {
        description: formatAuthErrorMessage(error),
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Gagal", { description: "Konfirmasi password tidak cocok" });
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Gagal", { description: "Password minimal 6 karakter" });
      return;
    }
    try {
      setIsResetting(true);
      await authService.resetPassword({
        token: resetToken,
        email: forgotEmail,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      toast.success("Berhasil", {
        description: "Password berhasil diubah. Silakan login.",
      });
      setView("form");
      setPassword(newPassword);
      setUsername(forgotEmail);
    } catch (error: any) {
      toast.error("Gagal reset password", {
        description: formatAuthErrorMessage(error),
      });
    } finally {
      setIsResetting(false);
    }
  };

  const ctaPad =
    "pb-[calc(var(--safe-bottom)+var(--browser-chrome)+1rem)]";
  const cardClass =
    "auth-card w-full shrink-0 rounded-t-[28px] bg-white px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-slate-800 shadow-[0_-8px_30px_rgba(0,0,0,0.2)]";

  useEffect(() => {
    if (view === "welcome") return;
    window.history.pushState({ authSheet: view }, "");
    const onPop = () => {
      window.history.pushState({ authSheet: view }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [view]);

  return (
    <div className="auth-screen flex min-h-0 w-full flex-col overflow-hidden font-sans select-none overscroll-none">
      {/* Full-bleed photo — slight blur on form views, never solid black */}
      <div
        className={`absolute inset-0 bg-[url('/images/bg-liga-top-skor.webp')] bg-cover bg-top pointer-events-none ${
          view === "welcome"
            ? "scale-100"
            : "scale-105 blur-[2px]"
        }`}
      />
      <div
        className={`absolute inset-0 pointer-events-none ${
          view === "welcome"
            ? "bg-gradient-to-t from-[#0C1238]/60 via-transparent to-transparent"
            : "bg-transparent"
        }`}
      />
      {/* iOS standalone paints white status icons over the light top of the image */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top,0px)*1.5)] bg-gradient-to-b from-[#1B2566] to-transparent" />

      {/* VIEW 1: WELCOME / LANDING SCREEN */}
      {view === "welcome" && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-7 pt-[calc(var(--safe-top)+0.75rem)] text-white animate-in fade-in duration-300">
          {/* Top Title / Branding */}
          <div className="text-center flex flex-col items-center">
            <Image
              src="/images/logo-lts.png"
              alt="Logo Liga Top Skor"
              width={855}
              height={492}
              loading="eager"
              className="auth-logo h-auto w-52 sm:w-60"
            />
            <div className="mt-1 flex items-center space-x-1 bg-[#2B3990]/10 px-3 py-0.5 rounded-full border border-[#2B3990]/20">
              <Sparkles className="w-3 h-3 text-[#BE1E2D]" />
              <span className="text-[10px] uppercase tracking-widest font-semibold text-[#2B3990]">
                Football Academy
              </span>
            </div>
          </div>

          <div className="min-h-0 flex-1" />

          {/* In-flow CTA — sits above Safari/Chrome toolbar, not under it */}
          <div
            className={`-mx-7 px-7 pt-10 bg-gradient-to-t from-[#0C1238]/90 via-[#0C1238]/45 to-transparent ${ctaPad}`}
          >
            <div className="text-center flex flex-col items-center space-y-5">
              <div className="space-y-1.5 max-w-sm px-4">
                <h2 className="text-xl font-bold tracking-tight text-white drop-shadow">
                  Make Your Dreams Come True.
                </h2>
                <p className="text-xs text-slate-200/90 font-light leading-relaxed drop-shadow">
                  Never give up in every training. Let&apos;s join Liga Top Skor
                  to make your dreams come true.
                </p>
              </div>

              <div className="w-full space-y-3 pt-2">
                <button
                  type="button"
                  onClick={() => setView("form")}
                  className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(190,30,45,0.35)] transition-all duration-200 cursor-pointer"
                >
                  <span className="text-sm tracking-wide font-extrabold uppercase">
                    Log In
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: form di bawah + float + padding; foto full di belakang */}
      {view === "form" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-5 flex items-center justify-between text-[#2B3990]">
            <button
              type="button"
              onClick={() => setView("welcome")}
              className="p-2 rounded-full bg-white/85 hover:bg-white active:scale-95 text-[#2B3990] shadow-sm border border-[#2B3990]/10 transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none shrink-0 flex flex-col items-center justify-start px-5 pt-1 pb-2 text-center">
            <Image
              src="/images/logo-lts.png"
              alt="Logo Liga Top Skor"
              width={855}
              height={492}
              loading="eager"
              className="auth-logo h-auto w-36 sm:w-40"
            />
            <p className="text-xs text-slate-600 mt-1.5 font-medium">
              Enter your credentials to continue your activity
            </p>
          </div>

          <div className="min-h-0 flex-1" />

          <div
            className={cardClass}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Email / Username / NISN
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (fieldErrors.username)
                        setFieldErrors((prev) => ({
                          ...prev,
                          username: undefined,
                        }));
                    }}
                    name="login"
                    id="login-identifier"
                    autoComplete="username"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Email, Username, atau NISN..."
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-4 py-3.5 text-sm normal-case text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2B3990] focus:border-transparent transition-all ${
                      fieldErrors.username
                        ? "border-rose-400"
                        : "border-slate-200"
                    }`}
                  />
                </div>
                {fieldErrors.username && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">
                    {fieldErrors.username}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between ml-1 mb-1">
                  <label className="text-xs font-bold text-slate-600">
                    Kata sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setView("forgot-password")}
                    className="text-[11px] text-[#BE1E2D] font-semibold hover:underline focus:outline-none"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                    }}
                    name="kata_sandi"
                    id="login-secret"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="kata sandi akun ini"
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-12 py-3.5 text-sm normal-case text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2B3990] focus:border-transparent transition-all ${
                      fieldErrors.password
                        ? "border-rose-400"
                        : "border-slate-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((open) => !open)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                  >
                    {showPassword ? (
                      <EyeOffIcon size={18} className="flex items-center" />
                    ) : (
                      <EyeIcon size={18} className="flex items-center" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isLoading ? "Loading Portal..." : "Login Now"}
                  </span>
                  {!isLoading && (
                    <ArrowRight className="w-4 h-4 text-white/80" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 3: FORGOT PASSWORD */}
      {view === "forgot-password" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-5 flex items-center justify-between text-[#2B3990]">
            <button
              type="button"
              onClick={() => setView("form")}
              className="p-2 rounded-full bg-white/85 hover:bg-white active:scale-95 text-[#2B3990] shadow-sm border border-[#2B3990]/10 transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-[#BE1E2D]">
              Forgot Password
            </span>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none shrink-0 flex flex-col items-center justify-start px-5 pt-6 pb-4 text-center">
            <h2 className="text-2xl font-black italic tracking-wider uppercase text-[#2B3990]">
              ACCOUNT RECOVERY
            </h2>
            <p className="text-xs text-slate-600 mt-1 font-medium">
              Enter your email to reset your password
            </p>
          </div>

          <div className="min-h-0 flex-1" />

          <div
            className={cardClass}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Your Account Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="e.g. user@example.com"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2B3990] focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isResetting ? "Processing..." : "Send Reset Code"}
                  </span>
                  {!isResetting && (
                    <ArrowRight className="w-4 h-4 text-white/80" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 4: RESET PASSWORD */}
      {view === "reset-password" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-5 flex items-center justify-between text-[#2B3990]">
            <button
              type="button"
              onClick={() => setView("forgot-password")}
              className="p-2 rounded-full bg-white/85 hover:bg-white active:scale-95 text-[#2B3990] shadow-sm border border-[#2B3990]/10 transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-[#BE1E2D]">
              Create New Password
            </span>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none shrink-0 flex flex-col items-center justify-start px-5 pt-6 pb-4 text-center">
            <h2 className="text-xl font-black tracking-wider text-[#2B3990]">
              CODE RECEIVED
            </h2>
            <p className="text-xs text-slate-600 mt-1 font-medium">
              Enter your new password below
            </p>
          </div>

          <div className="min-h-0 flex-1" />

          <div
            className={cardClass}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-12 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2B3990] focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400"
                  >
                    {showPassword ? (
                      <EyeOffIcon size={18} />
                    ) : (
                      <EyeIcon size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-12 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2B3990] focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all duration-150 disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isResetting ? "Saving..." : "Save Password"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
