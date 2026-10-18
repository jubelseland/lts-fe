"use client";

import React, { useState, useEffect, useCallback } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  X,
  CheckCircle2,
  Copy,
  Check,
  Users,
  Clock,
  MapPin,
  Sparkles,
  Download,
  RotateCw,
  KeyRound,
  QrCode as QrCodeIcon,
} from "lucide-react";
import { type TrainingSession, resolveSquadNameFromId } from "@/app/pelatih/jadwal/_utils";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import { useCoachSquads } from "@/lib/api/coach/use-coach";
import { schedulesService } from "@/lib/api/schedules/schedules.service";
import { getApiBaseUrl } from "@/lib/auth/config";

interface CoachSessionQrModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onCompleteSession: (session: TrainingSession) => void;
}

function formatQrImageUrl(rawImg: unknown): string | null {
  if (!rawImg || typeof rawImg !== "string") return null;
  const trimmed = rawImg.trim();
  // String pendek (kode presensi 5 karakter) bukan gambar
  if (trimmed.length < 10) return null;

  if (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("<svg")) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(trimmed)}`;
  }
  if (trimmed.startsWith("/")) {
    const baseUrl = getApiBaseUrl();
    return `${baseUrl}${trimmed}`;
  }
  // Raw base64 string tanpa header data:
  if (/^[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length > 100) {
    return `data:image/png;base64,${trimmed}`;
  }
  return null;
}

/**
 * Ekstraksi kode presensi 5 karakter dari respons API backend.
 * Memprioritaskan field qr_code, code, attendance_code, token, pin berukuran 5 karakter.
 */
function extractAttendanceCode(res: any, fallbackId: string): string {
  if (!res) {
    const cleanId = fallbackId.replace(/[^a-zA-Z0-9]/g, "");
    return cleanId.length >= 5 ? cleanId.slice(-5).toUpperCase() : fallbackId;
  }

  const candidateContainers: any[] = [
    res?.data?.data,
    res?.data,
    res,
    res?.data?.session,
    res?.data?.attendance,
    res?.session,
    res?.attendance,
  ].filter((c) => c && typeof c === "object");

  const priorityKeys = [
    "qr_code",
    "code",
    "attendance_code",
    "session_code",
    "token",
    "qr_token",
    "otp",
    "pin",
    "unique_code",
    "kode",
    "kode_presensi",
    "kode_sesi",
  ];

  // Prioritas 1: Field dengan key spesifik yang panjang string-nya tepat 5 karakter
  for (const container of candidateContainers) {
    for (const key of priorityKeys) {
      const val = container[key];
      if (val !== undefined && val !== null) {
        const s = String(val).trim();
        if (s.length === 5) {
          return s.toUpperCase();
        }
      }
    }
  }

  // Prioritas 2: Field apa pun dalam respons yang panjang string-nya tepat 5 karakter (bukan waktu/warna)
  for (const container of candidateContainers) {
    for (const [k, val] of Object.entries(container)) {
      if (typeof val === "string" || typeof val === "number") {
        const s = String(val).trim();
        if (
          s.length === 5 &&
          !s.includes(":") &&
          !s.startsWith("#") &&
          !s.startsWith("/") &&
          !s.startsWith("http")
        ) {
          return s.toUpperCase();
        }
      }
    }
  }

  // Prioritas 3: Field dengan key spesifik yang memiliki panjang kode 3 - 8 karakter (bukan UUID / URL)
  for (const container of candidateContainers) {
    for (const key of priorityKeys) {
      const val = container[key];
      if (val !== undefined && val !== null) {
        const s = String(val).trim();
        if (
          s.length >= 3 &&
          s.length <= 8 &&
          !s.startsWith("http") &&
          !s.startsWith("data:") &&
          !s.startsWith("<") &&
          !s.includes("-")
        ) {
          return s.toUpperCase();
        }
      }
    }
  }

  // Prioritas 4: Direct string response berukuran 5 karakter
  if (typeof res?.data === "string") {
    const s = res.data.trim();
    if (s.length === 5 || (s.length >= 3 && s.length <= 8 && !s.includes("-"))) {
      return s.toUpperCase();
    }
  }

  // Fallback: Jika fallbackId adalah UUID 36 karakter, potong menjadi 5 karakter agar tidak panjang
  const cleanId = fallbackId.replace(/[^a-zA-Z0-9]/g, "");
  return cleanId.length >= 5 ? cleanId.slice(-5).toUpperCase() : fallbackId;
}

export function CoachSessionQrModal({
  session,
  isOpen,
  onClose,
  onCompleteSession,
}: CoachSessionQrModalProps) {
  const { data: apiSquads } = useCoachSquads();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [attendanceCode, setAttendanceCode] = useState<string | null>(null);
  const [displayKu, setDisplayKu] = useState<string>(session?.ku || "");
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Generate QR client-side sebagai fallback jika backend tidak kirim file gambar
  const generateClientQr = useCallback((tokenOrCode: string) => {
    const payload = tokenOrCode || "";

    return QRCode.toDataURL(payload, {
      width: 280,
      margin: 1.5,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    });
  }, []);

  const loadAttendanceQr = useCallback(async () => {
    if (!session) return;
    setIsGenerating(true);
    setFetchError(null);

    try {
      // Contract resmi: GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr
      const res: any = await schedulesService.getAttendanceQr(session.id);
      const rawData = res?.data ?? res;

      // 1. Ekstrak Kode Presensi 5 Karakter dari API
      const finalCode = extractAttendanceCode(res, session.id);
      setAttendanceCode(finalCode);

      // 2. Ekstrak squad_id jika respons API mengembalikan informasi skuad
      const responseSquadId =
        rawData?.squad_id ??
        rawData?.session?.squad_id ??
        rawData?.squad?.id ??
        session.squad_id ??
        (session as any)?.squadId;

      const responseSquadObj = rawData?.squad ?? rawData?.session?.squad ?? session.squad;

      if (responseSquadId || responseSquadObj) {
        const resolved = resolveSquadNameFromId(
          responseSquadId,
          responseSquadObj,
          session.ku,
          apiSquads
        );
        if (resolved) {
          setDisplayKu(resolved);
        }
      }

      // 3. Ekstrak Gambar QR Code dari Backend
      const rawImg =
        rawData?.qr_image ||
        rawData?.qr_code_image ||
        rawData?.qr ||
        rawData?.image ||
        rawData?.url ||
        res?.qr_image;

      const formattedImg = formatQrImageUrl(rawImg);
      if (formattedImg) {
        setQrDataUrl(formattedImg);
        setIsGenerating(false);
        return;
      }

      // Jika backend hanya mengirimkan kode/token 5 karakter, generate QR code untuk kode tersebut
      const clientGeneratedUrl = await generateClientQr(finalCode);
      setQrDataUrl(clientGeneratedUrl);
      setIsGenerating(false);
    } catch (err: any) {
      console.warn("Gagal memuat QR presensi resmi dari backend, menggunakan generator lokal:", err?.message || err);
      const fallbackCode = extractAttendanceCode(null, session.id);
      setAttendanceCode(fallbackCode);

      try {
        const clientGeneratedUrl = await generateClientQr(fallbackCode);
        setQrDataUrl(clientGeneratedUrl);
      } catch (genErr) {
        console.error("Gagal generate QR fallback:", genErr);
        setFetchError("Gagal menyiapkan QR Code presensi.");
      } finally {
        setIsGenerating(false);
      }
    }
  }, [session, generateClientQr, apiSquads]);

  const [isDownloading, setIsDownloading] = useState(false);

  // Efek memuat data saat modal dibuka
  useEffect(() => {
    if (!isOpen || !session) {
      setQrDataUrl(null);
      setAttendanceCode(null);
      setFetchError(null);
      setIsDownloading(false);
      return;
    }

    const targetSquadId = session.squad_id ?? (session as any).squadId;
    const resolved = resolveSquadNameFromId(
      targetSquadId,
      session.squad,
      session.ku,
      apiSquads
    );
    setDisplayKu(resolved);

    loadAttendanceQr();
  }, [isOpen, session, loadAttendanceQr, apiSquads]);

  if (!isOpen || !session) return null;

  const currentCode =
    attendanceCode || (session ? extractAttendanceCode(null, session.id) : "");

  const handleCopyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(currentCode);
      setCopied(true);
      toast.success(`Kode presensi (${currentCode}) berhasil disalin!`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQr = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    const cleanKu = (session.ku || "skuad").replace(/[^a-zA-Z0-9]/g, "-");
    const cleanDate = (session.sessionDate || "sesi").replace(/[^a-zA-Z0-9]/g, "-");
    const fileName = `QR-Presensi-${cleanKu}-${cleanDate}.png`;

    try {
      // 1. Panggil endpoint resmi download QR:
      // GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr/download
      const downloadResult = await schedulesService.downloadAttendanceQr(session.id);

      if (downloadResult instanceof Blob) {
        const blobUrl = URL.createObjectURL(downloadResult);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        toast.success("Gambar QR Code berhasil diunduh dari server!");
        setIsDownloading(false);
        return;
      }

      // Jika server mengembalikan JSON yang berisi download_url atau qr_image
      if (downloadResult && typeof downloadResult === "object") {
        const urlToDownload =
          (downloadResult as any).download_url ||
          (downloadResult as any).url ||
          (downloadResult as any).data?.download_url ||
          (downloadResult as any).data?.url ||
          (downloadResult as any).qr_image ||
          (downloadResult as any).data?.qr_image;

        if (urlToDownload) {
          const link = document.createElement("a");
          link.href = urlToDownload;
          link.download = fileName;
          link.target = "_blank";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast.success("Gambar QR Code berhasil diunduh!");
          setIsDownloading(false);
          return;
        }
      }
    } catch (apiErr: any) {
      console.warn(
        "Download via endpoint resmi backend belum tersedia/gagal, menggunakan gambar aktif:",
        apiErr?.message || apiErr
      );
    }

    // 2. Fallback: Unduh langsung dari gambar QR yang sudah ter-render di modal
    if (qrDataUrl) {
      try {
        const link = document.createElement("a");
        link.href = qrDataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Gambar QR Code berhasil diunduh!");
      } catch (dlErr) {
        console.error("Gagal mengunduh QR:", dlErr);
        toast.error("Gagal mengunduh QR Code.");
      }
    } else {
      toast.error("QR Code belum siap untuk diunduh.");
    }

    setIsDownloading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet Container: match max-w-md mobile view */}
      <div className="relative w-full max-w-md mx-auto h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[90vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Sheet Header */}
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <QrCodeIcon className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                    QR Code Presensi
                  </h2>
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    <span>Sesi Aktif</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Tunjukkan ke siswa untuk memindai presensi
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Sheet Body */}
          <div className="overflow-y-auto px-5 py-4 space-y-3.5 flex-1">
            {/* Info Sesi Ringkas */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-left text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center text-slate-900 font-black text-sm gap-1.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  {getLocalizedText(displayKu) || getLocalizedText(session.ku)}
                </span>
                <span className="inline-flex items-center text-slate-600 font-semibold gap-1 bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-[11px]">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {session.time}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center space-x-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{session.dayName}, {session.fullDate} &bull; {getLocalizedText(session.location)}</span>
              </div>
            </div>

            {/* Kotak QR Code */}
            <div className="flex flex-col items-center justify-center py-1">
              <div className="p-3 bg-white rounded-3xl border-2 border-slate-200 shadow-sm inline-block relative">
                {isGenerating ? (
                  <div className="w-52 h-52 flex flex-col items-center justify-center gap-2 bg-slate-50 rounded-2xl">
                    <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-slate-500 font-medium">Menyiapkan QR Presensi...</span>
                  </div>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code Presensi Sesi"
                    className="w-52 h-52 rounded-2xl object-contain block select-none mx-auto"
                  />
                ) : (
                  <div className="w-52 h-52 flex flex-col items-center justify-center bg-slate-50 rounded-2xl text-slate-400 text-xs p-4 text-center gap-2">
                    <span>{fetchError || "QR Code tidak tersedia"}</span>
                    <button
                      type="button"
                      onClick={loadAttendanceQr}
                      className="inline-flex items-center space-x-1 text-sky-600 font-bold hover:underline"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Coba Lagi</span>
                    </button>
                  </div>
                )}
              </div>
              <span className="text-[11px] text-slate-400 font-medium mt-2">
                Arahkan kamera siswa dari menu Presensi Scan QR
              </span>

              {/* Tombol Unduh QR Code & Refresh */}
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  disabled={(!qrDataUrl && !session) || isGenerating || isDownloading}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100/90 text-sky-700 border border-sky-200/90 text-xs font-bold transition-all active:scale-95 shadow-2xs cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  title="Unduh file gambar QR Code (.png)"
                >
                  {isDownloading ? (
                    <div className="w-3.5 h-3.5 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-sky-600" />
                  )}
                  <span>{isDownloading ? "Mengunduh..." : "Unduh Gambar QR"}</span>
                </button>
                <button
                  type="button"
                  onClick={loadAttendanceQr}
                  disabled={isGenerating}
                  className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Muat ulang QR Code"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
                  <span className="sr-only">Refresh</span>
                </button>
              </div>
            </div>

            {/* Kode Sesi & Presensi Siswa (Manual Input) */}
            <div className="bg-sky-50/60 border border-sky-200/80 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                  <span className="text-[11px] text-sky-900 font-extrabold uppercase tracking-wider">
                    Kode Presensi Siswa
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-800 bg-white hover:bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200 transition-all cursor-pointer active:scale-95 shadow-2xs shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-sky-600" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center bg-white border border-sky-100 rounded-xl py-2.5 px-4 shadow-2xs">
                <span className="font-mono font-black text-slate-900 text-2xl tracking-[0.35em] uppercase select-all">
                  {currentCode}
                </span>
              </div>

              <p className="text-[10px] text-slate-500 font-medium text-center">
                Siswa dapat memasukkan kode di atas secara manual jika kamera tidak berfungsi
              </p>
            </div>
          </div>

          {/* Sheet Footer (Flush to Bottom) */}
          <div className="p-4 border-t border-slate-100 bg-white flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCompleteSession(session);
                onClose();
              }}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Selesaikan Sesi Latihan</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
