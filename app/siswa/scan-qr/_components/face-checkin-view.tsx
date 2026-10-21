"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { useSectionBack } from "@/lib/nav/use-section-back";
import {
  useStudentSessionCheckIn,
  useStudentSessions,
} from "@/lib/api/students/use-students";
import {
  getStudentSessionId,
  pickStudentCheckInSession,
  resolveStudentSessionTitle,
  unwrapStudentSessions,
} from "@/lib/api/students/student-session.utils";
import { formatAttendanceErrorMessage } from "@/lib/api/coach/coach-checkin.utils";
import { useTranslation } from "@/store/i18n-store";
import { FaceGuideFrame } from "./face-scan-ring";
import {
  centerFaceGuide,
  cropFaceSelfie,
  detectStructuredFaceInGuide,
  faceBoxToOverlayRect,
  getSharedFaceDetector,
  guideToOval,
  pickBestFaceBox,
  scoreFaceInGuide,
  type FaceGuide,
} from "../_utils/face-detect";
import { getStudentCheckInGps } from "../_utils/gps";
import { getLocalIsoDate } from "../_utils/today";

interface FaceCheckinViewProps {
  onSwitchToQr: () => void;
}

const captureSpring = { stiffness: 420, damping: 36, mass: 0.92 };

function ExpandingCaptureButton({
  open,
  fullWidth,
  disabled,
  busy,
  label,
  busyLabel,
  reduceMotion,
  onClick,
}: {
  open: boolean;
  fullWidth: number;
  disabled: boolean;
  busy: boolean;
  label: string;
  busyLabel: string;
  reduceMotion: boolean | null;
  onClick: () => void;
}) {
  const width = useSpring(48, captureSpring);
  const [mounted, setMounted] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (fullWidth < 64) return;
    if (reduceMotion) {
      width.jump(open ? fullWidth : 48);
      setMounted(open);
      return;
    }
    if (open) {
      setMounted(true);
      width.set(fullWidth);
      return;
    }
    width.set(48);
  }, [open, fullWidth, reduceMotion, width]);

  useEffect(() => {
    return width.on("change", (value) => {
      if (!openRef.current && value <= 49) setMounted(false);
    });
  }, [width]);

  const labelOpacity = useTransform(width, [78, 156], [0, 1]);
  const labelMax = useTransform(width, (value) => Math.max(0, value - 48));

  if (!mounted) return null;

  return (
    <div className="relative h-12 w-full">
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{ width, x: "-50%" }}
      whileTap={
        disabled || reduceMotion ? undefined : { scale: 0.975, x: "-50%" }
      }
      transition={captureSpring}
      className={`absolute top-0 left-1/2 flex h-12 items-center justify-center overflow-hidden rounded-full bg-[#C91D2E] text-sm font-semibold text-white shadow-[0_10px_28px_rgba(201,29,46,0.38)] transition-all hover:bg-[#b01826] active:bg-[#961420] ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      }`}
    >
      <span className="flex items-center justify-center">
        {busy ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : (
          <Camera className="h-4 w-4 shrink-0" />
        )}
        <motion.span
          style={{ opacity: labelOpacity, maxWidth: labelMax }}
          className="overflow-hidden whitespace-nowrap"
        >
          <span className="inline-block pl-2">{busy ? busyLabel : label}</span>
        </motion.span>
      </span>
    </motion.button>
    </div>
  );
}

type CheckinResult = {
  success: boolean;
  message: string;
  sessionName?: string;
  sessionDate?: string;
};

