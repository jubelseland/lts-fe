/**
 * Utilitas Perhitungan Hari Cuti Pegawai & Pelatih
 * Aturan: Hari Minggu dan Hari Libur Nasional (Tanggal Merah) TIDAK DIHITUNG sebagai hari cuti.
 */

// Daftar Hari Libur Nasional Indonesia (2024 - 2027)
export const INDONESIAN_HOLIDAYS: Record<string, string> = {
  // ===== 2024 =====
  "2024-01-01": "Tahun Baru Masehi",
  "2024-02-08": "Isra Mi'raj Nabi Muhammad SAW",
  "2024-02-10": "Tahun Baru Imlek 2575 Kongzili",
  "2024-03-11": "Hari Suci Nyepi Tahun Baru Saka 1946",
  "2024-03-29": "Wafat Yesus Kristus",
  "2024-03-31": "Hari Paskah",
  "2024-04-10": "Hari Raya Idul Fitri 1445 H",
  "2024-04-11": "Hari Raya Idul Fitri 1445 H",
  "2024-05-01": "Hari Buruh Internasional",
  "2024-05-09": "Kenaikan Yesus Kristus",
  "2024-05-23": "Hari Raya Waisak 2568 BE",
  "2024-06-01": "Hari Lahir Pancasila",
  "2024-06-17": "Hari Raya Idul Adha 1445 H",
  "2024-07-07": "Tahun Baru Islam 1446 H",
  "2024-08-17": "Hari Kemerdekaan RI",
  "2024-09-16": "Maulid Nabi Muhammad SAW",
  "2024-12-25": "Hari Raya Natal",

  // ===== 2025 =====
  "2025-01-01": "Tahun Baru 2025 Masehi",
  "2025-01-27": "Isra Mi'raj Nabi Muhammad SAW",
  "2025-01-29": "Tahun Baru Imlek 2576 Kongzili",
  "2025-03-29": "Hari Suci Nyepi Tahun Baru Saka 1947",
  "2025-03-31": "Hari Raya Idul Fitri 1446 H",
  "2025-04-01": "Hari Raya Idul Fitri 1446 H",
  "2025-04-18": "Wafat Yesus Kristus (Jumat Agung)",
  "2025-04-20": "Kebangkitan Yesus Kristus (Paskah)",
  "2025-05-01": "Hari Buruh Internasional",
  "2025-05-12": "Hari Raya Waisak 2569 BE",
  "2025-05-29": "Kenaikan Yesus Kristus",
  "2025-06-01": "Hari Lahir Pancasila",
  "2025-06-06": "Hari Raya Idul Adha 1446 H",
  "2025-06-27": "1 Muharram / Tahun Baru Islam 1447 H",
  "2025-08-17": "Hari Kemerdekaan RI ke-80",
  "2025-09-05": "Maulid Nabi Muhammad SAW",
  "2025-12-25": "Hari Raya Natal",

  // ===== 2026 =====
  "2026-01-01": "Tahun Baru 2026 Masehi",
  "2026-01-16": "Isra Mi'raj Nabi Muhammad SAW",
  "2026-02-17": "Tahun Baru Imlek 2577 Kongzili",
  "2026-03-19": "Hari Suci Nyepi Tahun Baru Saka 1948",
  "2026-03-20": "Hari Raya Idul Fitri 1447 H",
  "2026-03-21": "Hari Raya Idul Fitri 1447 H",
  "2026-04-03": "Wafat Yesus Kristus (Jumat Agung)",
  "2026-04-05": "Kebangkitan Yesus Kristus (Paskah)",
  "2026-05-01": "Hari Buruh Internasional",
  "2026-05-14": "Kenaikan Yesus Kristus",
  "2026-05-27": "Hari Raya Idul Adha 1447 H",
  "2026-05-31": "Hari Raya Waisak 2570 BE",
  "2026-06-01": "Hari Lahir Pancasila",
  "2026-06-16": "1 Muharram / Tahun Baru Islam 1448 H",
  "2026-08-17": "Hari Kemerdekaan RI ke-81",
  "2026-08-25": "Maulid Nabi Muhammad SAW",
  "2026-12-25": "Hari Raya Natal",

  // ===== 2027 =====
  "2027-01-01": "Tahun Baru 2027 Masehi",
  "2027-01-05": "Isra Mi'raj Nabi Muhammad SAW",
  "2027-02-06": "Tahun Baru Imlek 2578 Kongzili",
  "2027-03-09": "Hari Suci Nyepi Tahun Baru Saka 1949",
  "2027-03-10": "Hari Raya Idul Fitri 1448 H",
  "2027-03-11": "Hari Raya Idul Fitri 1448 H",
  "2027-03-26": "Wafat Yesus Kristus (Jumat Agung)",
  "2027-03-28": "Kebangkitan Yesus Kristus (Paskah)",
  "2027-05-01": "Hari Buruh Internasional",
  "2027-05-06": "Kenaikan Yesus Kristus",
  "2027-05-16": "Hari Raya Idul Adha 1448 H",
  "2027-05-20": "Hari Raya Waisak",
  "2027-06-01": "Hari Lahir Pancasila",
  "2027-06-06": "1 Muharram / Tahun Baru Islam 1449 H",
  "2027-08-14": "Maulid Nabi Muhammad SAW",
  "2027-08-17": "Hari Kemerdekaan RI ke-82",
  "2027-12-25": "Hari Raya Natal",
};

