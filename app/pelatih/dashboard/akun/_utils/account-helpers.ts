/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatCoachTeams, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import { formatNik } from "@/lib/utils/format-nik";
import type { CoachAccountData } from "./types";

export function resolveAccountApiProfile(
  isStaff: boolean,
  staffApiProfile: any,
  employeeApiProfile: any,
  coachApiProfile: any,
  user: any
): Record<string, any> {
  if (isStaff) {
    const base = staffApiProfile || employeeApiProfile || coachApiProfile;
    const emp =
      (employeeApiProfile as Record<string, any>) ||
      (user?.profiles?.employee as Record<string, any>) ||
      {};
    return {
      ...emp,
      ...(base || {}),
      birth_date: base?.birth_date || emp?.birth_date || null,
      birth_place: base?.birth_place || emp?.birth_place || null,
      join_date: base?.join_date || emp?.join_date || null,
      gender: base?.gender || emp?.gender || null,
      religion: base?.religion || emp?.religion || null,
      phone: base?.phone || emp?.phone || null,
      address: base?.address || emp?.address || null,
      nik: base?.nik || emp?.nik || null,
    };
  }

  // Mode Coach: Gunakan murni data coach dari /api/v1/pwa/coach/me
  const base = coachApiProfile || staffApiProfile;
  const coach =
    (coachApiProfile as Record<string, any>) ||
    (user?.profiles?.coach as Record<string, any>) ||
    {};
  const empFallback = (user?.profiles?.employee as Record<string, any>) || {};

  return {
    ...(empFallback || {}),
    ...(coach || {}),
    ...(base || {}),
    name:
      coach?.full_name ||
      coach?.name ||
      base?.full_name ||
      base?.name ||
      (user?.profiles?.coach as any)?.full_name ||
      (user?.profiles?.coach as any)?.name ||
      user?.name ||
      "Pelatih Akademi",
    full_name:
      coach?.full_name ||
      coach?.name ||
      base?.full_name ||
      base?.name ||
      (user?.profiles?.coach as any)?.full_name ||
      (user?.profiles?.coach as any)?.name ||
      user?.name ||
      "Pelatih Akademi",
    birth_date:
      base?.birth_date || coach?.birth_date || empFallback?.birth_date || null,
    birth_place:
      base?.birth_place || coach?.birth_place || empFallback?.birth_place || null,
    join_date:
      base?.join_date || coach?.join_date || empFallback?.join_date || null,
    gender: base?.gender || coach?.gender || empFallback?.gender || null,
    religion:
      base?.religion || coach?.religion || empFallback?.religion || null,
    phone: base?.phone || coach?.phone || empFallback?.phone || null,
    address: base?.address || coach?.address || empFallback?.address || null,
    nik: base?.nik || coach?.nik || empFallback?.nik || null,
    teams: base?.teams || coach?.teams || empFallback?.teams || null,
    squads: base?.squads || coach?.squads || empFallback?.squads || null,
    kelompok_usia:
      base?.kelompok_usia ||
      coach?.kelompok_usia ||
      empFallback?.kelompok_usia ||
      null,
    employee_number:
      base?.employee_number ||
      coach?.employee_number ||
      empFallback?.employee_number ||
      null,
    nip: base?.nip || coach?.nip || empFallback?.nip || null,
    griis_id:
      base?.griis_id || coach?.griis_id || empFallback?.griis_id || null,
    id_pelatih:
      base?.id_pelatih || coach?.id_pelatih || empFallback?.id_pelatih || null,
    license_number:
      coach?.license_number ||
      coach?.license ||
      base?.license_number ||
      base?.license ||
      null,
  };
}

