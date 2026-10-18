import type { TrainingMaterial } from "./materials.schemas";

const DEFAULT_STEPS = [
  "Pemanasan dinamis 8–10 menit: jog, high knees, dan mobilisasi sendi.",
  "Drill utama sesuai fokus sesi, diulang 3–4 set dengan istirahat singkat.",
  "Game related: terapkan materi ke situasi kecil (rondo / latih tanding mini).",
  "Pendinginan, stretching, dan evaluasi singkat bersama pelatih.",
];

export function getMockMaterial(sessionId: string, title?: string | null): TrainingMaterial {
  const resolvedTitle = title?.trim() && title !== "-" ? title.trim() : "Materi Latihan Reguler";

  return {
    id: `materi-${sessionId}`,
    session_id: sessionId,
    title: resolvedTitle,
    description:
      "Sesi ini menata teknik, pengambilan keputusan, dan intensitas latihan sesuai fokus materi yang ditetapkan pelatih.",
    objective:
      "Siswa memahami poin kunci materi, mampu mengulang drill dengan benar, lalu menerapkannya dalam situasi permainan.",
    focus: resolvedTitle,
    duration_minutes: 90,
    steps: DEFAULT_STEPS,
    equipment: ["Bola", "Cone", "Bibs"],
    notes: null,
  };
}
