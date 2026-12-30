/**
 * Kode error backend untuk absen mandiri siswa (scan QR / selfie + radius).
 * Baca `error_code`, jangan menebak dari isi pesan: "sudah tercatat" dan
 * "sudah ditetapkan pelatih" punya arti yang berbeda bagi siswa.
 */
export const SELF_ATTENDANCE_ERROR = {
  /** Siswa sudah tercatat hadir / terlambat di sesi ini. */
  alreadyRecorded: "ATTENDANCE_ALREADY_EXISTS",
  /** Pelatih mengoreksi absen mandiri siswa (mis. jadi alpa); tidak bisa ditimpa. */
  setByCoach: "ATTENDANCE_SET_BY_COACH",
} as const;

export function getApiErrorCode(error: unknown): string | null {
  const data = (error as { data?: { error_code?: unknown } } | null)?.data;
  return typeof data?.error_code === "string" ? data.error_code : null;
}

export function isAttendanceAlreadyRecorded(error: unknown): boolean {
  return getApiErrorCode(error) === SELF_ATTENDANCE_ERROR.alreadyRecorded;
}