export function mergeAccountProfile(
  user: any,
  apiProfile: any,
  localSavedProfile: any,
  editedProfile: any,
  isStaff: boolean
): Record<string, any> {
  const rawCoach = (user?.profiles?.coach as Record<string, any>) || {};
  const rawEmployee = (user?.profiles?.employee as Record<string, any>) || {};
  const rawApi = (apiProfile as Record<string, any>) || {};
  const rawLocal = (localSavedProfile as Record<string, any>) || {};
  const rawEdited = (editedProfile as Record<string, any>) || {};

  const clean = (obj: Record<string, any>) => {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== null && v !== undefined && v !== "" && v !== "-") {
        out[k] = v;
      }
    }
    return out;
  };

  const mappedLocal: Record<string, any> = {
    ...rawLocal,
    ...(rawLocal.birthDate ? { birth_date: rawLocal.birthDate } : {}),
    ...(rawLocal.birthPlace ? { birth_place: rawLocal.birthPlace } : {}),
    ...(rawLocal.joinDate ? { join_date: rawLocal.joinDate } : {}),
    ...(rawLocal.fullName ? { full_name: rawLocal.fullName } : {}),
    ...(rawLocal.license ? { license_number: rawLocal.license } : {}),
  };

  const mappedEdited: Record<string, any> = {
    ...rawEdited,
    ...(rawEdited.birthDate ? { birth_date: rawEdited.birthDate } : {}),
    ...(rawEdited.birthPlace ? { birth_place: rawEdited.birthPlace } : {}),
    ...(rawEdited.joinDate ? { join_date: rawEdited.joinDate } : {}),
    ...(rawEdited.fullName ? { full_name: rawEdited.fullName } : {}),
    ...(rawEdited.license ? { license_number: rawEdited.license } : {}),
  };

  if (!isStaff) {
    return {
      ...clean(rawEmployee),
      ...clean(rawCoach),
      ...clean(mappedLocal),
      ...clean(rawApi),
      ...(rawCoach.full_name ? { full_name: rawCoach.full_name } : {}),
      ...(rawCoach.name ? { name: rawCoach.name } : {}),
      ...(mappedLocal.birth_date && (!rawApi.birth_date || rawApi.birth_date === "-")
        ? { birth_date: mappedLocal.birth_date }
        : {}),
      ...(mappedLocal.join_date && (!rawApi.join_date || rawApi.join_date === "-")
        ? { join_date: mappedLocal.join_date }
        : {}),
      ...(mappedLocal.nik && (!rawApi.nik || rawApi.nik === "-")
        ? { nik: mappedLocal.nik }
        : {}),
      ...(mappedLocal.address && (!rawApi.address || rawApi.address === "-")
        ? { address: mappedLocal.address }
        : {}),
      ...clean(mappedEdited),
    };
  }

  return {
    ...clean(rawCoach),
    ...clean(rawEmployee),
    ...clean(mappedLocal),
    ...clean(rawApi),
    ...(mappedLocal.birth_date && (!rawApi.birth_date || rawApi.birth_date === "-")
      ? { birth_date: mappedLocal.birth_date }
      : {}),
    ...(mappedLocal.join_date && (!rawApi.join_date || rawApi.join_date === "-")
      ? { join_date: mappedLocal.join_date }
      : {}),
    ...(mappedLocal.nik && (!rawApi.nik || rawApi.nik === "-")
      ? { nik: mappedLocal.nik }
      : {}),
    ...(mappedLocal.address && (!rawApi.address || rawApi.address === "-")
      ? { address: mappedLocal.address }
      : {}),
    ...clean(mappedEdited),
  };
}

export function formatBirthDateDisplay(
  mergedProfile: any,
  localSavedProfile: any,
  user: any,
  editedProfile: any
): string {
  const raw =
    mergedProfile?.birth_date ||
    mergedProfile?.birthdate ||
    mergedProfile?.date_of_birth ||
    mergedProfile?.dob ||
    mergedProfile?.tanggal_lahir ||
    mergedProfile?.tgl_lahir ||
    localSavedProfile?.birthDate ||
    user?.profiles?.coach?.birth_date ||
    user?.profiles?.employee?.birth_date ||
    editedProfile?.birthDate ||
    "1990-04-12";
  if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return raw;
}