export function FaceCheckinView({ onSwitchToQr }: FaceCheckinViewProps) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t } = useTranslation();
  const checkInMutation = useStudentSessionCheckIn();

  const todayIso = useMemo(() => getLocalIsoDate(), []);
  const { data: sessionsResponse, isLoading: isSessionsLoading } =
    useStudentSessions();

  const activeSession = useMemo(() => {
    const sessions = unwrapStudentSessions(sessionsResponse);
    const todaySessions = sessions.filter((session) => {
      const date = String(
        session.session_date || session.date || session.tanggal || "",
      ).slice(0, 10);
      return date === todayIso;
    });
    return pickStudentCheckInSession(
      todaySessions.length > 0 ? todaySessions : sessions,
    );
  }, [sessionsResponse, todayIso]);

  const sessionId = getStudentSessionId(activeSession);
  const sessionTitle = activeSession
    ? resolveStudentSessionTitle(activeSession)
    : t("student_scan_school");

  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectRafRef = useRef<number | null>(null);
  const detectCancelRef = useRef(false);
  const gpsRef = useRef({ latitude: 0, longitude: 0 });
  const captureTrackRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<FaceGuide | null>(null);
  const progressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const holdMissesRef = useRef(0);
  const lastGoodAtRef = useRef(0);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState(true);
  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const [guide, setGuide] = useState<FaceGuide | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [captureWidth, setCaptureWidth] = useState(0);
  const [isVerifyingGPS, setIsVerifyingGPS] = useState(true);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);

  const stopCamera = useCallback(() => {
    detectCancelRef.current = true;
    if (detectRafRef.current) {
      window.cancelAnimationFrame(detectRafRef.current);
      detectRafRef.current = null;
    }
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startFaceLoop = useCallback(() => {
    if (detectRafRef.current) {
      window.cancelAnimationFrame(detectRafRef.current);
      detectRafRef.current = null;
    }

    detectCancelRef.current = false;
    progressRef.current = 0;
    targetProgressRef.current = 0;
    holdMissesRef.current = 0;
    lastGoodAtRef.current = 0;
    setScanProgress(0);
    setIsFaceDetected(false);

    let inFlight = false;
    let lastRun = 0;

    const tick = async (now: number) => {
      if (detectCancelRef.current) return;
      detectRafRef.current = window.requestAnimationFrame(tick);
      if (inFlight || now - lastRun < 140) return;

      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || !overlay || video.readyState < 2 || video.videoWidth < 8) {
        return;
      }

      lastRun = now;
      inFlight = true;
      try {
        const detector = await getSharedFaceDetector();
        if (detectCancelRef.current) return;

        const boxes = detector ? await detector.detect(video, now) : [];
        if (detectCancelRef.current) return;

        const guideNow = centerFaceGuide(overlay);
        guideRef.current = guideNow;
        const best = pickBestFaceBox(boxes);
        const tracked = best
          ? faceBoxToOverlayRect(video, best, overlay, true)
          : null;
        const overlayRect = overlay.getBoundingClientRect();
        const structured = !detector
          ? detectStructuredFaceInGuide(
              video,
              new DOMRect(
                overlayRect.left + guideNow.x,
                overlayRect.top + guideNow.y,
                guideNow.width,
                guideNow.height,
              ),
              true,
            )
          : false;
        const score = tracked
          ? scoreFaceInGuide(tracked, guideNow)
          : structured
            ? 0.9
            : 0;
        const seenAt = performance.now();
        if (score >= 0.7) {
          lastGoodAtRef.current = seenAt;
          holdMissesRef.current = 0;
          targetProgressRef.current = 100;
        } else if (seenAt - lastGoodAtRef.current < 450) {
          holdMissesRef.current = 0;
        } else {
          holdMissesRef.current += 1;
          if (holdMissesRef.current >= 3) {
            targetProgressRef.current = 0;
          }
        }
      } catch {
        if (!detectCancelRef.current) {
          targetProgressRef.current = Math.max(0, targetProgressRef.current - 24);
        }
      } finally {
        inFlight = false;
      }
    };

    detectRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const startCamera = useCallback(async () => {
    setIsStartingCamera(true);
    setCameraError(null);

    const constraints: MediaStreamConstraints[] = [
      { video: { facingMode: { exact: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: { facingMode: "user" }, audio: false },
      { video: true, audio: false },
    ];

    void getSharedFaceDetector();

    let lastError: unknown = null;
    for (const constraint of constraints) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraint);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        startFaceLoop();
        setIsStartingCamera(false);
        return;
      } catch (error) {
        lastError = error;
      }
    }

    const message =
      lastError instanceof Error
        ? lastError.message
        : "Izinkan akses kamera untuk mengambil foto presensi.";
    setCameraError(message);
    setIsStartingCamera(false);
  }, [startFaceLoop]);

  useEffect(() => {
    void startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  useEffect(() => {
    const updateGuide = () => {
      const overlay = overlayRef.current;
      if (!overlay || overlay.clientWidth < 8) return;
      const next = centerFaceGuide(overlay);
      guideRef.current = next;
      setGuide(next);
    };

    updateGuide();
    const overlay = overlayRef.current;
    const observer = overlay ? new ResizeObserver(updateGuide) : null;
    if (overlay) observer?.observe(overlay);
    window.addEventListener("resize", updateGuide);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateGuide);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = progressRef.current;
      const target = targetProgressRef.current;
      const delta = target - current;
      const speed = delta > 0 ? 160 : 36;
      const next =
        current + Math.sign(delta) * Math.min(Math.abs(delta), speed * dt);
      progressRef.current = next;
      const rounded = Math.round(next);
      setScanProgress((prev) => (prev === rounded ? prev : rounded));
      const ready = next >= 99.5;
      setIsFaceDetected((prev) => (prev === ready ? prev : ready));
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const node = captureTrackRef.current;
    if (!node) return;
    const measure = () => setCaptureWidth(node.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsVerifyingGPS(true);

    void getStudentCheckInGps().then((coords) => {
      if (cancelled) return;
      gpsRef.current = {
        latitude: coords.latitude,
        longitude: coords.longitude,
      };
      setGpsVerified(true);
      setIsVerifyingGPS(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCapture = async () => {
    if (isCapturing || !gpsVerified || cameraError || !isFaceDetected) return;

    if (!sessionId) {
      toast.error(t("student_scan_no_session"), {
        description: t("student_scan_no_session_desc"),
      });
      return;
    }

    const video = videoRef.current;
    const overlay = overlayRef.current;
    const oval = guideRef.current ? guideToOval(guideRef.current) : null;
    if (!video || !overlay || !oval) return;

    setIsCapturing(true);
    try {
      const blob = await cropFaceSelfie(video, overlay, oval);
      const photoFile = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      const formData = new FormData();
      formData.append("selfie", photoFile, "selfie.jpg");
      formData.append("latitude", String(gpsRef.current.latitude));
      formData.append("longitude", String(gpsRef.current.longitude));
      formData.append("lat", String(gpsRef.current.latitude));
      formData.append("lng", String(gpsRef.current.longitude));

      const response = await checkInMutation.mutateAsync({
        sessionId,
        payload: formData,
      });

      const payload =
        response && typeof response === "object" && "data" in response
          ? (response as { data?: Record<string, unknown>; message?: string }).data
          : (response as Record<string, unknown> | undefined);
      const session =
        payload && typeof payload.session === "object"
          ? (payload.session as Record<string, unknown>)
          : undefined;
      const apiMessage =
        (response &&
          typeof response === "object" &&
          typeof (response as { message?: unknown }).message === "string" &&
          (response as { message: string }).message) ||
        (typeof payload?.message === "string" ? payload.message : "");
      const sessionName =
        (typeof session?.name === "string" && session.name) ||
        (typeof session?.title === "string" && session.title) ||
        sessionTitle;
      const sessionDate =
        (typeof session?.session_date === "string" && session.session_date) ||
        (typeof session?.date === "string" && session.date) ||
        todayIso;

      setResult({
        success: true,
        message: apiMessage || t("student_scan_already"),
        sessionName,
        sessionDate,
      });
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      const rawMsg = String((error as { message?: string })?.message || "").toLowerCase();
      const alreadyChecked =
        status === 409 ||
        rawMsg.includes("sudah") ||
        rawMsg.includes("already") ||
        rawMsg.includes("conflict") ||
        rawMsg.includes("tercatat");

      if (alreadyChecked) {
        setResult({
          success: true,
          message: t("student_scan_already"),
          sessionName: sessionTitle,
          sessionDate: todayIso,
        });
        return;
      }

      setResult({
        success: false,
        message: formatAttendanceErrorMessage(
          error,
          "Gagal mencatat presensi. Coba lagi.",
        ),
      });
    } finally {
      setIsCapturing(false);
    }
  };

  const canCapture =
    Boolean(sessionId) &&
    gpsVerified &&
    isFaceDetected &&
    !isCapturing &&
    !cameraError &&
    !result;

  return (
    <div className="relative flex h-[100dvh] w-full select-none flex-col overflow-hidden bg-black font-sans text-white">
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-950">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full scale-x-[-1] object-cover"
        />
      </div>
      <div ref={overlayRef} className="pointer-events-none absolute inset-0 z-10">
        {guide && !result && (
          <FaceGuideFrame guide={guide} progress={scanProgress} />
        )}
      </div>

      <div className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pb-6 pt-[calc(var(--safe-top)+0.75rem)]">
        <button
          type="button"
          onClick={goBack}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white shadow-md backdrop-blur-md transition-all hover:bg-black/60 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <h1 className="text-sm font-bold tracking-tight text-white drop-shadow-md">
            {t("student_scan_face_title")}
          </h1>
          <span className="text-[10px] font-medium text-white drop-shadow-sm">
            {sessionTitle}
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToQr}
          title={t("student_scan_switch_qr")}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-md transition-all hover:bg-black/60 active:scale-95"
        >
          <QrCode className="h-5 w-5" />
        </button>
      </div>

      {isStartingCamera && !cameraError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-md">
          <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#C91D2E]" />
          <p className="text-sm font-medium text-white/80">Membuka kamera...</p>
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 p-6 backdrop-blur-md">
          <div className="max-w-sm rounded-3xl border border-rose-500/30 bg-slate-900 p-6 text-center shadow-2xl">
            <AlertCircle className="mx-auto mb-3 h-12 w-12 text-rose-400" />
            <h3 className="mb-1 text-sm font-bold text-white">Akses Kamera Diperlukan</h3>
            <p className="mb-4 text-xs text-rose-200">{cameraError}</p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-rose-500 active:scale-95"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      <div className="relative z-20 mt-auto bg-linear-to-t from-black/80 via-black/25 to-transparent">
        <div className="mx-auto flex w-full max-w-sm flex-col px-5 pt-28 pb-[calc(var(--safe-bottom)+0.85rem)]">
          {!sessionId && !isSessionsLoading && (
            <p className="mb-2.5 text-center text-[11px] font-medium text-amber-200">
              {t("student_scan_no_session")}
            </p>
          )}

          <div className="mb-3 flex justify-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={
                  isVerifyingGPS ? "gps-wait" : gpsVerified ? "gps-ok" : "gps-fail"
                }
                initial={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 6 }}
                transition={
                  reduceMotion
                    ? { duration: 0.12 }
                    : { type: "spring", stiffness: 460, damping: 18, mass: 0.7 }
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/20 px-3 py-1.5 text-[11px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_8px_20px_rgba(0,0,0,0.18)] backdrop-blur-xl"
              >
                {isVerifyingGPS ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : gpsVerified ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" />
                )}
                {isVerifyingGPS
                  ? t("student_scan_gps_checking")
                  : gpsVerified
                    ? t("student_scan_gps_ok")
                    : t("student_scan_gps_fail")}
              </motion.span>
            </AnimatePresence>
          </div>

          <motion.div
            className="mb-3"
            initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduceMotion
                ? { duration: 0.12 }
                : { type: "spring", stiffness: 380, damping: 24, mass: 0.8 }
            }
          >
            <div className="mb-2 flex items-center justify-between text-[13px] font-semibold text-white drop-shadow-md">
              <span>
                {scanProgress >= 100
                  ? t("student_scan_face_ready")
                  : scanProgress > 0
                    ? t("student_scan_ai_progress")
                    : t("student_scan_look_camera")}
              </span>
              <span className="tabular-nums">{scanProgress}%</span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-white/35"
              role="progressbar"
              aria-valuenow={scanProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("student_scan_ai_progress")}
            >
              <div
                className="relative h-full w-full origin-left overflow-hidden rounded-full"
                style={{ transform: `scaleX(${Math.max(scanProgress, 0) / 100})` }}
              >
                <div className="absolute inset-0 bg-linear-to-r from-[#9B1422] via-[#C91D2E] to-[#f87171]" />
                {!reduceMotion && scanProgress > 0 && (
                  <motion.div
                    className="absolute inset-y-0 w-2/5 bg-linear-to-r from-transparent via-white/70 to-transparent"
                    animate={{ x: ["-140%", "360%"] }}
                    transition={{
                      duration: scanProgress >= 100 ? 2.1 : 1.15,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                )}
              </div>
            </div>
          </motion.div>

          <div ref={captureTrackRef} className="w-full">
            <ExpandingCaptureButton
              open={scanProgress >= 100}
              fullWidth={captureWidth}
              disabled={!canCapture}
              busy={isCapturing}
              label={t("student_scan_capture")}
              busyLabel={t("student_scan_processing")}
              reduceMotion={reduceMotion}
              onClick={() => void handleCapture()}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            key="face-checkin-result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-end justify-center bg-black/78 p-4 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="w-full max-w-sm rounded-[28px] border border-white/15 bg-black/80 p-6 text-center shadow-[0_-18px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]"
            >
              {result.success ? (
                <>
                  <div className="relative mx-auto mb-4 h-24 w-24">
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0.7 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border border-white/50"
                    />
                    <motion.div
                      initial={{ scale: 0.45, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 16 }}
                      className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white text-black"
                    >
                      <CheckCircle2 className="h-12 w-12" />
                    </motion.div>
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    {t("student_scan_success")}
                  </h3>
                  <p className="mt-2 px-2 text-[13px] leading-relaxed text-white/65">
                    {result.message}
                  </p>
                  {result.sessionName && (
                    <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3 text-left">
                      <span className="block text-[10px] font-medium tracking-wider text-white/45 uppercase">
                        Sesi latihan
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-white">
                        {result.sessionName}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col space-y-2 pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        const rawDate = result.sessionDate;
                        if (rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
                          router.push(`/siswa/jadwal?date=${rawDate.substring(0, 10)}`);
                          return;
                        }
                        router.push("/siswa/jadwal");
                      }}
                      className="w-full cursor-pointer rounded-2xl bg-white py-3.5 text-sm font-semibold text-black transition-transform active:scale-[0.98]"
                    >
                      {t("student_scan_see_schedule")}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/siswa/dashboard")}
                      className="w-full cursor-pointer py-3 text-xs font-medium text-white/55 hover:text-white"
                    >
                      {t("student_scan_home")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white">
                    <AlertCircle className="h-10 w-10" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    {t("student_scan_failed")}
                  </h3>
                  <p className="mt-2 px-2 text-[13px] leading-relaxed text-white/65">
                    {result.message}
                  </p>
                  <div className="flex flex-col space-y-2 pt-5">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="flex w-full cursor-pointer items-center justify-center space-x-2 rounded-2xl bg-white py-3.5 text-sm font-semibold text-black transition-transform active:scale-[0.98]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>{t("student_scan_retry")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSwitchToQr}
                      className="w-full cursor-pointer py-3 text-xs font-medium text-white/55 hover:text-white"
                    >
                      {t("student_scan_switch_qr")}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
