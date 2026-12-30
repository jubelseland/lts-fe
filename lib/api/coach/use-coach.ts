/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { coachService } from "./coach.service";
import { employeeService } from "@/lib/api/employee/employee.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { isAxiosError } from "axios";

/**
 * Helper untuk memformat nama kelompok usia agar langsung 'U' (tanpa 'K')
 * Contoh: 'KU-15' -> 'U-15', 'KU 17' -> 'U-17', 'KU12' -> 'U-12', 'Kelompok Usia 10' -> 'U-10', '15' -> 'U-15'
 */
export function formatKelompokUsia(str?: string | null): string {
  if (!str || typeof str !== "string") return "";
  let formatted = str.trim();

  // Jika isinya murni angka, misal "15" atau "10", langsung jadi "U-15"
  if (/^[0-9]+$/.test(formatted)) {
    return `U-${formatted}`;
  }

  // Replace "Kelompok Usia" (dengan atau tanpa (KU))
  formatted = formatted.replace(/Kelompok\s*Usia(?:\s*\([a-z0-9_-]+\))?/gi, "U");

  // Replace KU-15, KU 15, KU15, K-15, K 15, K15 -> U-$1
  formatted = formatted.replace(/\bK(?:U)?\s*[-_ ]*\s*([0-9]+)/gi, "U-$1");

  // Standardize U 15, U_15, U15 -> U-15
  formatted = formatted.replace(/\bU\s*[-_ ]*\s*([0-9]+)/gi, "U-$1");

  return formatted;
}

/**
 * Mengubah array teams/squads menjadi representasi string kelompok usia tanpa huruf K
 */
export function formatCoachTeams(teamsOrSquads?: any[] | null): string {
  if (!Array.isArray(teamsOrSquads) || teamsOrSquads.length === 0) return "-";
  const names = teamsOrSquads
    .map((item: any) => {
      const ageClassName =
        typeof item?.age_class === "object"
          ? item?.age_class?.name || item?.age_class?.title
          : typeof item?.age_class === "string"
          ? item?.age_class
          : "";
      const teamName =
        item?.name ||
        item?.nama ||
        item?.code ||
        item?.kelompok_usia ||
        item?.age_group ||
        item?.title ||
        (typeof item === "string" ? item : "");

      const formattedAge = ageClassName ? formatKelompokUsia(String(ageClassName).trim()) : "";
      const formattedTeam = teamName ? String(teamName).trim() : "";

      if (formattedTeam && formattedAge) {
        if (formattedTeam.toLowerCase() === formattedAge.toLowerCase()) {
          return formattedAge;
        }
        return `${formattedTeam} (${formattedAge})`;
      }
      if (formattedAge) return formattedAge;
      if (formattedTeam) return formatKelompokUsia(formattedTeam);
      return "";
    })
    .filter(Boolean);

  return names.length > 0 ? names.join(" & ") : "-";
}

/**
 * Helper untuk membongkar struktur response backend yang bervariasi:
 * e.g. { data: { coach: {...} } }, { data: {...} }, atau langsung object
 */