// Libur tahunan tetap (bulan-hari) jika tahun di luar database di atas
const FIXED_ANNUAL_HOLIDAYS: Record<string, string> = {
  "01-01": "Tahun Baru Masehi",
  "05-01": "Hari Buruh Internasional",
  "06-01": "Hari Lahir Pancasila",
  "08-17": "Hari Kemerdekaan RI",
  "12-25": "Hari Raya Natal",
};

export interface DayDetail {
  date: string; // YYYY-MM-DD
  isSunday: boolean;
  isHoliday: boolean;
  holidayName?: string;
  isCounted: boolean;
}

export interface LeaveCalculationResult {
  totalDays: number; // Hari kerja cuti efektif
  calendarDays: number; // Total hari kalender (rentang fisik)
  sundaysCount: number; // Jumlah hari minggu
  holidaysCount: number; // Jumlah hari libur nasional (selain hari minggu)
  excludedDaysCount: number; // Total hari yang tidak dihitung
  holidays: Array<{ date: string; name: string }>;
  dayDetails: DayDetail[];
}

/**
 * Parsing tanggal string (YYYY-MM-DD) atau Date ke objek Date lokal
 * Menghindari bug pergeseran zona waktu UTC.
 */
export function parseDateLocal(input: string | Date): Date {
  if (input instanceof Date) {
    return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }
  const clean = String(input).trim().split("T")[0];
  const parts = clean.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day);
  }
  const d = new Date(input);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Format Date ke string YYYY-MM-DD
 */
export function formatYmd(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Cek apakah sebuah tanggal adalah hari Minggu
 */
export function isSundayDate(dateInput: string | Date): boolean {
  const d = parseDateLocal(dateInput);
  return d.getDay() === 0;
}

/**
 * Cek apakah sebuah tanggal adalah hari Libur Nasional
 */
export function getIndonesianHoliday(dateInput: string | Date): { isHoliday: boolean; name?: string } {
  const d = parseDateLocal(dateInput);
  const ymd = formatYmd(d);

  if (INDONESIAN_HOLIDAYS[ymd]) {
    return { isHoliday: true, name: INDONESIAN_HOLIDAYS[ymd] };
  }

  const mmDd = ymd.slice(5);
  if (FIXED_ANNUAL_HOLIDAYS[mmDd]) {
    return { isHoliday: true, name: FIXED_ANNUAL_HOLIDAYS[mmDd] };
  }

  return { isHoliday: false };
}

/**
 * Menghitung hari cuti efektif antara startDate dan endDate.
 * Hari Minggu dan Hari Libur Nasional TIDAK DIHITUNG.
 */
export function calculateLeaveDuration(
  startDateInput: string | Date | null | undefined,
  endDateInput: string | Date | null | undefined
): LeaveCalculationResult | null {
  if (!startDateInput || !endDateInput) return null;

  const start = parseDateLocal(startDateInput);
  const end = parseDateLocal(endDateInput);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return null;
  }

  const current = new Date(start.getTime());
  const dayDetails: DayDetail[] = [];
  const holidays: Array<{ date: string; name: string }> = [];
  let totalDays = 0;
  let sundaysCount = 0;
  let holidaysCount = 0;
  let calendarDays = 0;

  while (current <= end) {
    calendarDays++;
    const ymd = formatYmd(current);
    const isSunday = current.getDay() === 0;
    const holidayInfo = getIndonesianHoliday(current);

    if (isSunday) {
      sundaysCount++;
      dayDetails.push({
        date: ymd,
        isSunday: true,
        isHoliday: holidayInfo.isHoliday,
        holidayName: holidayInfo.name,
        isCounted: false,
      });
    } else if (holidayInfo.isHoliday) {
      holidaysCount++;
      holidays.push({ date: ymd, name: holidayInfo.name || "Libur Nasional" });
      dayDetails.push({
        date: ymd,
        isSunday: false,
        isHoliday: true,
        holidayName: holidayInfo.name,
        isCounted: false,
      });
    } else {
      // Hari kerja normal -> dihitung cuti
      totalDays++;
      dayDetails.push({
        date: ymd,
        isSunday: false,
        isHoliday: false,
        isCounted: true,
      });
    }

    // Geser 1 hari ke depan
    current.setDate(current.getDate() + 1);
  }

  return {
    totalDays,
    calendarDays,
    sundaysCount,
    holidaysCount,
    excludedDaysCount: sundaysCount + holidaysCount,
    holidays,
    dayDetails,
  };
}

/**
 * Menghitung jumlah hari cuti efektif dalam angka (number)
 */
export function calculateEffectiveLeaveDays(
  startDateInput: string | Date | null | undefined,
  endDateInput: string | Date | null | undefined
): number {
  const res = calculateLeaveDuration(startDateInput, endDateInput);
  if (!res) return 1;
  return res.totalDays;
}
