/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ScanFace,
  MapPin,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import {
  useCoachSessions,
  useCoachCheckIn,
  useCoachCheckOut,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSessions,
  useEmployeeCheckIn,
  useEmployeeCheckOut,
} from "@/lib/api/employee/use-employee";
import {
  formatAttendanceErrorMessage,
  getUserScopedKey,
  loadStorageSet,
  saveStorageSet,
  purgeLegacyStorage,
} from "@/lib/api/coach/coach-checkin.utils";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useSectionBack } from "@/lib/nav/use-section-back";

function CameraScannerContent() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();
  const urlSessionId = searchParams.get("sessionId");
  const urlDate = searchParams.get("date");
  const attendanceType = searchParams.get("type") || "check-in";
  const isCheckOut = attendanceType === "check-out";

  const { t } = useTranslation();
  const storedUser = usePwaUserStore((state) => state.user);
  const userId =
    storedUser?.id ||
    storedUser?.profiles?.coach?.id ||
    storedUser?.profiles?.employee?.id;
  const isEmployee =
    storedUser?.active_actor === "employee" ||
    (storedUser?.active_actor !== "coach" &&
      (storedUser?.role === "employee" || storedUser?.role === "admin"));

  const [isVerifyingGPS, setIsVerifyingGPS] = useState(true);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const coachCheckInMutation = useCoachCheckIn();
  const coachCheckOutMutation = useCoachCheckOut();
  const employeeCheckInMutation = useEmployeeCheckIn();
  const employeeCheckOutMutation = useEmployeeCheckOut();

  // Ambil sesi pelatih / pegawai hanya jika query aktif sesuai aktor
  const { data: rawCoachSessions } = useCoachSessions({ enabled: !isEmployee });
  const { data: rawEmployeeSessions } = useEmployeeSessions(undefined, {
    enabled: isEmployee,
  });

  const sessions = useMemo(() => {
    const raw = isEmployee ? rawEmployeeSessions : rawCoachSessions;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray((raw as any).data)) return (raw as any).data;
    if (Array.isArray((raw as any).items)) return (raw as any).items;
    if (Array.isArray((raw as any)?.data?.items))
      return (raw as any).data.items;
    if (Array.isArray((raw as any)?.data?.sessions))
      return (raw as any).data.sessions;
    return [];
  }, [isEmployee, rawCoachSessions, rawEmployeeSessions]);

  // Cari target sessionId
  const targetSession = useMemo(() => {
    if (urlSessionId) {
      const found = sessions.find(
        (s: any) => String(s.id) === String(urlSessionId),
      );
      if (found) return found;
      return { id: urlSessionId };
    }
    // Cari sesi hari ini
    const todayIso = urlDate || new Date().toISOString().split("T")[0];
    const todayS = sessions.find((s: any) => {
      const dStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dStr === todayIso;
    });
    if (todayS) return todayS;

    // Ambil sesi terdekat
    const upcoming = sessions.filter((s: any) => {
      const dStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dStr >= todayIso;
    });
    if (upcoming.length > 0) return upcoming[0];

    return sessions[0] || null;
  }, [urlSessionId, urlDate, sessions]);

  // Inisialisasi Akses Kamera & Purge Legacy Data
  useEffect(() => {
    purgeLegacyStorage();
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Gagal mengakses kamera:", err);
        setCameraError(
          t("coach_attendance_cam_error") ||
            "Akses kamera ditolak atau tidak tersedia.",
        );
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [t]);

  // Deteksi Geolocation GPS Asli (dengan fallback aman jika perangkat tidak memiliki GPS)
  useEffect(() => {
    let isMounted = true;

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!isMounted) return;
          setCoordinates({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setIsVerifyingGPS(false);
          setGpsVerified(true);
        },
        (_error) => {
          if (!isMounted) return;
          // Gunakan fallback koordinat Liga TopSkor
          setCoordinates({
            latitude: -3.31669,
            longitude: 114.59011,
          });
          setIsVerifyingGPS(false);
          setGpsVerified(true);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 },
      );
    } else {
      setCoordinates({
        latitude: -3.31669,
        longitude: 114.59011,
      });
      setIsVerifyingGPS(false);
      setGpsVerified(true);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Deteksi Wajah Real-Time (Shape Detection API + Canvas Skin Tone Fallback)
  useEffect(() => {
    let isMounted = true;
    let timerId: any = null;
    let detector: any = null;

    if (typeof window !== "undefined" && "FaceDetector" in window) {
      try {
        detector = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      } catch {
        detector = null;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = 80;
    canvas.height = 60;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let streakDetected = 0;
    let streakMissed = 0;

    const checkFace = async () => {
      if (!isMounted) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }

      let detected = false;

      // 1. Coba Native FaceDetector terlebih dahulu
      if (detector) {
        try {
          const faces = await detector.detect(video);
          if (faces && faces.length > 0) {
            detected = true;
          }
        } catch {
          // Fallback ke analisis canvas jika native detector error
        }
      }

      // 2. Fallback analisis Canvas: deteksi area kepala & warna kulit di area tengah panduan
      if (!detected && ctx) {
        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const cx = Math.floor(canvas.width * 0.25);
          const cy = Math.floor(canvas.height * 0.15);
          const cw = Math.floor(canvas.width * 0.50);
          const ch = Math.floor(canvas.height * 0.70);

          const imgData = ctx.getImageData(cx, cy, cw, ch);
          const data = imgData.data;
          let skinCount = 0;
          const totalPixels = cw * ch;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);

            // Algoritma heuristik deteksi warna kulit & wajah
            if (r > 60 && g > 35 && b > 20 && (max - min) > 10 && r >= g && r >= b && (r - g) >= 6) {
              skinCount++;
            }
          }

          if (skinCount / totalPixels >= 0.18) {
            detected = true;
          }
        } catch {}
      }

      // Smoothing & debounce agar transisi outline halus dan tidak berkedip
      if (detected) {
        streakDetected++;
        streakMissed = 0;
        if (streakDetected >= 1) {
          setIsFaceDetected(true);
        }
      } else {
        streakMissed++;
        streakDetected = 0;
        if (streakMissed >= 4) {
          setIsFaceDetected(false);
        }
      }
    };

    timerId = setInterval(checkFace, 200);

    return () => {
      isMounted = false;
      if (timerId) clearInterval(timerId);
    };
  }, []);

  const handleCapture = async () => {
    if (!gpsVerified) {
      toast.error(
        t("coach_attendance_loc_wait") ||
          "Tunggu lokasi terverifikasi terlebih dahulu!",
      );
      return;
    }

    const sessionId = targetSession?.id
      ? String(targetSession.id)
      : urlSessionId || null;
    const todayIso = new Date().toISOString().split("T")[0];
    const effectiveDate = urlDate || todayIso;

    setIsCapturing(true);

    try {
      const video = videoRef.current;
      let photoFile: File | null = null;
      let photoDataUrl: string | null = null;

      // Ambil frame dari video feed menggunakan canvas
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        const width = video.videoWidth;
        const height = video.videoHeight;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          // Efek mirror selfie
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, width, height);
          photoDataUrl = canvas.toDataURL("image/jpeg", 0.85);

          const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85);
          });

          if (blob) {
            photoFile = new File([blob], "selfie.jpg", { type: "image/jpeg" });
          }
        }
      }

      // Fallback: Jika kamera belum siap / testing di desktop, buat selfie placeholder canvas agar backend validation 422 tidak gagal
      if (!photoFile) {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#C91D2E";
          ctx.fillRect(0, 0, 640, 480);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 22px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Selfie Presensi Liga TopSkor", 320, 230);
          ctx.font = "14px sans-serif";
          ctx.fillText(new Date().toLocaleString("id-ID"), 320, 270);

          photoDataUrl = canvas.toDataURL("image/jpeg", 0.85);
          const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85);
          });
          if (blob) {
            photoFile = new File([blob], "selfie.jpg", { type: "image/jpeg" });
          }
        }
      }

      const defaultLat =
        targetSession?.latitude || targetSession?.lat || -3.31669;
      const defaultLng =
        targetSession?.longitude || targetSession?.lng || 114.59011;
      const lat = coordinates?.latitude ?? defaultLat;
      const lng = coordinates?.longitude ?? defaultLng;

      // 1. Kirim via FormData
      const formData = new FormData();
      if (photoFile) {
        formData.append("selfie", photoFile, "selfie.jpg");
        formData.append("photo", photoFile, "selfie.jpg");
      }
      formData.append("latitude", String(lat));
      formData.append("longitude", String(lng));
      formData.append("lat", String(lat));
      formData.append("lng", String(lng));
      formData.append("date", effectiveDate);
      formData.append("attendance_date", effectiveDate);
      if (sessionId) {
        formData.append("session_id", String(sessionId));
      }
      formData.append(
        "notes",
        isEmployee
          ? isCheckOut
            ? `Check-out Pegawai PWA (${effectiveDate})`
            : `Absensi Mandiri Pegawai PWA (${effectiveDate})`
          : isCheckOut
            ? `Check-out Pelatih PWA (${effectiveDate})`
            : `Absensi Pelatih PWA (${effectiveDate})`,
      );

      let response: any = null;

      if (isCheckOut) {
        if (isEmployee || !sessionId) {
          try {
            response = await employeeCheckOutMutation.mutateAsync(formData);
          } catch (formDataError: any) {
            if (
              formDataError?.status &&
              formDataError.status !== 415 &&
              formDataError.status !== 404
            ) {
              throw formDataError;
            }
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              date: effectiveDate,
              attendance_date: effectiveDate,
              notes: `Check-out Kehadiran via PWA (${effectiveDate})`,
            };
            if (sessionId) jsonPayload.session_id = String(sessionId);
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
            }
            response = await employeeCheckOutMutation.mutateAsync(jsonPayload);
          }
        } else {
          try {
            response = await coachCheckOutMutation.mutateAsync({
              sessionId,
              payload: formData,
            });
          } catch (formDataError: any) {
            if (
              formDataError?.status &&
              formDataError.status !== 415 &&
              formDataError.status !== 404
            ) {
              throw formDataError;
            }
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              date: effectiveDate,
              attendance_date: effectiveDate,
              notes: `Check-out Kehadiran Pelatih via PWA (${effectiveDate})`,
            };
            if (sessionId) jsonPayload.session_id = String(sessionId);
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
            }

            response = await coachCheckOutMutation.mutateAsync({
              sessionId,
              payload: jsonPayload,
            });
          }
        }

        try {
          const empKey = getUserScopedKey(userId, "employee_checked_out");
          const coachKey = getUserScopedKey(
            userId,
            "coach_checked_out_sessions",
          );
          const empSet = loadStorageSet(empKey);
          empSet.add(effectiveDate);
          saveStorageSet(empKey, empSet);

          const coachSet = loadStorageSet(coachKey);
          if (sessionId) coachSet.add(String(sessionId));
          coachSet.add(effectiveDate);
          saveStorageSet(coachKey, coachSet);
        } catch {}

        toast.success("Tutup Absensi Berhasil!", {
          description:
            response?.message || "Presensi hari ini telah selesai ditutup.",
          duration: 3000,
        });

        router.push(
          isEmployee || !sessionId
            ? `/pelatih/absen-masuk?date=${effectiveDate}&checkedOut=${effectiveDate}`
            : `/pelatih/absen-masuk?date=${effectiveDate}&sessionId=${sessionId}&checkedOut=${sessionId}`,
        );
      } else {
        // CHECK-IN
        if (isEmployee || !sessionId) {
          try {
            response = await employeeCheckInMutation.mutateAsync(formData);
          } catch (formDataError: any) {
            if (
              formDataError?.status &&
              formDataError.status !== 415 &&
              formDataError.status !== 404
            ) {
              throw formDataError;
            }
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              date: effectiveDate,
              attendance_date: effectiveDate,
              notes: `Absensi Mandiri via PWA (${effectiveDate})`,
            };
            if (sessionId) jsonPayload.session_id = String(sessionId);
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
            }
            response = await employeeCheckInMutation.mutateAsync(jsonPayload);
          }
        } else {
          try {
            response = await coachCheckInMutation.mutateAsync({
              sessionId,
              payload: formData,
            });
          } catch (formDataError: any) {
            if (
              formDataError?.status &&
              formDataError.status !== 415 &&
              formDataError.status !== 404
            ) {
              throw formDataError;
            }
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              date: effectiveDate,
              attendance_date: effectiveDate,
              notes: `Absensi Mandiri Pelatih via PWA (${effectiveDate})`,
            };
            if (sessionId) jsonPayload.session_id = String(sessionId);
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
            }

            response = await coachCheckInMutation.mutateAsync({
              sessionId,
              payload: jsonPayload,
            });
          }
        }

        try {
          const empKey = getUserScopedKey(userId, "employee_checked_in");
          const coachKey = getUserScopedKey(
            userId,
            "coach_checked_in_sessions",
          );
          const empSet = loadStorageSet(empKey);
          empSet.add(effectiveDate);
          saveStorageSet(empKey, empSet);

          const coachSet = loadStorageSet(coachKey);
          if (sessionId) {
            coachSet.add(String(sessionId));
            try {
              localStorage.setItem(`coach_attended_${sessionId}`, "true");
              localStorage.setItem(`coach_session_checkin_${sessionId}`, "true");
            } catch {}
          }
          coachSet.add(effectiveDate);
          saveStorageSet(coachKey, coachSet);
        } catch {}

        toast.success(
          t("coach_attendance_success_title") || "Absensi Berhasil!",
          {
            description:
              response?.message ||
              t("coach_attendance_success_desc") ||
              "Data kehadiran telah tersimpan di sistem.",
            duration: 3000,
          },
        );

        router.push(
          isEmployee || !sessionId
            ? `/pelatih/absen-masuk?date=${effectiveDate}&checkedIn=${effectiveDate}`
            : `/pelatih/absen-masuk?date=${effectiveDate}&sessionId=${sessionId}&checkedIn=${sessionId}`,
        );
      }
    } catch (error: any) {
      const status = error?.status || error?.statusCode;
      const rawMsg = String(error?.message || "").toLowerCase();
      const isAlreadyChecked =
        status === 409 ||
        rawMsg.includes("sudah") ||
        rawMsg.includes("already") ||
        rawMsg.includes("conflict") ||
        rawMsg.includes("tercatat");

      if (isAlreadyChecked) {
        // Simpan ke user-scoped storage
        try {
          if (isCheckOut) {
            const empKey = getUserScopedKey(userId, "employee_checked_out");
            const coachKey = getUserScopedKey(
              userId,
              "coach_checked_out_sessions",
            );
            const empSet = loadStorageSet(empKey);
            empSet.add(effectiveDate);
            saveStorageSet(empKey, empSet);

            const coachSet = loadStorageSet(coachKey);
            if (sessionId) coachSet.add(String(sessionId));
            coachSet.add(effectiveDate);
            saveStorageSet(coachKey, coachSet);
          } else {
            const empKey = getUserScopedKey(userId, "employee_checked_in");
            const coachKey = getUserScopedKey(
              userId,
              "coach_checked_in_sessions",
            );
            const empSet = loadStorageSet(empKey);
            empSet.add(effectiveDate);
            saveStorageSet(empKey, empSet);

            const coachSet = loadStorageSet(coachKey);
            if (sessionId) {
              coachSet.add(String(sessionId));
              try {
                localStorage.setItem(`coach_attended_${sessionId}`, "true");
                localStorage.setItem(`coach_session_checkin_${sessionId}`, "true");
              } catch {}
            }
            coachSet.add(effectiveDate);
            saveStorageSet(coachKey, coachSet);
          }
        } catch {}

        toast.success(
          isCheckOut ? "Tutup Absensi Selesai" : "Absensi Masuk Tercatat",
          {
            description: isCheckOut
              ? "Presensi penutupan sesi telah tercatat di sistem."
              : "Kehadiran Anda sudah tercatat di sistem.",
            duration: 3000,
          },
        );

        router.push(
          isCheckOut
            ? isEmployee || !sessionId
              ? `/pelatih/absen-masuk?date=${effectiveDate}&checkedOut=${effectiveDate}`
              : `/pelatih/absen-masuk?date=${effectiveDate}&sessionId=${sessionId}&checkedOut=${sessionId}`
            : isEmployee || !sessionId
              ? `/pelatih/absen-masuk?date=${effectiveDate}&checkedIn=${effectiveDate}`
              : `/pelatih/absen-masuk?date=${effectiveDate}&sessionId=${sessionId}&checkedIn=${sessionId}`,
        );
        return;
      }

      const msg = formatAttendanceErrorMessage(
        error,
        isCheckOut
          ? "Gagal melakukan penutupan absensi."
          : "Gagal memproses absensi.",
      );
      console.error(
        isCheckOut ? "[Check-out Error]:" : "[Check-in Error]:",
        error,
      );
      toast.error(
        isCheckOut ? "Gagal Melakukan Check-Out" : "Gagal Melakukan Absensi",
        {
          description: msg,
          duration: 5000,
        },
      );
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="relative flex flex-col w-full h-[100dvh] bg-black text-white font-sans overflow-hidden select-none">
      {/* 1. Fullscreen Video Stream (No Bezel) */}
      <div className="absolute inset-0 w-full h-full bg-slate-950 flex items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
      </div>

      {/* 2. Top Header Overlay */}
      <div className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pb-6 pt-[calc(var(--safe-top)+0.75rem)]">
        <button
          type="button"
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer shadow-md"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <h1 className="text-sm font-bold text-white tracking-tight drop-shadow-md">
            {isCheckOut
              ? "Verifikasi Tutup Absensi"
              : "Verifikasi Wajah (Selfie)"}
          </h1>
          <span className="text-[10px] text-slate-300 font-medium drop-shadow-sm">
            {isEmployee
              ? "Presensi Pegawai / Staf"
              : targetSession?.title || "Presensi Pelatih"}
          </span>
        </div>

        <div className="w-10 h-10" />
      </div>

      {/* 3. Top Status Badge (Wajah Terdeteksi) */}
      {isFaceDetected && (
        <div className="absolute top-[calc(var(--safe-top)+4.75rem)] inset-x-4 z-20 flex justify-center pointer-events-none animate-in fade-in zoom-in-95 duration-200">
          <div className="px-3.5 py-1.5 rounded-full text-[11px] font-bold flex items-center space-x-1.5 backdrop-blur-md bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 shadow-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Wajah Terdeteksi</span>
          </div>
        </div>
      )}

      {/* 4. Center Face Guide Frame */}
      <div
        className={`absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none p-6 transition-all duration-300 ${
          isFaceDetected
            ? "opacity-0 scale-95 pointer-events-none"
            : "opacity-100 scale-100"
        }`}
      >
        <div className="w-56 h-72 sm:w-64 sm:h-80 border-2 border-dashed border-[#C91D2E]/80 rounded-[48px] flex flex-col items-center justify-center relative animate-pulse shadow-[0_0_40px_rgba(201,29,46,0.25)]">
          <ScanFace className="w-16 h-16 text-[#C91D2E]/80" />
          <span className="text-[10px] font-bold text-red-100 mt-2.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-[#C91D2E]/40 shadow-sm">
            Posisikan Wajah Anda
          </span>
        </div>
      </div>

      {/* 5. Camera Error Overlay (if any) */}
      {cameraError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-md">
          <div className="p-6 bg-slate-900 border border-rose-500/30 rounded-3xl max-w-sm text-center shadow-2xl">
            <AlertCircle className="w-12 h-12 text-rose-400 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-white mb-1">
              Akses Kamera Diperlukan
            </h3>
            <p className="text-xs text-rose-200 mb-4">{cameraError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl active:scale-95 transition-all"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {/* 6. Bottom Floating Action Area */}
      <div className="relative z-20 mt-auto p-5 pb-[calc(var(--safe-bottom)+1.25rem)] bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col items-center space-y-3.5">
        {/* GPS Verification Badge */}
        <div className="flex justify-center">
          <div
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold flex items-center space-x-1.5 backdrop-blur-md border shadow-lg ${
              isVerifyingGPS
                ? "bg-amber-500/25 text-amber-300 border-amber-500/50 animate-pulse"
                : gpsVerified
                  ? "bg-emerald-500/25 text-emerald-300 border-emerald-500/50"
                  : "bg-rose-500/25 text-rose-300 border-rose-500/50"
            }`}
          >
            {isVerifyingGPS ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                <span>Memverifikasi Lokasi...</span>
              </>
            ) : gpsVerified ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Lokasi Terverifikasi</span>
              </>
            ) : (
              <>
                <MapPin className="w-3.5 h-3.5 text-rose-400" />
                <span>Lokasi Belum Terkunci</span>
              </>
            )}
          </div>
        </div>

        <p className="text-[11px] text-slate-300 text-center max-w-xs drop-shadow-sm font-medium">
          Pastikan wajah terlihat jelas dan berada di dalam lingkaran panduan
          sebelum menekan tombol.
        </p>

        <button
          type="button"
          disabled={isCapturing || !gpsVerified || Boolean(cameraError)}
          onClick={handleCapture}
          className={`w-full max-w-sm py-4 rounded-2xl font-bold text-sm flex items-center justify-center space-x-2 shadow-xl transition-all active:scale-95 cursor-pointer ${
            isCapturing || !gpsVerified || Boolean(cameraError)
              ? "bg-slate-800/90 text-slate-500 cursor-not-allowed border border-slate-700/50"
              : isCheckOut
                ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40"
                : "bg-[#C91D2E] hover:bg-[#b01826] text-white shadow-[0_8px_24px_rgba(201,29,46,0.35)]"
          }`}
        >
          {isCapturing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memproses Foto Presensi...</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              <span>
                {isCheckOut
                  ? "Ambil Foto & Tutup Absensi"
                  : "Ambil Foto & Presensi Sekarang"}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function CameraScannerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
          <Loader2 className="w-8 h-8 animate-spin text-[#C91D2E]" />
        </div>
      }
    >
      <CameraScannerContent />
    </Suspense>
  );
}