function extractProfileData(response: any): Record<string, any> | null {
  if (!response || typeof response !== "object") return null;

  let target = response;
  if ("data" in target && target.data && typeof target.data === "object") {
    target = target.data;
  }

  // Handle nested coach/employee wrappers jika ada
  const coachWrapper =
    "coach" in target && target.coach && typeof target.coach === "object" ? target.coach : {};
  const employeeWrapper =
    "employee" in target && target.employee && typeof target.employee === "object" ? target.employee : {};

  // Struktur resmi CoachProfileResource dari Bruno:
  // { id, license_number, coaching_notes, photo_path, teams, employee: { full_name, phone, address, ... } }
  const employeeData = {
    ...employeeWrapper,
    ...(target.employee && typeof target.employee === "object" ? target.employee : {}),
  };
  const userData =
    employeeData.user && typeof employeeData.user === "object"
      ? employeeData.user
      : target.user && typeof target.user === "object"
      ? target.user
      : {};

  const isEmail = (val?: any) => typeof val === "string" && val.includes("@");

  // UTAMAKAN nama Pelatih (Coach), JANGAN ambil nama employee kecuali tidak ada nama coach sama sekali
  const coachFullNameCandidate =
    (!isEmail(coachWrapper.full_name) && coachWrapper.full_name ? coachWrapper.full_name : null) ||
    (!isEmail(target.full_name) && target.full_name ? target.full_name : null) ||
    (!isEmail(target.coach?.full_name) && target.coach?.full_name ? target.coach.full_name : null) ||
    (!isEmail(coachWrapper.name) && coachWrapper.name ? coachWrapper.name : null) ||
    (!isEmail(target.name) && target.name ? target.name : null) ||
    (!isEmail(target.coach?.name) && target.coach?.name ? target.coach.name : null) ||
    (!isEmail(coachWrapper.coach_name) && coachWrapper.coach_name ? coachWrapper.coach_name : null) ||
    (!isEmail(target.coach_name) && target.coach_name ? target.coach_name : null) ||
    (!isEmail(coachWrapper.nama_lengkap) && coachWrapper.nama_lengkap ? coachWrapper.nama_lengkap : null) ||
    (!isEmail(target.nama_lengkap) && target.nama_lengkap ? target.nama_lengkap : null) ||
    (!isEmail(coachWrapper.nama) && coachWrapper.nama ? coachWrapper.nama : null) ||
    (!isEmail(target.nama) && target.nama ? target.nama : null);

  const fallbackEmployeeFullName =
    (!isEmail(employeeData.full_name) && employeeData.full_name ? employeeData.full_name : null) ||
    (!isEmail(target.employee?.full_name) && target.employee?.full_name ? target.employee.full_name : null) ||
    (!isEmail(userData.full_name) && userData.full_name ? userData.full_name : null) ||
    (!isEmail(userData.name) && userData.name ? userData.name : null) ||
    employeeData.full_name ||
    null;

  const resolvedFullName =
    coachFullNameCandidate ||
    fallbackEmployeeFullName ||
    (target.name ? (isEmail(target.name) ? target.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : target.name) : null) ||
    "Pelatih Akademi";

  const firstName = resolvedFullName ? resolvedFullName.split(" ")[0] : "Pelatih";
  const resolvedNickname =
    target.nickname ||
    coachWrapper.nickname ||
    (coachFullNameCandidate ? coachFullNameCandidate.split(" ")[0] : null) ||
    employeeData.nickname ||
    firstName;

  return {
    ...userData,
    ...employeeData,
    ...target,
    ...coachWrapper,
    name: resolvedFullName,
    full_name: resolvedFullName,
    nickname: resolvedNickname,
    phone: target.phone || coachWrapper.phone || employeeData.phone || userData.phone,
    address: target.address || coachWrapper.address || employeeData.address,
    birth_date:
      target.birth_date ||
      coachWrapper.birth_date ||
      employeeData.birth_date ||
      target.birthdate ||
      coachWrapper.birthdate ||
      employeeData.birthdate ||
      target.date_of_birth ||
      coachWrapper.date_of_birth ||
      employeeData.date_of_birth ||
      target.dob ||
      employeeData.dob ||
      target.tanggal_lahir ||
      employeeData.tanggal_lahir ||
      target.tgl_lahir ||
      employeeData.tgl_lahir ||
      null,
    birth_place:
      target.birth_place ||
      employeeData.birth_place ||
      target.birthplace ||
      employeeData.birthplace ||
      target.tempat_lahir ||
      employeeData.tempat_lahir ||
      null,
    join_date:
      target.join_date ||
      employeeData.join_date ||
      target.joined_at ||
      employeeData.joined_at ||
      target.hire_date ||
      employeeData.hire_date ||
      target.hired_at ||
      employeeData.hired_at ||
      target.start_date ||
      employeeData.start_date ||
      target.tanggal_masuk ||
      employeeData.tanggal_masuk ||
      target.tgl_masuk ||
      employeeData.tgl_masuk ||
      target.tanggal_bergabung ||
      employeeData.tanggal_bergabung ||
      target.tgl_bergabung ||
      employeeData.tgl_bergabung ||
      target.created_at ||
      employeeData.created_at ||
      null,
    license: target.license_number || target.license || target.lisensi,
    license_number: target.license_number || target.license,
    position: target.position || employeeData.position || target.role_name || "Staf Akademi",
    nip: target.nip || employeeData.nip || target.employee_number || employeeData.employee_number,
    department: target.department || employeeData.department,
    photo_url: target.photo_path || employeeData.photo_path || target.photo_url || target.avatar_url,
    teams:
      target.teams ||
      employeeData.teams ||
      target.squads ||
      employeeData.squads ||
      target.batches ||
      (target.team ? [target.team] : []) ||
      [],
    squads:
      target.squads ||
      employeeData.squads ||
      target.teams ||
      employeeData.teams ||
      target.batches ||
      (target.squad ? [target.squad] : []) ||
      [],
    kelompok_usia:
      target.kelompok_usia ||
      employeeData.kelompok_usia ||
      target.age_groups ||
      target.age_category ||
      target.age_class ||
      target.kelas ||
      null,
    employee_number: target.employee_number || employeeData.employee_number || target.nip,
  };
}

