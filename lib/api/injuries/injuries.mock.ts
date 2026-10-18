import {
  injuryReportSchema,
  type InjuryReport,
  type InjuryStatus,
  type RecommendInjuryPayload,
  type CreateInjuryPayload,
} from "./injuries.schemas";

const STORAGE_KEY = "ssb-injury-reports";

const SEED_REPORTS: InjuryReport[] = [
  {
    id: "inj-andi-1",
    student_id: "seed-andi",
    student_name: "Andi Pratama",
    student_class: "KU-15",
    student_avatar: null,
    category_id: "engkel",
    occurred_on: "2026-09-06",
    severity: "sedang",
    description: "Terkena tekel saat latih tanding. Engkel kanan bengkak dan nyeri saat menapak.",
    can_train: false,
    status: "pending",
    recommendation: null,
    created_at: "2026-09-06T08:20:00.000Z",
    updated_at: "2026-09-06T08:20:00.000Z",
  },
  {
    id: "inj-bima-1",
    student_id: "seed-bima",
    student_name: "Bima Arya",
    student_class: "KU-17",
    student_avatar: "/bima.png",
    category_id: "lutut",
    occurred_on: "2026-09-04",
    severity: "berat",
    description: "Lutut kiri terasa nyeri menusuk setelah sprint. Sulit ditekuk penuh.",
    can_train: false,
    status: "recovering",
    recommendation: {
      note: "Istirahatkan lutut 10–14 hari. Hindari sprint dan shooting keras. Rujuk fisioterapi ACL, laporkan progres tiap sesi.",
      coach_name: "Coach Budi Santosa",
      created_at: "2026-09-04T11:05:00.000Z",
      referrals: [
        {
          id: "ref-bima-1",
          name: "Klinik Fisioterapi Mitra",
          type: "Fisioterapi",
          distance: "2.5 km",
          address: "Jl. Pemuda No. 45, Depok",
          phone: "021-555-0101",
          specialty: "Spesialis ACL & Meniscus",
        },
      ],
    },
    created_at: "2026-09-04T07:40:00.000Z",
    updated_at: "2026-09-04T11:05:00.000Z",
  },
];

function canUseStorage() {
  return typeof window !== "undefined";
}

function parseReports(raw: unknown): InjuryReport[] {
  const parsed = injuryReportSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : SEED_REPORTS;
}

export function readMockInjuryReports(): InjuryReport[] {
  if (!canUseStorage()) return SEED_REPORTS;

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REPORTS));
    return SEED_REPORTS;
  }

  try {
    return parseReports(JSON.parse(raw));
  } catch {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REPORTS));
    return SEED_REPORTS;
  }
}

function writeMockInjuryReports(reports: InjuryReport[]) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

export function listMockInjuries(studentId?: string): InjuryReport[] {
  const reports = readMockInjuryReports().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  if (!studentId) return reports;
  return reports.filter((item) => item.student_id === studentId);
}

export function createMockInjury(payload: CreateInjuryPayload): InjuryReport {
  const now = new Date().toISOString();
  const report: InjuryReport = {
    id: `inj-${Date.now()}`,
    student_id: payload.student_id,
    student_name: payload.student_name,
    student_class: payload.student_class || "KU-15",
    student_avatar: payload.student_avatar ?? null,
    category_id: payload.category_id,
    occurred_on: payload.occurred_on,
    severity: payload.severity,
    description: payload.description.trim(),
    can_train: payload.can_train,
    status: "pending",
    recommendation: null,
    created_at: now,
    updated_at: now,
  };

  writeMockInjuryReports([report, ...readMockInjuryReports()]);
  return report;
}

export function recommendMockInjury(
  id: string,
  payload: RecommendInjuryPayload
): InjuryReport {
  const reports = readMockInjuryReports();
  const index = reports.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Pengajuan cedera tidak ditemukan.");

  const now = new Date().toISOString();
  const current = reports[index];
  const next: InjuryReport = {
    ...current,
    status: current.status === "pending" ? "reviewed" : current.status,
    recommendation: {
      note: payload.note.trim(),
      coach_name: payload.coach_name || "Coach Pembimbing",
      created_at: now,
      referrals: payload.referrals ?? current.recommendation?.referrals ?? [],
    },
    updated_at: now,
  };

  const nextReports = [...reports];
  nextReports[index] = next;
  writeMockInjuryReports(nextReports);
  return next;
}

export function updateMockInjuryStatus(id: string, status: InjuryStatus): InjuryReport {
  const reports = readMockInjuryReports();
  const index = reports.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Pengajuan cedera tidak ditemukan.");

  const next: InjuryReport = {
    ...reports[index],
    status,
    updated_at: new Date().toISOString(),
  };

  const nextReports = [...reports];
  nextReports[index] = next;
  writeMockInjuryReports(nextReports);
  return next;
}
