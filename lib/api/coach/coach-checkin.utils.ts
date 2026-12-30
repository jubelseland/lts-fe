/* eslint-disable @typescript-eslint/no-explicit-any */
import { getLocalizedText } from "@/lib/api/home/home.catalog";

/**
 * Memeriksa apakah item kehadiran berstatus Hadir / Check-In
 */
export function checkItemPresent(item: any): boolean {
  if (!item) return false;
  if (Array.isArray(item)) {
    return item.some((sub) => checkItemPresent(sub));
  }
  if (typeof item !== "object") return false;

  const status = String(
    item.status?.value ||
    item.status?.name ||
    item.status ||
    item.attendance_status ||
    item.coach_attendance_status ||
    item.presence_status ||
    item.presence ||
    item.state ||
    ""
  ).toLowerCase().trim();

  if (["present", "hadir", "checked_in", "completed", "attended", "checkedin"].includes(status)) {
    return true;
  }

  if (
    item.checked_in_at ||
    item.check_in_at ||
    item.coach_checked_in_at ||
    item.attended_at ||
    item.coach_attendance_at
  ) {
    return true;
  }

  if (item.selfie || item.selfie_path || item.photo_path || item.photo_url || item.image_path) {
    return true;
  }

  if (
    item.has_checked_in === true ||
    item.is_checked_in === true ||
    item.has_coach_checked_in === true ||
    item.is_present === true ||
    item.coach_attended === true ||
    item.is_coach_attended === true ||
    item.coach_checked_in === true
  ) {
    return true;
  }

  // Periksa properti bersarang (nested)
  if (item.coach_attendance && checkItemPresent(item.coach_attendance)) return true;
  if (item.coach_attendances && checkItemPresent(item.coach_attendances)) return true;
  if (item.my_attendance && checkItemPresent(item.my_attendance)) return true;
  if (item.user_attendance && checkItemPresent(item.user_attendance)) return true;
  if (item.attendance && checkItemPresent(item.attendance)) return true;
  if (item.data && checkItemPresent(item.data)) return true;

  return false;
}

/**
 * Memeriksa apakah sesi atau item kehadiran berstatus Tutup Absensi / Selesai / Checked-Out
 */
export function checkItemCheckedOut(item: any, _todayIso?: string): boolean {
  if (!item || typeof item !== "object") return false;

  const status = String(
    item.status ||
    item.session_status ||
    item.attendance_status ||
    item.coach_attendance_status ||
    item.state ||
    ""
  ).toLowerCase().trim();

  const closedStatuses = [
    "completed",
    "closed",
    "checked_out",
    "checkedout",
    "selesai",
    "finished",
    "ended",
    "done",
    "ditutup",
    "locked",
  ];

  if (closedStatuses.includes(status)) {
    return true;
  }

  if (
    item.checked_out_at ||
    item.check_out_at ||
    item.coach_checked_out_at ||
    item.checkout_at ||
    item.attendance_closed_at ||
    item.closed_at ||
    item.ended_at
  ) {
    return true;
  }

  if (
    item.has_checked_out === true ||
    item.is_checked_out === true ||
    item.is_completed === true ||
    item.is_closed === true ||
    item.is_finished === true ||
    item.is_ended === true ||
    item.is_attendance_closed === true ||
    item.attendance_is_closed === true
  ) {
    return true;
  }

  return false;
}

/**
 * Helper menghasilkan storage key yang terisolasi per akun user (coach/employee)
 */
export function getUserScopedKey(userId: string | number | undefined | null, baseKey: string): string {
  if (!userId) return `ssb_guest_${baseKey}`;
  return `ssb_u_${userId}_${baseKey}`;
}

/**
 * Helper membaca Set dari LocalStorage (scoped per user)
 */
export function loadStorageSet(key: string): Set<string> {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) return new Set(list.map((id) => String(id)));
      }
    } catch {}
  }
  return new Set();
}

