import { studentTeamSchema, type StudentTeam, type TeamPlayer } from "./teams.schemas";

type RosterItem = {
  id: string;
  name: string;
  position?: string | null;
  number?: number | string | null;
  is_captain?: boolean;
  photo_url?: string | null;
};

const ROSTER: RosterItem[] = [
  { id: "e1", name: "Andik Vermansyah", position: "Striker", number: 10, is_captain: true },
  { id: "e2", name: "Bima Sakti", position: "Gelandang", number: 8 },
  { id: "e3", name: "Kurniawan D.Y.", position: "Striker", number: 9 },
  { id: "e4", name: "Ponaryo Astaman", position: "Gelandang", number: 11 },
  { id: "e5", name: "Charis Yulianto", position: "Bek Tengah", number: 4 },
  { id: "e6", name: "Kurnia Meiga", position: "Kiper", number: 1 },
  { id: "e7", name: "Savion Predovic", position: "Sayap Kanan", number: 7 },
];

function normalize(value?: string | null) {
  return value?.trim().toLowerCase() || "";
}

export function getMockStudentTeam(currentUser?: {
  id?: string | null;
  name?: string | null;
}): StudentTeam {
  const currentId = currentUser?.id || "siswa-local";
  const currentName = currentUser?.name?.trim() || "Imanda";

  const alreadyInRoster = ROSTER.some(
    (player) =>
      player.id === currentId ||
      normalize(String(player.name)) === normalize(currentName)
  );

  const players: TeamPlayer[] = alreadyInRoster
    ? ROSTER.map((player) => ({
        id: String(player.id),
        student_id: String(player.id),
        name: String(player.name),
        position: player.position,
        number: player.number,
        is_captain: Boolean(player.is_captain),
        photo_url: player.photo_url,
        is_me:
          player.id === currentId ||
          normalize(String(player.name)) === normalize(currentName),
      }))
    : [
        {
          id: currentId,
          student_id: currentId,
          name: currentName,
          position: "Striker",
          number: 17,
          is_captain: false,
          is_me: true,
        },
        ...ROSTER.map((player) => ({
          id: String(player.id),
          student_id: String(player.id),
          name: String(player.name),
          position: player.position,
          number: player.number,
          is_captain: Boolean(player.is_captain),
          photo_url: player.photo_url,
          is_me: false,
        })),
      ];

  return studentTeamSchema.parse({
    id: "team-ku15",
    name: "Liga Top Skor KU-15",
    age_class: "U-15",
    description: "Skuad resmi kamu untuk latihan harian dan kompetisi Akademi.",
    is_active: true,
    coach: {
      id: "coach-budi",
      name: "Budi Santosa",
      role: "Pelatih Kepala",
    },
    coach_name: "Budi Santosa",
    staff: [
      {
        id: "coach-budi",
        profileId: "coach-budi",
        name: "Budi Santosa",
        role: "Pelatih Kepala",
        roleCode: "head",
        licenseNumber: "DEV-LIC-001",
        isActive: true,
      },
    ],
    players,
  });
}
