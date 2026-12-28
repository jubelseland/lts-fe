"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  CircleAlert,
  KeyRound,
  LoaderCircle,
  Lock,
  LockKeyhole,
  Mail,
  MailCheck,
} from "lucide-react";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import { OtpInput } from "@/components/auth/otp-input";
import {
  AUTH_CARD_CLASS,
  AuthBackRow,
  AuthLogo,
} from "@/components/auth/auth-sheet";
import { authService } from "@/lib/api/auth/auth.service";
import { formatAuthErrorMessage } from "@/lib/auth/auth-error-message";
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_RESET_CODE_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  codeRetryAfterSeconds,
  codeThrottleMessage,
  fieldErrorMessage,
  formatCountdown,
  isCompleteResetCode,
  isEmailAddress,
  passwordResetProblem,
  passwordRules,
  resetFailureStep,
  secondsUntil,
  type PasswordResetStep,
} from "@/lib/auth/password-reset";
import { cn } from "@/lib/utils";

const STEPS: PasswordResetStep[] = ["email", "code", "password"];

const STEP_NAMES: Record<PasswordResetStep, string> = {
  email: "Email akun",
  code: "Kode verifikasi",
  password: "Kata sandi baru",
};

interface PasswordRecoveryProps {
  email: string;
  onEmailChange: (email: string) => void;
  /** Kembali ke form login tanpa mengganti kata sandi. */
  onExit: () => void;
  onRecovered: (credentials: { email: string; password: string }) => void;
}

/**
 * Lupa kata sandi dalam tiga langkah: email, kode 6 angka dari email, lalu kata sandi baru.
 * API tidak punya endpoint cek kode saja, jadi kode baru diperiksa saat kata sandi disimpan;
 * kode yang ditolak membawa pengguna kembali ke langkah kode.
 */