export function calculateAgeDisplay(
  mergedProfile: any,
  localSavedProfile: any,
  user: any,
  editedProfile: any
): string {
  const raw =
    mergedProfile?.birth_date ||
    mergedProfile?.birthdate ||
    mergedProfile?.date_of_birth ||
    mergedProfile?.dob ||
    mergedProfile?.tanggal_lahir ||
    mergedProfile?.tgl_lahir ||
    localSavedProfile?.birthDate ||
    user?.profiles?.coach?.birth_date ||
    user?.profiles?.employee?.birth_date ||
    editedProfile?.birthDate ||
    "1990-04-12";
  if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    const today = new Date();
    let age = today.getFullYear() - d.getFullYear();
    const m = today.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
    if (age >= 0 && age < 120) return `${age} tahun`;
  }
  return "-";
}

export function buildCoachData(
  isStaff: boolean,
  coachApiProfile: any,
  mergedProfile: any,
  user: any,
  localSavedProfile: any,
  editedProfile: any,
  birthDateDisplay: string,
  ageDisplay: string,
  coachSquads?: any[] | null
): CoachAccountData {
  const isEmail = (val?: string) => typeof val === "string" && val.includes("@");

  const fullName = (() => {
    if (!isStaff) {
      return (
        (!isEmail(coachApiProfile?.full_name) && coachApiProfile?.full_name ? coachApiProfile.full_name : null) ||
        (!isEmail(coachApiProfile?.name) && coachApiProfile?.name ? coachApiProfile.name : null) ||
        (!isEmail(coachApiProfile?.coach_name) && coachApiProfile?.coach_name ? coachApiProfile.coach_name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.full_name) && (user?.profiles?.coach as any)?.full_name ? (user?.profiles?.coach as any).full_name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.name) && (user?.profiles?.coach as any)?.name ? (user?.profiles?.coach as any).name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.coach_name) && (user?.profiles?.coach as any)?.coach_name ? (user?.profiles?.coach as any).coach_name : null) ||
        (!isEmail(mergedProfile?.full_name) && mergedProfile?.full_name ? mergedProfile.full_name : null) ||
        (!isEmail(mergedProfile?.name) && mergedProfile?.name ? mergedProfile.name : null) ||
        (!isEmail(user?.name) && user?.name ? user.name : null) ||
        (user?.name && isEmail(user.name) ? user.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : null) ||
        "Pelatih Akademi"
      );
    }
    return (
      (!isEmail(mergedProfile?.full_name) && mergedProfile?.full_name ? mergedProfile.full_name : null) ||
      (!isEmail(mergedProfile?.employee?.full_name) && mergedProfile?.employee?.full_name ? mergedProfile.employee.full_name : null) ||
      (!isEmail(mergedProfile?.coach?.full_name) && mergedProfile?.coach?.full_name ? mergedProfile.coach.full_name : null) ||
      (!isEmail((user as any)?.full_name) && (user as any)?.full_name ? (user as any).full_name : null) ||
      (!isEmail((user?.profiles?.employee as any)?.full_name) && (user?.profiles?.employee as any)?.full_name ? (user?.profiles?.employee as any).full_name : null) ||
      mergedProfile?.full_name ||
      (!isEmail(mergedProfile?.name) && mergedProfile?.name ? mergedProfile.name : null) ||
      (!isEmail(user?.name) && user?.name ? user.name : null) ||
      (user?.name && isEmail(user.name) ? user.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : null) ||
      "Staff Akademi"
    );
  })();

  const joinDate = (() => {
    const raw =
      mergedProfile?.join_date ||
      mergedProfile?.joined_at ||
      mergedProfile?.hire_date ||
      mergedProfile?.hired_at ||
      mergedProfile?.start_date ||
      mergedProfile?.started_at ||
      mergedProfile?.tanggal_masuk ||
      mergedProfile?.tgl_masuk ||
      mergedProfile?.tanggal_bergabung ||
      mergedProfile?.tgl_bergabung ||
      coachApiProfile?.join_date ||
      (user?.profiles?.coach as any)?.join_date ||
      (user?.profiles?.employee as any)?.join_date ||
      localSavedProfile?.joinDate ||
      editedProfile?.joinDate ||
      "2023-01-15";
    if (!raw || raw === "-" || raw === "null" || raw === "undefined") return "-";
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    return raw;
  })();

  const kelas = (() => {
    // 1. Coba dari squad list yang dioper langsung (coachSquads)
    if (Array.isArray(coachSquads) && coachSquads.length > 0) {
      const formatted = formatCoachTeams(coachSquads);
      if (formatted && formatted !== "-") return formatted;
    }

    // 2. Coba dari mergedProfile / coachApiProfile / user teams/squads
    const rawTeams =
      mergedProfile?.teams ||
      mergedProfile?.squads ||
      mergedProfile?.batches ||
      coachApiProfile?.teams ||
      coachApiProfile?.squads ||
      coachApiProfile?.batches ||
      (user?.profiles?.coach as any)?.teams ||
      (user?.profiles?.coach as any)?.squads ||
      (mergedProfile?.team ? [mergedProfile.team] : null) ||
      (mergedProfile?.squad ? [mergedProfile.squad] : null) ||
      (mergedProfile?.batch ? [mergedProfile.batch] : null);

    if (Array.isArray(rawTeams) && rawTeams.length > 0) {
      const formatted = formatCoachTeams(rawTeams);
      if (formatted && formatted !== "-") return formatted;
    }

    const ku =
      mergedProfile?.kelompok_usia ||
      mergedProfile?.age_groups ||
      mergedProfile?.age_category ||
      mergedProfile?.kelas ||
      coachApiProfile?.kelompok_usia ||
      coachApiProfile?.age_groups ||
      (user?.profiles?.coach as any)?.kelompok_usia;

    if (ku) {
      const formatted = formatKelompokUsia(String(ku));
      if (formatted && formatted !== "-") return formatted;
    }

    // Fallback yang bermakna jika belum ada skuad spesifik yang ditetapkan
    if (isStaff) {
      return (
        mergedProfile?.position ||
        mergedProfile?.department ||
        (user?.profiles?.employee as any)?.position ||
        "Staf Operasional"
      );
    }

    return (
      mergedProfile?.specialization ||
      coachApiProfile?.specialization ||
      (user?.profiles?.coach as any)?.specialization ||
      "Pelatih Akademi"
    );
  })();

  const griisId = (() => {
    const rawCandidate =
      mergedProfile?.employee_number ||
      mergedProfile?.griis_id ||
      mergedProfile?.id_pelatih ||
      mergedProfile?.nip ||
      coachApiProfile?.employee_number ||
      coachApiProfile?.griis_id ||
      coachApiProfile?.id_pelatih ||
      coachApiProfile?.nip ||
      (user?.profiles?.coach as any)?.employee_number ||
      (user?.profiles?.coach as any)?.griis_id ||
      (user?.profiles?.coach as any)?.id_pelatih ||
      (user?.profiles?.coach as any)?.nip ||
      (user?.profiles?.employee as any)?.employee_number ||
      (user?.profiles?.employee as any)?.nip ||
      (user as any)?.employee_number ||
      (user as any)?.nip;

    if (rawCandidate && String(rawCandidate).trim() && String(rawCandidate).trim() !== "-") {
      return String(rawCandidate).trim();
    }

    // Coba dari ID coach / user yang ada
    const coachIdRaw =
      coachApiProfile?.id ||
      (user?.profiles?.coach as any)?.id ||
      (user?.profiles?.employee as any)?.id ||
      user?.id;

    if (coachIdRaw !== undefined && coachIdRaw !== null && String(coachIdRaw).trim() !== "") {
      const strId = String(coachIdRaw).trim();
      if (/^\d+$/.test(strId)) {
        return `CCH-${strId.padStart(3, "0")}`;
      }
      if (/^[a-zA-Z0-9_-]+$/.test(strId)) {
        return strId.toUpperCase().startsWith("CCH-") ? strId.toUpperCase() : `CCH-${strId}`;
      }
    }

    return isStaff ? "STF-001" : "CCH-001";
  })();

  return {
    fullName,
    email: mergedProfile?.email || user?.email || "-",
    phone:
      mergedProfile?.phone ||
      mergedProfile?.no_hp ||
      mergedProfile?.telepon ||
      user?.profiles?.coach?.phone ||
      "-",
    joinDate,
    kelas,
    specialization:
      mergedProfile?.status === "inactive" || mergedProfile?.status === "Tidak Aktif"
        ? "Tidak Aktif"
        : "Aktif",
    nickname:
      mergedProfile?.nickname ||
      mergedProfile?.nama_panggilan ||
      (mergedProfile?.full_name
        ? mergedProfile.full_name.split(" ")[0]
        : user?.name
        ? user.name.split(" ")[0]
        : "Coach"),
    ssbName: (() => {
      const val = mergedProfile?.ssb_name || "Liga TopSkor";
      return val.toLowerCase().includes("binna") ? "Liga TopSkor" : val.replace(/\bSSB\b/g, "Akademi");
    })(),
    griisId,
    birthPlace: mergedProfile?.birth_place || mergedProfile?.tempat_lahir || "-",
    birthDate: birthDateDisplay,
    age: ageDisplay,
    gender:
      mergedProfile?.gender === "female" ||
      mergedProfile?.gender === "P" ||
      mergedProfile?.gender === "Perempuan"
        ? "Perempuan"
        : "Laki-laki",
    religion: (() => {
      const r = mergedProfile?.religion || mergedProfile?.agama;
      if (!r || r === "-") return "-";
      return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
    })(),
    nik: formatNik(mergedProfile?.nik, mergedProfile?.no_ktp, "-"),
    address: mergedProfile?.address || mergedProfile?.alamat || "-",
    license:
      mergedProfile?.license_number ||
      mergedProfile?.license ||
      mergedProfile?.lisensi ||
      coachApiProfile?.license_number ||
      coachApiProfile?.license ||
      (user?.profiles?.coach as any)?.license_number ||
      (user?.profiles?.coach as any)?.license ||
      "DEV-LIC-001",
  };
}