/**
 * Helper menyimpan Set ke LocalStorage (scoped per user)
 */
export function saveStorageSet(key: string, set: Set<string>): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set)));
    } catch {}
  }
}

/**
 * Membersihkan key global lama agar tidak bercampur antar akun
 */
export function purgeLegacyStorage(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("ssb_coach_checked_in_sessions");
      localStorage.removeItem("ssb_coach_checked_out_sessions");
      localStorage.removeItem("ssb_employee_checked_in");
      localStorage.removeItem("ssb_employee_checked_out");
    } catch {}
  }
}

/**
 * Mendapatkan koordinat GPS saat check-out
 */
export async function getCurrentGpsPosition(): Promise<{ latitude: number; longitude: number }> {
  let lat = -6.2088;
  let lng = 106.8456;
  if (typeof window !== "undefined" && "geolocation" in navigator) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 4000,
        });
      });
      lat = pos.coords.latitude;
      lng = pos.coords.longitude;
    } catch (geoErr) {
      console.warn("GPS timeout/error saat checkout, gunakan fallback:", geoErr);
    }
  }
  return { latitude: lat, longitude: lng };
}

/**
 * Format pesan error kehadiran/check-in agar ramah dan jelas bagi pengguna
 */
export function formatAttendanceErrorMessage(
  error: any,
  fallbackMessage: string = "Gagal memproses absensi. Silakan coba kembali."
): string {
  if (!error) return fallbackMessage;

  const rawMsg = String(error.message || error.error || error.statusText || "").trim();
  const status = error.status || error.statusCode;
  const errorCode = String(
    error.data?.error_code ||
      error.error_code ||
      error.data?.code ||
      "",
  )
    .toUpperCase()
    .trim();

  // Pelatih sudah mengoreksi absen mandiri siswa: pesan backend menyebut
  // status dari pelatih. Jangan sampai tertangkap cek "sudah" di bawah dan
  // berubah jadi "sudah tercatat" (seolah hadir).
  if (errorCode === "ATTENDANCE_SET_BY_COACH") {
    return rawMsg || "Status absensi Anda sudah ditetapkan pelatih. Hubungi pelatih jika ini keliru.";
  }

  // Cek pesan teknis method not allowed (405)
  if (rawMsg.includes("method is not supported") || status === 405) {
    return "Metode pengiriman absensi tidak didukung.";
  }

  if (
    errorCode === "SESSION_NOT_ACTIVE" ||
    rawMsg.toLowerCase().includes("tidak sedang aktif") ||
    rawMsg.toLowerCase().includes("session not active")
  ) {
    return "Sesi latihan belum dibuka pelatih. Tunggu pelatih membuka presensi, atau scan QR.";
  }

  // Cek radius / koordinat GPS
  if (
    errorCode.includes("RADIUS") ||
    errorCode.includes("LOCATION") ||
    errorCode.includes("DISTANCE") ||
    rawMsg.toLowerCase().includes("radius") ||
    rawMsg.toLowerCase().includes("distance") ||
    rawMsg.toLowerCase().includes("lokasi") ||
    rawMsg.toLowerCase().includes("jarak")
  ) {
    return "Lokasi Anda terdeteksi di luar radius lokasi latihan yang diizinkan.";
  }

  // Cek sudah absen / duplikasi
  if (
    rawMsg.toLowerCase().includes("already") ||
    rawMsg.toLowerCase().includes("sudah") ||
    rawMsg.toLowerCase().includes("duplicate")
  ) {
    return "Anda sudah tercatat melakukan absensi untuk sesi ini hari ini.";
  }

  // Cek sesi login expired
  if (status === 401 || rawMsg.toLowerCase().includes("unauthenticated")) {
    return "Sesi login Anda telah berakhir. Silakan muat ulang atau login kembali.";
  }

  // Cek forbidden / permission
  if (
    status === 403 ||
    rawMsg.toLowerCase().includes("unauthorized") ||
    rawMsg.toLowerCase().includes("forbidden")
  ) {
    return "Anda tidak memiliki akses untuk melakukan absensi pada sesi ini.";
  }

  // Cek data tidak ditemukan
  if (status === 404 || rawMsg.toLowerCase().includes("not found")) {
    return "Sesi latihan tidak ditemukan atau sudah ditutup.";
  }

  // Cek error server 500
  if (status >= 500 || /sql|exception|syntax|call to a member/i.test(rawMsg)) {
    return "Terjadi kendala pada server. Silakan coba lagi beberapa saat lagi.";
  }

  // Filter kata-kata teknis routing / framework
  if (/route|api\/v1|endpoint|controller|middleware/i.test(rawMsg)) {
    return fallbackMessage;
  }

  return rawMsg || fallbackMessage;
}

