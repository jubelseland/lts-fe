import type { SquadStudent } from "./squads.schemas";

export const MOCK_SQUAD_STUDENTS: SquadStudent[] = [
  {
    id: "01a0656d-fae3-72e9-8f2d-2e2c8809d46c",
    tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
    user_id: "01a0656d-fad9-722d-ba7d-ab97a198f4c4",
    nik: "3213231",
    nisn: "112233",
    name: "Messi",
    birth_date: "2014-01-01",
    birth_place: "spanyol",
    age: 12,
    religion: "Islam",
    religion_code: "islam",
    gender: "Laki-laki",
    gender_code: "male",
    address: "los santos",
    phone: "0812356789",
    email: null,
    photo_path: null,
    join_date: "2026-09-03",
    registration_status: "Diterima",
    registration_status_code: "accepted",
    player_status: "Aktif",
    player_status_code: "active",
  },
];

export function getMockSquadStudents() {
  return MOCK_SQUAD_STUDENTS;
}
