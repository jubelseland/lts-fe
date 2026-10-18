import { resolveMediaUrl } from "@/lib/api/achievements/achievements.catalog";
import type { SquadStudent } from "./squads.schemas";

export function getSquadStudentKey(student: SquadStudent, index = 0) {
  return String(student.id || student.user_id || `${student.name}-${index}`);
}

export function getSquadStudentPhoto(student: SquadStudent) {
  return resolveMediaUrl(student.photo_url ?? student.photo_path);
}
