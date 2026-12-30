import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { employeeService, type UpdateEmployeeProfilePayload, type EmployeeLeavePayload } from "./employee.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { isAxiosError } from "axios";

/**
 * Hook untuk mengambil profil employee/staf yang sedang login
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/me
 */
export function useEmployeeProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "me"],
    enabled: options?.enabled !== undefined ? options.enabled : true,
    queryFn: async () => {
      try {
        const response = await employeeService.getProfile();
        let data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;

        if (data && typeof data === "object") {
          if ("employee" in data && data.employee && typeof data.employee === "object") {
            data = { ...data, ...data.employee };
          }

          data.birth_date = data.birth_date || data.birthdate || data.date_of_birth || data.dob || data.tanggal_lahir || data.tgl_lahir || null;
          data.birth_place = data.birth_place || data.birthplace || data.tempat_lahir || null;
          data.join_date = data.join_date || data.joined_at || data.hire_date || data.hired_at || data.start_date || data.tanggal_masuk || data.tgl_masuk || data.tanggal_bergabung || data.tgl_bergabung || data.created_at || null;

          const resolvedName = data.full_name || data.name || data.user?.name;
          if (resolvedName) {
            const store = usePwaUserStore.getState();
            // Hanya perbarui nama global jika aktor yang sedang aktif memang employee/staf, bukan pelatih
            const isEmployeeActor =
              store.user?.active_actor === "employee" ||
              store.user?.role === "employee" ||
              store.user?.role === "admin";
            if (isEmployeeActor && store.user && store.user.name !== resolvedName) {
              store.updateUser({ name: resolvedName });
            }
          }
        }

        return data ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn("Gagal mengambil profil employee:", error.response?.data?.message || error.message);
          return null;
        }
        console.warn("Gagal mengambil profil employee:", error);
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook mutasi untuk memperbarui profil employee/staf
 * PUT/PATCH {{baseUrl}}{{apiBasePath}}/pwa/employee/me
 * Payload: { full_name, phone, address, birth_place, gender, religion }
 */
export function useUpdateEmployeeProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateEmployeeProfilePayload | FormData) => employeeService.updateProfile(data),
    onSuccess: (_, variables) => {
      if (typeof variables === "object" && !(variables instanceof FormData)) {
        if (variables.full_name) {
          const store = usePwaUserStore.getState();
          if (store.user && store.user.name !== variables.full_name) {
            store.updateUser({ name: variables.full_name });
          }
        }
      }
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk mengunggah foto profil employee/staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/me/photo
 */
export function useUploadEmployeePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File | FormData) => employeeService.uploadPhoto(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk absensi check-in pegawai / staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-in
 */
export function useEmployeeCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData | Record<string, any>) => {
      return await employeeService.checkInAttendance(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance", "today"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk absensi check-out pegawai / staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-out
 */
export function useEmployeeCheckOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData | Record<string, any>) => {
      return await employeeService.checkOutAttendance(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance", "today"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook query untuk mengambil data presensi hari ini pegawai / staf
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/today
 */
export function useEmployeeTodayAttendance(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "attendance", "today"],
    queryFn: () => employeeService.getTodayAttendance(),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil riwayat / daftar presensi pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance
 */
export function useEmployeeAttendanceHistory(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "attendance", "history", params],
    queryFn: () => employeeService.getAttendanceHistory(params),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil ringkasan presensi pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/summary
 */
export function useEmployeeAttendanceSummary(
  params?: { from?: string; until?: string; period?: string } | Record<string, any>,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "attendance", "summary", params],
    queryFn: () => employeeService.getAttendanceSummary(params),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar / riwayat cuti pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
 */
export function useEmployeeLeaves(params?: Record<string, any>, options?: { enabled?: boolean }) {
  const user = usePwaUserStore((s) => s.user);
  return useQuery({
    queryKey: ["employee", "leaves", user?.id, user?.role, user?.active_actor, params],
    queryFn: () => employeeService.getEmployeeLeaves(params),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil kategori / jenis cuti & izin
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/types atau /pwa/coach/leaves/types
 */
export function useEmployeeLeaveTypes(options?: { enabled?: boolean }) {
  const actor = usePwaUserStore((s) => s.user?.active_actor);
  return useQuery({
    queryKey: ["employee", "leaves", "types", actor],
    queryFn: async () => {
      try {
        const response = await employeeService.getEmployeeLeaveTypes(actor);
        let data = response?.data ?? response;
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") {
          if (Array.isArray(data.data)) return data.data;
          if (Array.isArray(data.types)) return data.types;
          if (Array.isArray(data.categories)) return data.categories;
          if (Array.isArray(data.items)) return data.items;
          if (Array.isArray(data.leave_types)) return data.leave_types;
        }
        return Array.isArray(response) ? response : [];
      } catch {
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * Hook mutasi untuk mengajukan cuti / izin pegawai
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
 */
export function useCreateEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmployeeLeavePayload | FormData | Record<string, any>) => {
      return await employeeService.createEmployeeLeave(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook query untuk mengambil detail permohonan cuti pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/:id
 */
export function useEmployeeLeaveDetail(
  id: string | number | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "leaves", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response = await employeeService.getEmployeeLeaveDetail(id);
        return response?.data ?? response;
      } catch {
        return null;
      }
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    retry: false,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook mutasi untuk membatalkan pengajuan cuti pegawai
 * DELETE {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/:id
 */
export function useCancelEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | number) => {
      return await employeeService.cancelEmployeeLeave(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook mutasi untuk menyetujui pengajuan cuti pegawai / staf / pelatih
 */
export function useApproveEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string | number; notes?: string }) => {
      return await employeeService.approveEmployeeLeave(id, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook mutasi untuk menolak pengajuan cuti pegawai / staf / pelatih
 */
export function useRejectEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string | number; reason?: string }) => {
      return await employeeService.rejectEmployeeLeave(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook query untuk memfilter sesi pegawai berdasarkan kelompok usia (age_class_id) dan regu (squad_id)
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/filters?age_class_id={{ageClassId}}&squad_id={{squadId}}
 */
export function useEmployeeSessionFilters(
  params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "sessions", "filters", params],
    queryFn: async () => {
      try {
        const response = await employeeService.getFilteredSessions(params);
        return response?.data ?? response;
      } catch (error) {
        return null;
      }
    },
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar sesi jadwal latihan pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
 */
export function useEmployeeSessions(
  params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "sessions", params],
    queryFn: async () => {
      try {
        const response = await employeeService.getSessions(params);
        let data = response?.data ?? response;
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") {
          if (Array.isArray(data.sessions)) return data.sessions;
          if (Array.isArray(data.data)) return data.data;
          if (Array.isArray(data.items)) return data.items;
        }
        return Array.isArray(response) ? response : [];
      } catch {
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil detail satu sesi latihan employee
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/:id
 */
export function useEmployeeSessionDetail(
  id?: string | number | null,
  options?: { enabled?: boolean }
) {
  const sessId = id ? String(id).trim() : "";
  return useQuery({
    queryKey: ["employee", "sessions", "detail", sessId],
    queryFn: async () => {
      if (!sessId) return null;
      try {
        const response = await employeeService.getSessionDetail(sessId);
        return response?.data ?? response;
      } catch {
        return null;
      }
    },
    enabled: Boolean(sessId) && (options?.enabled ?? true),
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar skuad / kelas employee
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads
 */
export function useEmployeeSquads(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "squads", params],
    queryFn: async () => {
      try {
        const response = await employeeService.getSquads(params);
        let data = response?.data ?? response;
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") {
          if (Array.isArray(data.data)) return data.data;
          if (Array.isArray(data.squads)) return data.squads;
          if (Array.isArray(data.items)) return data.items;
        }
        return Array.isArray(response) ? response : [];
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn("Gagal mengambil skuad employee:", error.response?.data?.message || error.message);
          return [];
        }
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: 1000 * 60 * 2,
  });
}

import { isValidSquadId } from "@/lib/api/coach/use-coach";

/**
 * Hook query untuk mengambil detail satu skuad employee
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id
 */
export function useEmployeeSquadDetail(squadId?: string | number | null, options?: { enabled?: boolean }) {
  const isValid = isValidSquadId(squadId);
  const id = isValid ? String(squadId).trim() : "";
  return useQuery({
    queryKey: ["employee", "squads", id, "detail"],
    queryFn: async () => {
      if (!isValid || !id) return null;
      try {
        const response = await employeeService.getSquadDetail(id);
        return response?.data ?? response;
      } catch (error) {
        return null;
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    retry: false,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar siswa skuad employee
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id/students
 */
export function useEmployeeSquadStudents(squadId?: string | number | null, options?: { enabled?: boolean }) {
  const isValid = isValidSquadId(squadId);
  const id = isValid ? String(squadId).trim() : "";
  return useQuery({
    queryKey: ["employee", "squads", id, "students"],
    queryFn: async () => {
      if (!isValid || !id) return [];
      try {
        const response = await employeeService.getSquadStudents(id);
        let data = response?.data ?? response;
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") {
          if (Array.isArray(data.data)) return data.data;
          if (Array.isArray(data.students)) return data.students;
          if (Array.isArray(data.squad_students)) return data.squad_students;
          if (Array.isArray(data.players)) return data.players;
          if (Array.isArray(data.members)) return data.members;
          if (Array.isArray(data.items)) return data.items;
          if (Array.isArray(data.roster)) return data.roster;
        }
        return Array.isArray(response) ? response : [];
      } catch (error) {
        return [];
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    retry: false,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil ringkasan kehadiran skuad pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id/attendance/summary
 */
export function useEmployeeSquadAttendanceSummary(
  squadId?: string | number | null,
  date?: string,
  options?: { enabled?: boolean }
) {
  const isValid = isValidSquadId(squadId);
  const validId = isValid ? String(squadId).trim() : "";

  return useQuery({
    queryKey: ["employee", "squad", validId, "attendance-summary", date],
    queryFn: async () => {
      if (!isValid || !validId) return null;
      try {
        const response: any = await employeeService.getSquadAttendanceSummary(validId, date);
        return response?.data ?? response ?? null;
      } catch (error) {
        return null;
      }
    },
    enabled: isValid && (options?.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

/**
 * Hook query untuk mengambil data absensi sesi latihan employee
 * GET {{baseUrl}}{{apiBasePath}}/employee/sessions/{{sessionId}}/attendance
 */
export function useEmployeeSessionAttendance(
  sessionId?: string | number | null,
  options?: { enabled?: boolean; refetchInterval?: number | false }
) {
  const id = sessionId ? String(sessionId).trim() : "";
  return useQuery({
    queryKey: ["employee", "sessions", id, "attendance"],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response = await employeeService.getAttendance(id);
        return response?.data ?? response;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(`Gagal mengambil absensi sesi employee #${id}:`, error.response?.data?.message || error.message);
          return null;
        }
        return null;
      }
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    // Siswa scan QR / selfie dari HP sendiri; ambil ulang saat layar
    // dibuka/difokus + polling supaya status terbaru ikut tampil.
    staleTime: 10 * 1000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

/**
 * Hook mutasi untuk menyimpan / memperbarui data absensi sesi latihan employee
 * POST {{baseUrl}}{{apiBasePath}}/employee/sessions/{{sessionId}}/attendance
 */
export function useUpdateEmployeeSessionAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      sessionId,
      payload,
      studentId,
      status,
    }: {
      sessionId: string | number;
      payload?: any;
      studentId?: string | number;
      status?: string | null;
    }) => {
      if (studentId) {
        return await employeeService.updateStudentAttendance(sessionId, studentId, status ?? payload);
      }
      return await employeeService.saveAttendance(sessionId, payload);
    },
    onSuccess: (_, variables) => {
      const sid = String(variables.sessionId);
      queryClient.invalidateQueries({ queryKey: ["employee", "sessions", sid, "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", sid, "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", sid] });
      queryClient.invalidateQueries({ queryKey: ["employee", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
    },
  });
}

/**
 * Hook query untuk mengambil daftar pengajuan izin siswa untuk employee (GET /api/v1/pwa/employee/student-leaves)
 */
export function useEmployeeStudentLeaves(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "student-leaves", params],
    queryFn: async () => {
      try {
        const response: any = await employeeService.getStudentLeaves(params);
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
        console.warn("Gagal mengambil data izin siswa employee:", error);
        return [];
      }
    },
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook query untuk mengambil detail pengajuan izin siswa untuk employee (GET /api/v1/pwa/employee/student-leaves/:id)
 */
export function useEmployeeStudentLeaveDetail(
  id: string | number | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "student-leaves", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await employeeService.getStudentLeaveDetail(id);
        if (!response) return null;
        return response.data ?? response;
      } catch (error) {
        console.warn(`Gagal mengambil detail izin siswa #${id}:`, error);
        return null;
      }
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 30 * 1000,
  });
}

/**
 * Hook mutasi untuk menyetujui pengajuan izin siswa oleh employee
 */
export function useEmployeeApproveStudentLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const notes = typeof args === "object" ? args.notes : undefined;
      return await employeeService.approveStudentLeave(id, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "student-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "student-leaves"] });
    },
  });
}

/**
 * Hook mutasi untuk menolak pengajuan izin siswa oleh employee
 */
export function useEmployeeRejectStudentLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; reason?: string; notes?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const reason = typeof args === "object" ? (args.reason || args.notes) : undefined;
      return await employeeService.rejectStudentLeave(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "student-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "student-leaves"] });
    },
  });
}