export function useCoachProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["coach", "me"],
    queryFn: async () => {
      try {
        const response = await coachService.getProfile();
        let parsed = extractProfileData(response);

        // Jika response coach/me belum memiliki birth_date atau join_date,
        // pinjam hanya field tanggal/biodata dari employee profile tanpa mengubah identitas coach
        const store = usePwaUserStore.getState();
        const empProfile = store.user?.profiles?.employee;
        if (empProfile && (!parsed?.birth_date || !parsed?.join_date || !parsed?.birth_place)) {
          parsed = {
            ...parsed,
            birth_date: parsed?.birth_date || empProfile.birth_date || null,
            join_date: parsed?.join_date || empProfile.join_date || null,
            birth_place: parsed?.birth_place || empProfile.birth_place || null,
            gender: parsed?.gender || empProfile.gender || null,
            religion: parsed?.religion || empProfile.religion || null,
            phone: parsed?.phone || empProfile.phone || null,
            address: parsed?.address || empProfile.address || null,
          };
        }

        // Update user store global jika ada nama eksplisit dari profil coach
        const coachName = parsed?.full_name || parsed?.name;
        const isCoachContext =
          store.user?.active_actor === "coach" ||
          store.user?.role === "teacher" ||
          !store.user?.active_actor ||
          Boolean(store.user?.profiles?.coach);
        if (coachName && isCoachContext) {
          if (store.user && store.user.name !== coachName) {
            store.updateUser({ name: coachName });
          }
        }

        return parsed;
      } catch (error: any) {
        return null;
      }
    },
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateCoachProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, any> | FormData) => coachService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useUploadCoachPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File | FormData) => coachService.uploadPhoto(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook pintar yang otomatis memilih antara `coach` atau `employee`
 * berdasarkan active_actor atau role pengguna saat ini.
 */
export function useStaffOrCoachProfile() {
  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  return useQuery({
    queryKey: [isEmployee ? "employee" : "coach", "me"],
    queryFn: async () => {
      try {
        const response = isEmployee
          ? await employeeService.getProfile()
          : await coachService.getProfile();
        const parsed = extractProfileData(response);

        // Update user store global jika ada full_name dari profil API
        if (parsed?.full_name) {
          const store = usePwaUserStore.getState();
          if (store.user && store.user.name !== parsed.full_name) {
            store.updateUser({ name: parsed.full_name });
          }
        }

        return parsed;
      } catch (error: any) {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook untuk mengambil daftar skuad pelatih (GET /api/v1/pwa/coach/squads).
 */
export function useCoachSquads(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["coach", "squads"],
    queryFn: async () => {
      try {
        const response: any = await coachService.getSquads();
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (response.data && Array.isArray(response.data.squads)) return response.data.squads;
        if (Array.isArray(response.squads)) return response.squads;
        if (Array.isArray(response.items)) return response.items;
        if (Array.isArray(response.teams)) return response.teams;
        return response.data ? (Array.isArray(response.data) ? response.data : [response.data]) : [];
      } catch (error) {
        console.warn("Gagal mengambil data skuad pelatih:", error);
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    retry: 1,
    staleTime: 3 * 60 * 1000,
  });
}

export function isValidSquadId(squadId?: string | number | null): boolean {
  if (!squadId) return false;
  const s = String(squadId).trim().toLowerCase();
  if (!s || s === "0" || s === "null" || s === "undefined" || s === "-1" || s === "squad-active") {
    return false;
  }
  if (
    s.startsWith("sq-") ||
    s.startsWith("squad-") ||
    s.startsWith("mock-") ||
    s.startsWith("team-") ||
    s.startsWith("temp-") ||
    s.startsWith("placeholder-")
  ) {
    return false;
  }
  return true;
}

/**
 * Hook untuk mengambil detail satu skuad pelatih (GET /api/v1/pwa/coach/squads/:id).
 */
export function useCoachSquadDetail(squadId?: string | number | null, options?: { enabled?: boolean }) {
  const isValid = isValidSquadId(squadId);
  const validId = isValid ? String(squadId).trim() : "";

  return useQuery({
    queryKey: ["coach", "squad", validId, "detail"],
    queryFn: async () => {
      if (!isValid || !validId) return null;
      try {
        const response = await coachService.getSquadDetail(validId);
        if (response && typeof response === "object" && "data" in response && response.data) {
          return response.data;
        }
        return response;
      } catch (error) {
        console.warn(`Gagal mengambil detail skuad ${validId}:`, error);
        return null;
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    retry: false,
    staleTime: 3 * 60 * 1000,
  });
}

/**
 * Hook untuk mengambil siswa dalam skuad pelatih (GET /api/v1/pwa/coach/squads/:id/students).
 */
export function useCoachSquadStudents(squadId?: string | number | null, options?: { enabled?: boolean }) {
  const isValid = isValidSquadId(squadId);
  const validId = isValid ? String(squadId).trim() : "";

  return useQuery({
    queryKey: ["coach", "squad", validId, "students"],
    queryFn: async () => {
      if (!isValid || !validId) return [];
      try {
        const response: any = await coachService.getSquadStudents(validId);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (response.data && Array.isArray(response.data.students)) return response.data.students;
        if (response.data && Array.isArray(response.data.members)) return response.data.members;
        if (response.data && Array.isArray(response.data.players)) return response.data.players;
        if (Array.isArray(response.students)) return response.students;
        if (Array.isArray(response.members)) return response.members;
        if (Array.isArray(response.players)) return response.players;
        return response.data ? (Array.isArray(response.data) ? response.data : [response.data]) : [];
      } catch (error) {
        console.warn(`Gagal mengambil siswa skuad ${validId}:`, error);
        return [];
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    retry: false,
    staleTime: 3 * 60 * 1000,
  });
}

/**
 * Hook untuk mengambil ringkasan kehadiran skuad pelatih (GET /api/v1/pwa/coach/squads/:id/attendance/summary).
 */
export function useCoachSquadAttendanceSummary(
  squadId?: string | number | null,
  date?: string,
  options?: { enabled?: boolean }
) {
  const isValid = isValidSquadId(squadId);
  const validId = isValid ? String(squadId).trim() : "";

  return useQuery({
    queryKey: ["coach", "squad", validId, "attendance-summary", date],
    queryFn: async () => {
      if (!isValid || !validId) return null;
      try {
        const response: any = await coachService.getSquadAttendanceSummary(validId, date);
        return response?.data ?? response ?? null;
      } catch (error) {
        console.warn(`Gagal mengambil summary kehadiran skuad ${validId}:`, error);
        return null;
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

/**
 * Hook untuk mengambil daftar sesi latihan pelatih (GET /api/v1/pwa/coach/sessions).
 */
export function useCoachSessions(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["coach", "sessions", params],
    queryFn: async () => {
      try {
        const response: any = await coachService.getSessions(params);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (Array.isArray(response.sessions)) return response.sessions;
        if (Array.isArray(response.schedules)) return response.schedules;
        if (Array.isArray(response.items)) return response.items;
        return response.data ?? response;
      } catch (error) {
        console.warn("Gagal mengambil sesi latihan pelatih:", error);
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    retry: 1,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Hook untuk mengambil detail satu sesi latihan pelatih (GET /api/v1/pwa/coach/sessions/:sessionId).
 */
export function useCoachSessionDetail(sessionId?: string | null, options?: { enabled?: boolean }) {
  const id = sessionId ? String(sessionId).trim() : "";
  return useQuery({
    queryKey: ["coach", "sessions", id, "detail"],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await coachService.getSessionDetail(id);
        if (!response) return null;
        if (response.data && typeof response.data === "object") return response.data;
        return response;
      } catch (error) {
        console.warn(`Gagal mengambil detail sesi pelatih ${id}:`, error);
        return null;
      }
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    retry: 1,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook untuk mengambil presensi sesi latihan pelatih (GET /api/v1/pwa/coach/sessions/:sessionId/attendance).
 */
export function useCoachSessionAttendance(
  sessionId?: string | null,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const id = sessionId ? String(sessionId).trim() : "";
  return useQuery({
    queryKey: ["coach", "sessions", id, "attendance"],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await coachService.getSessionAttendance(id);
        if (!response) return null;
        if (response.data && typeof response.data === "object") return response.data;
        return response;
      } catch (error) {
        return null;
      }
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    // Siswa scan QR / selfie dari HP sendiri, jadi cache di HP pelatih tidak
    // ikut ter-invalidate. Ambil ulang saat layar dibuka/difokus + polling.
    staleTime: 10 * 1000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Hook untuk memperbarui status absensi satu siswa pada sesi latihan.
 */
export function useUpdateCoachSessionAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionId,
      studentId,
      status,
    }: {
      sessionId: string;
      studentId: string;
      status: string | null;
    }) => coachService.updateSessionStudentAttendance(sessionId, studentId, status),
    onSuccess: (_, variables) => {
      const sid = String(variables.sessionId);
      queryClient.invalidateQueries({
        queryKey: ["coach", "sessions", sid, "attendance"],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee", "sessions", sid, "attendance"],
      });
      queryClient.invalidateQueries({
        queryKey: ["coach", "sessions", sid],
      });
      queryClient.invalidateQueries({
        queryKey: ["employee", "sessions"],
      });
      queryClient.invalidateQueries({
        queryKey: ["schedules"],
      });
    },
  });
}

/**
 * Hook untuk mengambil seluruh daftar riwayat presensi pelatih (GET /api/v1/pwa/coach/attendance).
 */
export function useCoachAttendanceHistory(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["coach", "attendance", "history"],
    queryFn: async () => {
      try {
        const response: any = await coachService.getAttendanceHistory();
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        return [];
      } catch (error) {
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook untuk mengambil ringkasan presensi pelatih
 * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/attendance/summary
 */
export function useCoachAttendanceSummary(
  params?: { from?: string; until?: string; period?: string } | Record<string, any>,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["coach", "attendance", "summary", params],
    queryFn: async () => {
      try {
        const response: any = await coachService.getAttendanceSummary(params);
        return response?.data ?? response;
      } catch {
        return null;
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 60 * 1000,
  });
}

/**
 * Hook mutasi untuk check-in pelatih pada sesi latihan
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/{{sessionId}}/check-in
 */
export function useCoachCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      sessionId,
      payload,
    }: {
      sessionId: string;
      payload?: FormData | Record<string, any>;
    }) => {
      return await coachService.checkInSession(sessionId, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

/**
 * Hook mutasi untuk check-out pelatih pada sesi latihan
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/{{sessionId}}/check-out
 */
export function useCoachCheckOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      sessionId,
      payload,
    }: {
      sessionId: string;
      payload?: FormData | Record<string, any>;
    }) => {
      return await coachService.checkOutSession(sessionId, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

/**
 * Hook untuk mengambil daftar pengajuan izin siswa untuk pelatih (GET /api/v1/pwa/coach/student-leaves).
 */
export function useCoachStudentLeaves(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["coach", "student-leaves", params],
    queryFn: async () => {
      try {
        const response: any = await coachService.getStudentLeaves(params);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (Array.isArray(response.student_leaves)) return response.student_leaves;
        if (response.data && Array.isArray(response.data.student_leaves)) return response.data.student_leaves;
        if (Array.isArray(response.leaves)) return response.leaves;
        if (response.data && Array.isArray(response.data.leaves)) return response.data.leaves;
        if (Array.isArray(response.items)) return response.items;
        if (response.data && Array.isArray(response.data.items)) return response.data.items;
        return response.data ?? response;
      } catch (error) {
        console.warn("Gagal mengambil data pengajuan izin siswa:", error);
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook untuk mengambil detail 1 pengajuan izin siswa untuk pelatih
 * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id
 */
export function useCoachStudentLeaveDetail(id: string | number | null | undefined) {
  return useQuery({
    queryKey: ["coach", "student-leaves", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await coachService.getStudentLeaveDetail(id);
        if (!response) return null;
        return response.data ?? response;
      } catch (error) {
        console.warn(`Gagal mengambil detail izin siswa #${id}:`, error);
        return null;
      }
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/**
 * Hook mutasi untuk menyetujui pengajuan izin siswa
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id/approve
 */
export function useApproveStudentLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const notes = typeof args === "object" ? args.notes : undefined;
      return await coachService.approveStudentLeave(id, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "student-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "student-leaves"] });
    },
  });
}

/**
 * Hook mutasi untuk menolak pengajuan izin siswa
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id/reject
 */
export function useRejectStudentLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; reason?: string; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const reason = typeof args === "object" ? (args.reason || args.notes) : undefined;
      return await coachService.rejectStudentLeave(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "student-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "student-leaves"] });
    },
  });
}

/**
 * Hook untuk mengambil daftar cedera siswa untuk pelatih
 * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries
 */
export function useCoachInjuriesList(params?: Record<string, any>) {
  return useQuery({
    queryKey: ["coach", "injuries", params],
    queryFn: async () => {
      try {
        const response: any = await coachService.getInjuries(params);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (Array.isArray(response.injuries)) return response.injuries;
        return response.data ?? response;
      } catch (error) {
        console.warn("Gagal mengambil data laporan cedera pelatih:", error);
        return [];
      }
    },
    staleTime: 30 * 1000,
  });
}

/**
 * Hook untuk mengambil detail 1 laporan cedera pelatih
 * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id
 */
export function useCoachInjuryDetailView(id: string | number | null | undefined) {
  return useQuery({
    queryKey: ["coach", "injuries", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await coachService.getInjuryDetail(id);
        if (!response) return null;
        return response.data ?? response;
      } catch (error) {
        console.warn(`Gagal mengambil detail cedera #${id}:`, error);
        return null;
      }
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/**
 * Hook mutasi untuk menyetujui laporan cedera oleh pelatih
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/approve
 */
export function useCoachApproveInjury() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; note?: string; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const note = typeof args === "object" ? (args.note || args.notes) : undefined;
      return await coachService.approveInjury(id, note);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "injuries"] });
      queryClient.invalidateQueries({ queryKey: ["injuries"] });
    },
  });
}

/**
 * Hook mutasi untuk menolak laporan cedera oleh pelatih
 * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/reject
 */
export function useCoachRejectInjury() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; reason?: string; note?: string; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const reason = typeof args === "object" ? (args.reason || args.note || args.notes) : undefined;
      return await coachService.rejectInjury(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "injuries"] });
      queryClient.invalidateQueries({ queryKey: ["injuries"] });
    },
  });
}