export function PasswordRecovery({
  email,
  onEmailChange,
  onExit,
  onRecovered,
}: PasswordRecoveryProps) {
  const [step, setStep] = useState<PasswordResetStep>("email");
  const [direction, setDirection] = useState<"forward" | "back">("forward");

  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    null,
  );
  const [now, setNow] = useState(() => Date.now());
  const resendSecondsLeft = secondsUntil(resendAvailableAt, now);

  const trimmedEmail = email.trim();
  const stepIndex = STEPS.indexOf(step);
  const rules = passwordRules(newPassword, confirmPassword);

  useEffect(() => {
    if (resendAvailableAt === null) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= resendAvailableAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendAvailableAt]);

  const goTo = (next: PasswordResetStep) => {
    setDirection(STEPS.indexOf(next) >= stepIndex ? "forward" : "back");
    setStep(next);
  };

  const goBack = () => {
    if (step === "email") onExit();
    else goTo(step === "password" ? "code" : "email");
  };

  const startResendCooldown = (seconds: number) => {
    const current = Date.now();
    setNow(current);
    setResendAvailableAt(current + seconds * 1000);
  };

  /** Kode tetap dianggap "sudah dikirim" saat dibatasi, karena kode sebelumnya masih bisa dipakai. */
  const requestCode = async (
    successTitle: string,
  ): Promise<"sent" | "throttled" | "failed"> => {
    try {
      setIsSendingCode(true);
      const res = await authService.forgotPassword(trimmedEmail);
      setCodeSentTo(trimmedEmail);
      startResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(successTitle, {
        description:
          res.message ||
          "Jika email terdaftar, kode verifikasi telah dikirim ke email tersebut.",
      });
      return "sent";
    } catch (error) {
      const retryAfter = codeRetryAfterSeconds(error);
      if (retryAfter !== null) {
        setCodeSentTo(trimmedEmail);
        startResendCooldown(retryAfter);
        toast.warning("Tunggu sebentar", {
          description:
            codeThrottleMessage(error) ?? formatAuthErrorMessage(error),
        });
        return "throttled";
      }
      const invalidEmail = fieldErrorMessage(error, "email");
      if (invalidEmail) {
        setEmailError(invalidEmail);
      } else {
        toast.error("Gagal mengirim kode", {
          description: formatAuthErrorMessage(error),
        });
      }
      return "failed";
    } finally {
      setIsSendingCode(false);
    }
  };

  const submitEmail = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedEmail) {
      setEmailError("Email wajib diisi.");
      return;
    }
    if (!isEmailAddress(trimmedEmail)) {
      setEmailError("Format email belum benar, contoh: nama@email.com");
      return;
    }
    setEmailError(null);

    // Kode untuk email ini baru saja dikirim: lanjut tanpa meminta kode lagi.
    if (codeSentTo === trimmedEmail && resendSecondsLeft > 0) {
      goTo("code");
      return;
    }

    const outcome = await requestCode("Kode dikirim");
    if (outcome === "failed") return;
    setCode("");
    setCodeError(null);
    goTo("code");
  };

  const resendCode = async () => {
    if (isSendingCode || resendSecondsLeft > 0) return;
    const outcome = await requestCode("Kode baru dikirim");
    if (outcome === "sent") {
      setCode("");
      setCodeError(null);
    }
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    if (!isCompleteResetCode(code)) {
      setCodeError(
        `Masukkan ${PASSWORD_RESET_CODE_LENGTH} angka kode dari email.`,
      );
      return;
    }
    setCodeError(null);
    goTo("password");
  };

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    const problem = passwordResetProblem({
      otp: code,
      password: newPassword,
      passwordConfirmation: confirmPassword,
    });
    if (problem) {
      setPasswordError(problem);
      return;
    }
    setPasswordError(null);

    try {
      setIsSaving(true);
      await authService.resetPassword({
        email: trimmedEmail,
        otp: code,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      toast.success("Kata sandi berhasil diubah", {
        description: "Silakan masuk dengan kata sandi baru.",
      });
      onRecovered({ email: trimmedEmail, password: newPassword });
    } catch (error) {
      const message = formatAuthErrorMessage(error);
      const failedStep = resetFailureStep(error);
      if (failedStep === "code") {
        setCodeError(fieldErrorMessage(error, "otp") ?? message);
        goTo("code");
      } else if (failedStep === "password") {
        setPasswordError(fieldErrorMessage(error, "password") ?? message);
      } else if (failedStep === "email") {
        setEmailError(fieldErrorMessage(error, "email") ?? message);
        goTo("email");
      } else {
        toast.error("Gagal mengganti kata sandi", { description: message });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const backLabel =
    step === "email"
      ? "Kembali ke halaman masuk"
      : step === "code"
        ? "Ganti email"
        : "Kembali ke kode verifikasi";

  return (
    <div className="auth-form-view auth-recovery relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
      <AuthBackRow onBack={goBack} label={backLabel} />

      <div className="auth-hero pointer-events-none shrink-0 flex flex-col items-center px-5 pt-1 pb-2">
        <AuthLogo />
      </div>

      <div className="min-h-0 flex-1" />

      <div
        className={cn(
          AUTH_CARD_CLASS,
          "min-h-0 shrink overflow-y-auto overscroll-contain",
        )}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <StepProgress current={stepIndex} />

        <div
          key={step}
          className={cn(
            "animate-in fade-in duration-300 ease-out motion-reduce:animate-none",
            direction === "forward"
              ? "slide-in-from-right-3"
              : "slide-in-from-left-3",
          )}
        >
          {step === "email" && (
            <>
              <form onSubmit={submitEmail} noValidate>
                <StepHeader icon={<KeyRound />} title="Lupa kata sandi?">
                  Masukkan email akunmu. Kami kirim kode{" "}
                  {PASSWORD_RESET_CODE_LENGTH} angka untuk membuat kata sandi
                  baru.
                </StepHeader>

                <TextField
                  id="recovery-email"
                  label="Email akun"
                  icon={<Mail />}
                  error={emailError}
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(event) => {
                    onEmailChange(event.target.value);
                    if (emailError) setEmailError(null);
                  }}
                />

                <div className="mt-5">
                  <PrimaryButton
                    loading={isSendingCode}
                    loadingLabel="Mengirim kode…"
                  >
                    Kirim kode
                  </PrimaryButton>
                </div>
              </form>

              <p className="mt-4 text-center text-xs text-slate-500">
                Sudah ingat kata sandinya?{" "}
                <button
                  type="button"
                  onClick={onExit}
                  className="font-bold text-[#BE1E2D] underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  Masuk
                </button>
              </p>
            </>
          )}

          {step === "code" && (
            <>
              <form onSubmit={submitCode} noValidate>
                <StepHeader icon={<MailCheck />} title="Cek email kamu">
                  Masukkan {PASSWORD_RESET_CODE_LENGTH} angka yang kami kirim
                  ke{" "}
                  <span className="font-bold break-words text-slate-800">
                    {trimmedEmail}
                  </span>{" "}
                  <button
                    type="button"
                    onClick={() => goTo("email")}
                    className="font-bold text-[#BE1E2D] underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
                  >
                    Ubah
                  </button>
                </StepHeader>

                <OtpInput
                  id="reset-code"
                  label={`Kode verifikasi ${PASSWORD_RESET_CODE_LENGTH} angka`}
                  length={PASSWORD_RESET_CODE_LENGTH}
                  value={code}
                  invalid={Boolean(codeError)}
                  describedBy="reset-code-message"
                  autoFocus
                  onChange={(next) => {
                    setCode(next);
                    if (codeError) setCodeError(null);
                  }}
                />
                {codeError ? (
                  <FieldError id="reset-code-message">{codeError}</FieldError>
                ) : (
                  <p
                    id="reset-code-message"
                    className="mt-2 ml-1 text-xs leading-relaxed text-slate-500"
                  >
                    Kode berlaku 10 menit. Belum ada di kotak masuk? Cek folder
                    spam.
                  </p>
                )}

                <div className="mt-5">
                  <PrimaryButton>Lanjutkan</PrimaryButton>
                </div>
              </form>

              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-1 text-xs text-slate-500">
                <span>Belum menerima kode?</span>
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={isSendingCode || resendSecondsLeft > 0}
                  className="font-bold text-[#BE1E2D] tabular-nums underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none disabled:cursor-not-allowed disabled:font-semibold disabled:text-slate-500 disabled:no-underline"
                >
                  {isSendingCode
                    ? "Mengirim…"
                    : resendSecondsLeft > 0
                      ? `Kirim ulang dalam ${formatCountdown(resendSecondsLeft)}`
                      : "Kirim ulang"}
                </button>
              </p>
            </>
          )}

          {step === "password" && (
            <form onSubmit={submitPassword} noValidate>
              <StepHeader
                icon={<LockKeyhole />}
                title="Buat kata sandi baru"
                hideNoteWhileTyping
              >
                Untuk akun{" "}
                <span className="font-bold break-words text-slate-800">
                  {trimmedEmail}
                </span>
                . Setelah disimpan, masuk dengan kata sandi ini.
              </StepHeader>

              {/* Membantu pengelola kata sandi menyimpan sandi baru ke akun yang benar. */}
              <input
                type="email"
                name="username"
                autoComplete="username"
                value={trimmedEmail}
                readOnly
                hidden
              />

              <div className="space-y-3.5">
                <TextField
                  id="new-password"
                  label="Kata sandi baru"
                  icon={<Lock />}
                  type={showPassword ? "text" : "password"}
                  name="new-password"
                  autoComplete="new-password"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={`Minimal ${PASSWORD_MIN_LENGTH} karakter`}
                  value={newPassword}
                  invalid={Boolean(passwordError) && !rules.longEnough}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((open) => !open)}
                      className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-slate-400 transition-colors hover:text-slate-600"
                      aria-label={
                        showPassword
                          ? "Sembunyikan kata sandi"
                          : "Tampilkan kata sandi"
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOffIcon size={18} className="flex items-center" />
                      ) : (
                        <EyeIcon size={18} className="flex items-center" />
                      )}
                    </button>
                  }
                />

                <TextField
                  id="confirm-password"
                  label="Ulangi kata sandi baru"
                  icon={<Lock />}
                  type={showPassword ? "text" : "password"}
                  name="confirm-password"
                  autoComplete="new-password"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Ketik ulang kata sandi"
                  value={confirmPassword}
                  invalid={
                    Boolean(passwordError) &&
                    rules.longEnough &&
                    !rules.matches
                  }
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                />
              </div>

              <ul
                className="mt-3 space-y-1.5 px-1"
                aria-label="Syarat kata sandi"
              >
                <PasswordRule met={rules.longEnough}>
                  Minimal {PASSWORD_MIN_LENGTH} karakter
                </PasswordRule>
                <PasswordRule met={rules.matches}>
                  Kedua kata sandi sama
                </PasswordRule>
              </ul>

              {passwordError && (
                <FieldError id="new-password-message">
                  {passwordError}
                </FieldError>
              )}

              <div className="mt-5">
                <PrimaryButton loading={isSaving} loadingLabel="Menyimpan…">
                  Simpan kata sandi
                </PrimaryButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function StepProgress({ current }: { current: number }) {
  return (
    <ol
      className="mb-5 flex gap-1.5"
      aria-label={`Langkah ${current + 1} dari ${STEPS.length}`}
    >
      {STEPS.map((step, index) => (
        <li
          key={step}
          className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100"
        >
          <span
            className={cn(
              "block h-full origin-left rounded-full bg-[#2B3990] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              index <= current ? "scale-x-100" : "scale-x-0",
            )}
          />
          <span className="sr-only">
            {STEP_NAMES[step]}
            {index < current
              ? " (selesai)"
              : index === current
                ? " (sekarang)"
                : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StepHeader({
  icon,
  title,
  children,
  hideNoteWhileTyping = false,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  /** Sembunyikan keterangan saat keyboard terbuka supaya kolom isian tetap terlihat. */
  hideNoteWhileTyping?: boolean;
}) {
  return (
    <div className="auth-step-head mb-5 flex items-start gap-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#2B3990]/[0.08] text-[#2B3990] [&_svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0 pt-0.5">
        <h2 className="text-lg leading-tight font-extrabold tracking-[-0.01em] text-balance text-[#1B2566]">
          {title}
        </h2>
        <p
          className={cn(
            "mt-1 text-[13px] leading-relaxed text-pretty text-slate-500",
            hideNoteWhileTyping && "auth-step-note",
          )}
        >
          {children}
        </p>
      </div>
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string | null;
  /** Tandai kolom tanpa pesan di bawahnya (pesannya ditampilkan di tempat lain). */
  invalid?: boolean;
  trailing?: ReactNode;
}

function TextField({
  id,
  label,
  icon,
  error,
  invalid,
  trailing,
  className,
  ...inputProps
}: TextFieldProps) {
  const flagged = Boolean(error) || Boolean(invalid);
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 ml-1 block text-xs font-bold text-slate-600"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 [&_svg]:size-4">
          {icon}
        </span>
        <input
          id={id}
          aria-invalid={flagged || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "w-full rounded-xl border bg-slate-50 py-3.5 pl-11 text-sm text-slate-900 normal-case transition-all placeholder:text-slate-400 focus:border-transparent focus:bg-white focus:ring-2 focus:outline-none",
            trailing ? "pr-12" : "pr-4",
            flagged
              ? "border-rose-400 focus:ring-rose-400"
              : "border-slate-200 focus:ring-[#2B3990]",
            className,
          )}
          {...inputProps}
        />
        {trailing}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-2 ml-1 flex items-start gap-1.5 text-xs leading-relaxed font-medium text-rose-600"
    >
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function PasswordRule({ met, children }: { met: boolean; children: ReactNode }) {
  return (
    <li
      className={cn(
        "flex items-center gap-2 text-xs font-medium transition-colors duration-200",
        met ? "text-emerald-700" : "text-slate-500",
      )}
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
          met
            ? "border-emerald-600 bg-emerald-600 text-white"
            : "border-slate-300 bg-white text-transparent",
        )}
        aria-hidden="true"
      >
        <Check className="size-2.5" strokeWidth={3.5} />
      </span>
      <span>
        {children}
        <span className="sr-only">{met ? " (terpenuhi)" : " (belum)"}</span>
      </span>
    </li>
  );
}

function PrimaryButton({
  children,
  loading = false,
  loadingLabel,
}: {
  children: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading || undefined}
      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#BE1E2D] py-3.5 text-white shadow-[0_8px_18px_-8px_rgba(190,30,45,0.6)] transition-[background-color,transform] duration-150 hover:bg-[#9E1724] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#BE1E2D] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-80 disabled:active:scale-100"
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      <span className="text-sm font-extrabold tracking-wide uppercase">
        {loading ? (loadingLabel ?? children) : children}
      </span>
      {!loading && <ArrowRight className="size-4 text-white/80" aria-hidden="true" />}
    </button>
  );
}