export const resolveGenderVal = (selected: string, existing?: string) => {
  const isFemale =
    selected === "Perempuan" ||
    selected === "female" ||
    selected === "P" ||
    selected?.toLowerCase() === "perempuan";

  const ex = (existing || "").toString().trim().toLowerCase();
  if (ex === "p" || ex === "l") {
    return isFemale ? "P" : "L";
  }
  if (ex === "female" || ex === "male") {
    return isFemale ? "female" : "male";
  }
  if (ex.includes("perempuan") || ex.includes("laki")) {
    return isFemale ? "Perempuan" : "Laki-laki";
  }
  if (selected === "Laki-laki" || selected === "Perempuan") {
    return selected;
  }
  return isFemale ? "Perempuan" : "Laki-laki";
};

export const sanitizeVal = (val?: string) => {
  if (!val || val.trim() === "-" || val.trim() === "null" || val.trim() === "undefined") return "";
  return val.trim();
};

export const normalizeReligion = (val?: string) => {
  const raw = (val || "").trim().toLowerCase();
  if (!raw || raw === "-") return "islam";
  if (raw.includes("kristen")) return "kristen";
  if (raw.includes("katolik")) return "katolik";
  if (raw.includes("hindu")) return "hindu";
  if (raw.includes("buddha") || raw.includes("budha")) return "buddha";
  if (raw.includes("konghucu") || raw.includes("khonghucu")) return "konghucu";
  if (raw.includes("islam")) return "islam";
  return raw;
};