/**
 * Mengekstrak nama Skuad dan Kelompok Usia (Age Class) dari objek sesi secara akurat
 */
export function extractSquadAndAgeName(s: any): { squadName: string; ageName: string; fullTitle: string } {
  if (!s || typeof s !== "object") {
    return { squadName: "", ageName: "", fullTitle: "Sesi Latihan" };
  }

  // 1. Ekstrak nama skuad
  const squadName =
    getLocalizedText(s.squad?.name) ||
    getLocalizedText(s.squad?.title) ||
    getLocalizedText(s.squad_name) ||
    getLocalizedText(s.squadName) ||
    getLocalizedText(s.batch?.name) ||
    getLocalizedText(s.batch?.title) ||
    getLocalizedText(s.batch_name) ||
    getLocalizedText(s.team_name) ||
    getLocalizedText(s.group_name) ||
    (typeof s.squad === "string" && !s.squad.startsWith("01") && s.squad.length < 35 ? s.squad : "") ||
    "";

  // 2. Ekstrak nama kelompok usia (Age Class)
  const ageName =
    getLocalizedText(s.age_class?.name) ||
    getLocalizedText(s.age_class?.title) ||
    getLocalizedText(s.ageClass?.name) ||
    getLocalizedText(s.ageClass?.title) ||
    getLocalizedText(s.age_class_name) ||
    getLocalizedText(s.ageClassName) ||
    getLocalizedText(s.squad?.age_class?.name) ||
    getLocalizedText(s.squad?.age_class?.title) ||
    getLocalizedText(s.squad?.ageClass?.name) ||
    getLocalizedText(s.squad?.ageClass?.title) ||
    getLocalizedText(s.squad?.age_class_name) ||
    (typeof s.age_class === "string" && !s.age_class.startsWith("01") && s.age_class.length < 25 ? s.age_class : "") ||
    (typeof s.squad?.age_class === "string" ? s.squad.age_class : "") ||
    getLocalizedText(s.ku) ||
    getLocalizedText(s.age_category) ||
    getLocalizedText(s.age_group) ||
    "";

  // 3. Ekstrak topik / materi latihan
  const rawTopic = s.training_focus || s.topic || s.title || s.name || "";
  const topic = getLocalizedText(rawTopic);
  const cleanTopic = topic && !topic.startsWith("01a0") && topic.length < 60 ? topic : "";

  let fullTitle = "";
  if (squadName && ageName) {
    if (squadName.toLowerCase().includes(ageName.toLowerCase())) {
      fullTitle = squadName;
    } else {
      fullTitle = `${ageName} - ${squadName}`;
    }
  } else if (squadName) {
    fullTitle = squadName;
  } else if (ageName) {
    fullTitle = cleanTopic ? `${ageName} - ${cleanTopic}` : `Kelas ${ageName}`;
  } else if (cleanTopic) {
    fullTitle = cleanTopic;
  } else {
    fullTitle = "Sesi Latihan Akademi";
  }

  return { squadName, ageName, fullTitle };
}

export function formatSessionTitle(s: any): string {
  return extractSquadAndAgeName(s).fullTitle;
}

