/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Flashlight,
  RefreshCw,
  AlertCircle,
  Keyboard,
  Loader2,
  ScanFace,
} from "lucide-react";
import { useScanAttendanceQr } from "@/lib/api/students/use-students";
import { isAttendanceAlreadyRecorded } from "@/lib/api/students/self-attendance.utils";
import { useTranslation } from "@/store/i18n-store";
import { GlassBottomSheet } from "@/components/ui/glass-bottom-sheet";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

function createScanAudio() {
  let ctx: AudioContext | null = null;
  const nodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];

  const getCtx = () => {
    if (typeof window === "undefined") return null;
    const AC =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  };

  const stopAll = () => {
    const audio = ctx;
    nodes.splice(0).forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(audio?.currentTime ?? 0);
        gain.gain.setValueAtTime(0, audio?.currentTime ?? 0);
        osc.stop();
      } catch {
        // already stopped
      }
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // already disconnected
      }
    });
  };

  const tone = (
    frequency: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    delay = 0,
  ) => {
    const audio = getCtx();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(gainValue, start + 0.01);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
    nodes.push({ osc, gain });
    osc.onended = () => {
      const index = nodes.findIndex((node) => node.osc === osc);
      if (index >= 0) nodes.splice(index, 1);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // already disconnected
      }
    };
  };

  return {
    unlock: getCtx,
    stopAll,
    tick: () => {
      stopAll();
      tone(1760, 0.06, "square", 0.06);
    },
    success: () => {
      stopAll();
      tone(880, 0.1, "sine", 0.14);
      tone(1320, 0.16, "sine", 0.16, 0.09);
    },
    error: () => {
      stopAll();
      tone(220, 0.18, "sine", 0.08);
    },
  };
}

const scanAudio = createScanAudio();

type CameraPermission = "granted" | "prompt" | "denied";

async function queryCameraPermission(): Promise<CameraPermission> {
  if (typeof navigator === "undefined") return "prompt";

  try {
    const status = await navigator.permissions.query({
      name: "camera" as PermissionName,
    });
    if (status.state === "granted" || status.state === "denied") {
      return status.state;
    }
    return "prompt";
  } catch {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");
      if (cameras.length === 0) return "denied";
      if (cameras.some((device) => Boolean(device.label))) return "granted";
      return "prompt";
    } catch {
      return "prompt";
    }
  }
}

