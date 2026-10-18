import type { StudentAchievement } from "./achievements.schemas";

export const MOCK_STUDENT_ACHIEVEMENTS: StudentAchievement[] = [
  {
    id: "01a085d0-2bc4-7318-a8c4-2b0e0fbd5c57",
    tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
    student_id: null,
    achievement_type_id: "01a08028-bf0b-73e4-903f-7452c107ac52",
    title: "keren ya",
    level: "Kota",
    organizer: "asep",
    achievement_date: "2026-09-09T00:00:00.000000Z",
    rank: "Juara 1",
    certificate_path: "students/certificates/eb596c12-e4b7-4330-943e-7701a4bb7e96.webp",
    notes: null,
    type: "Tim",
    type_code: "team",
    squad_id: "01a06feb-77ad-72a8-a796-d6f7be418e4f",
    location: "cehay",
    achievement_type: {
      id: "01a08028-bf0b-73e4-903f-7452c107ac52",
      name: "LALIGA",
      is_active: true,
    },
    squad: {
      id: "01a06feb-77ad-72a8-a796-d6f7be418e4f",
      name: "Tim Utama",
      code: "tim_utama",
      age_class_id: "01a06feb-3b04-7334-ae8d-b678ed011abd",
    },
  },
];

export function getMockStudentAchievements() {
  return MOCK_STUDENT_ACHIEVEMENTS;
}

export function getMockStudentAchievement(id: string) {
  return MOCK_STUDENT_ACHIEVEMENTS.find((item) => item.id === id) ?? null;
}