/**
 * Format pesan error agar ramah, jelas, manusiawi, dan mudah dipahami tanpa bahasa teknis
 */
export function formatProfileErrorMessage(
  error: any,
  fallbackMessage: string = "Terjadi kendala saat memproses data Anda. Silakan periksa kembali atau coba sesaat lagi."
): string {
  if (!error) return fallbackMessage;

  const status = error?.status || error?.statusCode || error?.response?.status;
  const rawMsg = String(
    error?.data?.message ||
    error?.response?.data?.message ||
    error?.message ||
    error?.error ||
    ""
  ).trim();

  const lower = rawMsg.toLowerCase();

  // 1. Validasi field spesifik (Form data diri)
  const validationErrors = error?.data?.errors || error?.response?.data?.errors;
  if (validationErrors && typeof validationErrors === "object") {
    const firstKey = Object.keys(validationErrors)[0] || "";
    const firstErr = validationErrors[firstKey];
    const fieldMsg = Array.isArray(firstErr) ? firstErr[0] : String(firstErr || "");
    const lowerFieldMsg = fieldMsg.toLowerCase();

    if (firstKey.includes("phone") || firstKey.includes("telepon") || lowerFieldMsg.includes("phone")) {
      return "Nomor kontak tidak valid. Pastikan nomor sudah benar dan masih aktif.";
    }
    if (firstKey.includes("email") || lowerFieldMsg.includes("email")) {
      return "Format alamat email tidak sesuai. Contoh: nama@gmail.com";
    }
    if (firstKey.includes("nik") || lowerFieldMsg.includes("nik")) {
      return "Nomor NIK tidak valid atau sudah pernah digunakan.";
    }
    if (firstKey.includes("photo") || firstKey.includes("avatar") || lowerFieldMsg.includes("photo")) {
      return "Foto tidak dapat diproses. Pastikan file berupa gambar dengan ukuran maksimal 5 MB.";
    }
    if (firstKey.includes("name") || firstKey.includes("nama") || lowerFieldMsg.includes("name")) {
      return "Nama belum diisi dengan benar.";
    }
  }

  // 2. Kendala data / validasi
  if (
    lower.includes("the given data was invalid") ||
    lower.includes("validation") ||
    status === 422
  ) {
    return "Data yang Anda masukkan belum sesuai. Silakan periksa kembali formulir isian Anda.";
  }

  // 3. Batas ukuran foto
  if (
    status === 413 ||
    lower.includes("too large") ||
    lower.includes("payload") ||
    lower.includes("entity too large")
  ) {
    return "Ukuran foto terlalu besar. Silakan pilih foto dengan ukuran maksimal 5 MB.";
  }

  // 4. Format berkas
  if (
    status === 415 ||
    lower.includes("unsupported media") ||
    lower.includes("mime") ||
    lower.includes("format")
  ) {
    return "Format foto tidak didukung. Silakan gunakan foto berformat JPG atau PNG.";
  }

  // 5. Autentikasi / Sesi
  if (
    status === 401 ||
    lower.includes("unauthenticated") ||
    lower.includes("token") ||
    lower.includes("unauthorized")
  ) {
    return "Sesi masuk Anda telah berakhir. Silakan masuk kembali ke aplikasi.";
  }

  // 6. Izin Akses
  if (
    status === 403 ||
    lower.includes("forbidden") ||
    lower.includes("permission")
  ) {
    return "Anda tidak memiliki akses untuk mengubah informasi ini.";
  }

  // 7. Data tidak ditemukan
  if (status === 404 || lower.includes("not found")) {
    return "Data tidak ditemukan. Silakan muat ulang halaman.";
  }

  // 8. Duplikasi data
  if (
    status === 409 ||
    lower.includes("conflict") ||
    lower.includes("already") ||
    lower.includes("sudah ada") ||
    lower.includes("terdaftar")
  ) {
    return "Data yang Anda masukkan sudah terdaftar di aplikasi.";
  }

  // 9. Koneksi Internet
  if (
    lower.includes("network") ||
    lower.includes("failed to fetch") ||
    lower.includes("timeout") ||
    lower.includes("offline") ||
    lower.includes("connection") ||
    lower.includes("internet")
  ) {
    return "Koneksi internet terputus. Pastikan perangkat Anda terhubung ke internet lalu coba lagi.";
  }

  // 10. Gangguan Sistem
  if (
    status >= 500 ||
    lower.includes("server") ||
    lower.includes("sql") ||
    lower.includes("database") ||
    lower.includes("internal") ||
    lower.includes("exception")
  ) {
    return "Sistem sedang mengalami kendala sesaat. Silakan coba kembali beberapa saat lagi.";
  }

  // 11. Saring pesan mentah agar tidak menampilkan istilah pemrograman teknis
  const hasTechJargon =
    lower.includes("request failed") ||
    lower.includes("axios") ||
    lower.includes("status code") ||
    lower.includes("error") ||
    lower.includes("null") ||
    lower.includes("undefined") ||
    lower.includes("stack") ||
    lower.includes("http") ||
    lower.includes("route") ||
    lower.includes("api") ||
    lower.includes("endpoint");

  if (rawMsg && !hasTechJargon && rawMsg.length < 80) {
    return rawMsg;
  }

  return fallbackMessage;
}