function isCameraPermissionDenied(err: unknown) {
  const text = [
    err instanceof Error ? err.name : "",
    err instanceof Error ? err.message : "",
    typeof err === "string" ? err : "",
    String(err ?? ""),
  ].join(" ");
  return /notallowed|permission denied|permission-denied|not allowed|denied/i.test(
    text,
  );
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function openAppCameraSettings() {
  if (typeof window === "undefined") return;
  if (isIosDevice()) {
    window.location.href = "app-settings:";
  }
}

interface QrScannerViewProps {
  onSwitchToFace: () => void;
}

export function QrScannerView({ onSwitchToFace }: QrScannerViewProps) {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const scanMutation = useScanAttendanceQr();
  const { t } = useTranslation();

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);
  const [cameraLive, setCameraLive] = useState(false);
  const [showPermissionSheet, setShowPermissionSheet] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [scanResult, setScanResult] = useState<{
    success: boolean;
    message: string;
    data?: any;
  } | null>(null);

  // Manual input modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualToken, setManualToken] = useState("");

  // Torch / Flashlight state
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  // Html5Qrcode instance reference
  const scannerRef = useRef<any>(null);
  const isScanningRef = useRef(false);
  const processingRef = useRef(false);
  const startingRef = useRef(false);
  const qrRegionId = "student-qr-reader";

  // Keep CSS overlay and html5-qrcode qrbox on the same pixel size
  // across desktop (landscape) and mobile (portrait).
  const getScanBoxSize = () => {
    if (typeof window === "undefined") return 256;
    const minViewport = Math.min(window.innerWidth, window.innerHeight);
    return Math.round(Math.min(minViewport * 0.7, 288));
  };

  const handleProcessQr = async (rawCode: string, isManual = false) => {
    if (!rawCode) return;
    if (!isManual && (!isScanningRef.current || processingRef.current)) {
      return;
    }
    if (scanMutation.isPending) return;

    processingRef.current = true;
    isScanningRef.current = false;

    scanAudio.unlock();
    scanAudio.tick();
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(80);
    }

    // Try to extract clean token string
    let token = rawCode.trim();

    // 1. If encoded as JSON string (e.g. {"qr_token": "..."} or {"session_id": "..."})
    if (token.startsWith("{") && token.endsWith("}")) {
      try {
        const parsed = JSON.parse(token);
        if (typeof parsed === "object" && parsed !== null) {
          token =
            parsed.qr_token ||
            parsed.session_id ||
            parsed.code ||
            parsed.token ||
            parsed.attendance_qr_code ||
            token;
        }
      } catch {
        // ignore json parse error
      }
    }

    // 2. If encoded as a URL (e.g. https://.../scan?qr_token=... or /scan/TOKEN)
    if (token.startsWith("http://") || token.startsWith("https://") || token.startsWith("/")) {
      try {
        const url = token.startsWith("/")
          ? new URL(`https://ssb.local${token}`)
          : new URL(token);
        const queryToken =
          url.searchParams.get("qr_token") ||
          url.searchParams.get("token") ||
          url.searchParams.get("code") ||
          url.searchParams.get("qr_code");
        if (queryToken) {
          token = queryToken;
        } else {
          const segments = url.pathname.split("/").filter(Boolean);
          if (segments.length > 0) {
            token = segments[segments.length - 1];
          }
        }
      } catch {
        // keep token as is
      }
    }

    token = String(token).trim();

    scanMutation.mutate(token, {
      onSuccess: (res: any) => {
        processingRef.current = false;
        const message = res?.message || "Presensi kehadiran berhasil dicatat!";
        scanAudio.success();
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([40, 40, 120]);
        }
        setScanResult({
          success: true,
          message,
          data: res?.data,
        });
        toast.success("Presensi tercatat", { description: message });
      },
      onError: (err: any) => {
        processingRef.current = false;

        // Sudah tercatat hadir/terlambat di sesi ini: bukan kegagalan.
        if (isAttendanceAlreadyRecorded(err)) {
          scanAudio.success();
          const message = t("student_scan_already");
          setScanResult({ success: true, message });
          toast.success(t("student_scan_success"), { description: message });
          return;
        }

        scanAudio.error();
        console.warn("[Detail Error Scan dari Backend Laravel]:", err?.data || err?.message || err);
        
        let message = err?.message || "QR atau kode presensi tidak valid.";
        if (err?.data?.errors && typeof err.data.errors === "object") {
          const firstKey = Object.keys(err.data.errors)[0];
          if (firstKey && Array.isArray(err.data.errors[firstKey]) && err.data.errors[firstKey][0]) {
            message = err.data.errors[firstKey][0];
          }
        } else if (err?.data?.message) {
          message = err.data.message;
        }

        setScanResult({
          success: false,
          message,
        });
        toast.error("Presensi gagal", { description: message });
      },
    });
  };

  const handleProcessQrRef = useRef(handleProcessQr);

  useEffect(() => {
    handleProcessQrRef.current = handleProcessQr;
  });

  const restartScanner = async () => {
    scanAudio.stopAll();
    processingRef.current = false;
    isScanningRef.current = true;
    setScanResult(null);
    if (!cameraLive) {
      initScanner();
    }
  };

  const stopScanner = async () => {
    isScanningRef.current = false;
    processingRef.current = false;
    scanAudio.stopAll();
    setCameraLive(false);
    setHasTorch(false);
    setIsTorchOn(false);

    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (!scanner) return;

    try {
      if (scanner.isScanning) await scanner.stop();
    } catch {
      // already stopped
    }
    try {
      await scanner.clear();
    } catch {
      // ignore cleanup errors
    }
  };

  const startHtml5Scanner = async () => {
    await stopScanner();

    const html5QrCode = new Html5Qrcode(qrRegionId, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
      experimentalFeatures: {
        useBarCodeDetectorIfSupported: true, // Native BarcodeDetector di Chrome/Android sangat cepat, fallback ke ZXing jika tidak didukung
      },
    });
    scannerRef.current = html5QrCode;

    const scannerConfig = {
      fps: 15, // 15 FPS untuk pemindaian responsif tanpa lag
    };

    const onDecoded = (decodedText: string) => {
      console.log("[QR Scanner] Berhasil deteksi QR:", decodedText);
      handleProcessQrRef.current(decodedText);
    };

    // Pastikan flag scanning sudah aktif sebelum frame pertama dibaca
    isScanningRef.current = true;
    processingRef.current = false;

    const startWith = (camera: string | MediaTrackConstraints) =>
      html5QrCode.start(camera, scannerConfig, onDecoded, () => {});

    try {
      // 1. Utamakan kamera belakang (environment)
      await startWith({ facingMode: "environment" });
    } catch {
      try {
        const cameras = await Html5Qrcode.getCameras().catch(() => []);
        const preferred =
          cameras.find((camera) =>
            /back|rear|environment|belakang/i.test(camera.label),
          ) ?? cameras[cameras.length - 1] ?? cameras[0];

        if (preferred?.id) {
          await startWith(preferred.id);
        } else {
          await startWith({ facingMode: "user" });
        }
      } catch {
        await startWith({ facingMode: "user" });
      }
    }

    setCameraLive(true);
    setPermissionBlocked(false);
    setCameraError(null);
    setShowPermissionSheet(false);

    try {
      const track = (html5QrCode as any).getRunningTrackCameraCapabilities?.();
      if (track && track.torchFeature && track.torchFeature().isSupported()) {
        setHasTorch(true);
      }
    } catch {
      // torch check optional
    }
  };

  const failCameraAccess = async (err?: unknown) => {
    await stopScanner();
    const blocked = !err || isCameraPermissionDenied(err);
    setPermissionBlocked(blocked);
    setCameraError(
      blocked
        ? "Izin kamera masih mati. Ketuk Izinkan kamera supaya HP minta izin lagi."
        : "Kamera tidak bisa dibuka di perangkat ini.",
    );
    setShowPermissionSheet(true);
    setIsInitializing(false);
  };

  const initScanner = async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    setIsCheckingPermission(false);
    setIsInitializing(true);
    scanAudio.unlock();

    try {
      await startHtml5Scanner();
      setIsInitializing(false);
    } catch (err: unknown) {
      await failCameraAccess(err);
    } finally {
      startingRef.current = false;
    }
  };

  const requestCameraAccess = () => {
    if (startingRef.current || isInitializing) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      void failCameraAccess();
      return;
    }

    scanAudio.unlock();
    setIsInitializing(true);
    setCameraError(null);

    // Must run in the same tick as the tap, or Chrome will not show the prompt.
    // Same tap = system permission dialog. Keep constraints simple so iOS/Android
    // show the native prompt instead of failing silently.
    const permissionProbe = navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });

    startingRef.current = true;

    void permissionProbe
      .then(async (stream) => {
        stream.getTracks().forEach((track) => track.stop());
        await startHtml5Scanner();
        setIsInitializing(false);
      })
      .catch(async (err: unknown) => {
        await failCameraAccess(err);
      })
      .finally(() => {
        startingRef.current = false;
      });
  };

  const openManualSheet = () => {
    setShowPermissionSheet(false);
    processingRef.current = false;
    setShowManualModal(true);
  };

  useEffect(() => {
    const unlock = () => scanAudio.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });

    let cancelled = false;
    let permissionStatus: PermissionStatus | null = null;

    const boot = async () => {
      const status = await queryCameraPermission();
      if (cancelled) return;
      setIsCheckingPermission(false);

      if (status === "granted") {
        await initScanner();
        return;
      }

      setPermissionBlocked(status === "denied");
      setShowPermissionSheet(true);
    };

    boot();

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (startingRef.current) return;
      void queryCameraPermission().then((status) => {
        if (status === "granted") {
          setPermissionBlocked(false);
          void initScanner();
        }
      });
    };
    document.addEventListener("visibilitychange", onVisible);

    navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((result) => {
        permissionStatus = result;
        result.onchange = () => {
          if (result.state === "granted") {
            setPermissionBlocked(false);
            setShowPermissionSheet(false);
            initScanner();
          }
          if (result.state === "denied") {
            stopScanner();
            setPermissionBlocked(true);
            setShowPermissionSheet(true);
          }
        };
      })
      .catch(() => {
        // Safari / older browsers skip permission events
      });

    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unlock);
      document.removeEventListener("visibilitychange", onVisible);
      if (permissionStatus) permissionStatus.onchange = null;
      isScanningRef.current = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().then(() => {
              scannerRef.current?.clear();
            });
          } else {
            scannerRef.current.clear();
          }
        } catch {
          // ignore unmount errors
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTorch = async () => {
    if (!scannerRef.current) return;
    try {
      const nextState = !isTorchOn;
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: nextState }],
      });
      setIsTorchOn(nextState);
    } catch {
      toast.error("Lampu kilat tidak didukung pada perangkat ini");
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const token = manualToken.trim();
    if (!token) {
      toast.error("Masukkan kode token presensi");
      return;
    }
    setShowManualModal(false);
    handleProcessQr(token, true);
  };

  return (
    <div className="flex flex-col w-full h-dvh bg-slate-950 text-white overflow-hidden relative font-sans select-none">
      {/* SCANNER OVERLAY / HEADER */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/40 to-transparent px-5 pb-5 pt-[calc(var(--safe-top)+0.75rem)]">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-bold text-sm tracking-wide text-white drop-shadow">
            Scan QR Presensi
          </span>
          <span className="text-[11px] text-sky-300 font-medium">
            Liga Top Skor
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onSwitchToFace}
            title="Scan wajah"
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
          >
            <ScanFace className="w-5 h-5" />
          </button>
          {hasTorch && (
            <button
              onClick={toggleTorch}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border ${
                isTorchOn
                  ? "bg-amber-400 text-slate-900 border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.5)]"
                  : "bg-black/40 backdrop-blur-md text-white border-white/10"
              }`}
            >
              <Flashlight className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={openManualSheet}
            title="Input Manual"
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
          >
            <Keyboard className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CAMERA VIEWFINDER CONTAINER */}
      <div className="absolute inset-0 z-0 bg-slate-950 flex items-center justify-center overflow-hidden">
        {/* DOM element where html5-qrcode mounts */}
        <div id={qrRegionId} className="w-full h-full" />

        {/* LOADING INDICATOR */}
        {(isInitializing || isCheckingPermission) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-md">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin mb-3" />
            <p className="text-sm font-medium text-white/80">
              {isCheckingPermission ? "Menyiapkan kamera..." : "Membuka kamera..."}
            </p>
          </div>
        )}

        {!cameraLive && !isInitializing && !isCheckingPermission && !scanResult && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-white/8 border border-white/15 flex items-center justify-center mb-4">
              <CameraOff className="w-8 h-8 text-white/80" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight text-white mb-2">
              Kamera mati
            </h3>
            <p className="text-[13px] text-white/55 max-w-xs mb-6 leading-relaxed">
              {cameraError ||
                "Izinkan kamera untuk scan QR, atau masukkan kode presensi manual."}
            </p>
            <div className="flex flex-col w-full max-w-xs space-y-3">
              <button
                onClick={requestCameraAccess}
                className="w-full py-3.5 bg-white text-black rounded-2xl font-semibold text-sm flex items-center justify-center space-x-2 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Izinkan kamera</span>
              </button>
              <button
                onClick={openManualSheet}
                className="w-full py-3 text-white/55 hover:text-white font-medium text-sm flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Keyboard className="w-4 h-4" />
                <span>Input kode manual</span>
              </button>
            </div>
          </div>
        )}

        {cameraLive && !isInitializing && !scanResult && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            <div className="relative w-[min(70vmin,18rem)] h-[min(70vmin,18rem)] rounded-3xl border-2 border-white/20 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] overflow-hidden">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-2xl" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-2xl" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-2xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-2xl" />

              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent animate-[scan_2s_ease-in-out_infinite]" />
            </div>

            <div className="mt-8 px-6 text-center max-w-xs">
              <p className="text-xs text-white/90 font-medium leading-relaxed drop-shadow-md bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                Arahkan kamera ke QR Code yang ditampilkan oleh pelatih
              </p>
            </div>
          </div>
        )}
      </div>

      {/* SCANNING / PROCESSING LOADING STATE */}
      {scanMutation.isPending && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center mb-4">
            <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            Memverifikasi Presensi...
          </h3>
          <p className="text-xs text-slate-300">
            Sedang mencatat kehadiran Anda ke sistem
          </p>
        </div>
      )}

      {/* RESULT OVERLAY */}
      <AnimatePresence>
        {scanResult && !scanMutation.isPending && (
          <motion.div
            key="scan-result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-end sm:items-center justify-center bg-black/78 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="w-full max-w-sm bg-black/80 border border-white/15 rounded-[28px] p-6 text-center shadow-[0_-18px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]"
            >
              {scanResult.success ? (
                <>
                  <div className="relative w-24 h-24 mx-auto mb-4">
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
                      className="relative w-24 h-24 rounded-full bg-white text-black flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 80 80"
                        className="w-12 h-12"
                        fill="none"
                        aria-hidden
                      >
                        <motion.path
                          d="M22 42 L35 55 L58 27"
                          stroke="currentColor"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ delay: 0.16, duration: 0.38, ease: "easeOut" }}
                        />
                      </svg>
                    </motion.div>
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    Presensi tercatat
                  </h3>
                  <p className="mt-2 text-[13px] text-white/65 leading-relaxed px-2">
                    {scanResult.message}
                  </p>

                  {scanResult.data?.session?.name && (
                    <div className="mt-4 bg-white/5 rounded-2xl p-3 border border-white/10 text-left">
                      <span className="text-[10px] text-white/45 font-medium uppercase tracking-wider block">
                        Sesi latihan
                      </span>
                      <span className="text-sm font-semibold text-white block mt-0.5">
                        {scanResult.data.session.name}
                      </span>
                    </div>
                  )}

                  <div className="pt-5 flex flex-col space-y-2">
                    <button
                      onClick={() => {
                        const rawDate =
                          scanResult?.data?.session?.session_date ||
                          scanResult?.data?.session?.date ||
                          scanResult?.data?.attendance?.session_date ||
                          scanResult?.data?.attendance?.date ||
                          scanResult?.data?.session_date ||
                          scanResult?.data?.date;
                        if (rawDate && typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
                          router.push(`/siswa/jadwal?date=${rawDate.substring(0, 10)}`);
                        } else {
                          router.push("/siswa/jadwal");
                        }
                      }}
                      className="w-full py-3.5 bg-white text-black rounded-2xl font-semibold text-sm active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      Lihat jadwal
                    </button>
                    <button
                      onClick={() => router.push("/siswa/dashboard")}
                      className="w-full py-3 text-white/55 hover:text-white text-xs font-medium cursor-pointer"
                    >
                      Kembali ke beranda
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-white/8 border border-white/15 text-white flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    Presensi gagal
                  </h3>
                  <p className="mt-2 text-[13px] text-white/65 leading-relaxed px-2">
                    {scanResult.message}
                  </p>

                  <div className="pt-5 flex flex-col space-y-2">
                    <button
                      onClick={restartScanner}
                      className="w-full py-3.5 bg-white text-black rounded-2xl font-semibold text-sm active:scale-[0.98] transition-transform cursor-pointer flex items-center justify-center space-x-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Pindai ulang</span>
                    </button>
                    <button
                      onClick={() => {
                        setScanResult(null);
                        openManualSheet();
                      }}
                      className="w-full py-3 text-white/55 hover:text-white text-xs font-medium cursor-pointer"
                    >
                      Input kode manual
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <GlassBottomSheet
        open={showPermissionSheet && !showManualModal}
        onClose={() => setShowPermissionSheet(false)}
        labelledBy="camera-permission-title"
      >
        <div className="pb-[env(safe-area-inset-bottom)]">
          <h3
            id="camera-permission-title"
            className="text-[22px] font-semibold tracking-tight text-white pr-8"
          >
            {permissionBlocked ? "Izin kamera ditolak" : "Izinkan kamera"}
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
            {permissionBlocked
              ? "Ketuk Izinkan kamera. HP akan langsung minta izin. Kalau tidak muncul, nyalakan kamera di Pengaturan HP untuk Liga Top Skor, lalu ketuk lagi."
              : "Ketuk Izinkan kamera. HP akan langsung minta izin — pilih Izinkan, kamera nyala."}
          </p>

          <button
            type="button"
            onClick={requestCameraAccess}
            disabled={isInitializing}
            className="mt-5 w-full py-3.5 rounded-2xl bg-white text-black text-sm font-semibold tracking-wide disabled:opacity-40 active:scale-[0.98] transition-transform cursor-pointer"
          >
            {isInitializing ? "Meminta izin..." : "Izinkan kamera"}
          </button>
          {permissionBlocked && isIosDevice() && (
            <button
              type="button"
              onClick={openAppCameraSettings}
              className="mt-2 w-full py-3 text-[13px] font-medium text-white hover:text-white/80 cursor-pointer"
            >
              Buka pengaturan HP
            </button>
          )}
          <button
            type="button"
            onClick={openManualSheet}
            className="mt-3 w-full py-2 text-[13px] font-medium text-white/55 hover:text-white cursor-pointer"
          >
            Pakai kode manual
          </button>
        </div>
      </GlassBottomSheet>

      <GlassBottomSheet
        open={showManualModal}
        onClose={() => setShowManualModal(false)}
        labelledBy="manual-presensi-title"
      >
        <form
          onSubmit={handleManualSubmit}
          className="pb-[env(safe-area-inset-bottom)]"
        >
          <h3
            id="manual-presensi-title"
            className="text-[22px] font-semibold tracking-tight text-white pr-8"
          >
            Kode presensi
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
            Tanya kode sesi ke pelatih, lalu ketik di sini.
          </p>

          <label htmlFor="manual-presensi-token" className="sr-only">
            Kode token presensi
          </label>
          <input
            id="manual-presensi-token"
            type="text"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="SESI-2026-XYZ123"
            autoFocus
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="mt-5 w-full px-4 py-3.5 rounded-2xl bg-black/35 text-white text-[15px] font-mono uppercase tracking-[0.18em] placeholder:text-white/25 placeholder:tracking-normal select-text border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] outline-none focus:border-white/55 focus:bg-black/50"
          />

          <button
            type="submit"
            disabled={scanMutation.isPending || !manualToken.trim()}
            className="mt-5 w-full py-3.5 rounded-2xl bg-white text-black text-sm font-semibold tracking-wide disabled:opacity-40 active:scale-[0.98] transition-transform cursor-pointer shadow-[0_8px_28px_rgba(255,255,255,0.12)]"
          >
            {scanMutation.isPending ? "Mengirim..." : "Kirim kode"}
          </button>
        </form>
      </GlassBottomSheet>

      {/* SCAN LASER KEYFRAME INLINE STYLE */}
      <style jsx global>{`
        @keyframes scan {
          0% {
            top: 0%;
            opacity: 0.8;
          }
          50% {
            top: 96%;
            opacity: 1;
          }
          100% {
            top: 0%;
            opacity: 0.8;
          }
        }

        #student-qr-reader {
          width: 100% !important;
          height: 100% !important;
          position: absolute !important;
          inset: 0 !important;
          border: none !important;
          overflow: hidden !important;
          background: #000000 !important;
        }

        #student-qr-reader video {
          position: absolute !important;
          top: 50% !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          min-width: 100% !important;
          min-height: 100% !important;
          width: auto !important;
          height: auto !important;
          max-width: none !important;
          max-height: none !important;
          border-radius: 0 !important;
        }

        #student-qr-reader canvas,
        #student-qr-reader div,
        #qr-shaded-region {
          display: none !important;
        }
      `}</style>
    </div>
  );
}
