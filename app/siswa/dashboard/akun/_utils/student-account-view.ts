import type { AuthUser } from "@/lib/api/auth/auth.schemas";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { formatNik } from "@/lib/utils/format-nik";
import type { StudentGuardianRelation } from "@/lib/api/students/students.schemas";

type UnknownRecord = Record<string, unknown>;

export interface AccountGuardian {
  id: string;
  name: string;
  relation: string;
  /** Backend relation code; decides which record a new entry creates. */
  relationCode: StudentGuardianRelation;
  /** True when the record exists in the backend and can be PATCHed by id. */
  persisted: boolean;
  occupation: string;
  address: string;
  phone: string;
}

export interface StudentAccountView {
  avatarSrc: string;
  fullName: string;
  nickname: string;
  ssbName: string;
  birthPlace: string;
  birthDate: string;
  birthDateInput: string;
  age: string;
  gender: string;
  nationalityCode: string;
  religion: string;
  email: string;
  nik: string;
  groupClass: string;
  phone: string;
  address: string;
  guardians: AccountGuardian[];
  /** Guardians plus empty father/mother slots the student can still fill in. */
  editableGuardians: AccountGuardian[];
  parents: {
    fatherName: string;
    fatherOccupation: string;
    motherName: string;
    motherOccupation: string;
    emergencyPhone: string;
    parentsAddress: string;
  };
}

export interface StudentAccountEdits {
  fullName: string;
  email?: string;
  nickname?: string;
  nationality?: string;
  gender?: string;
  birthPlace: string;
  birthDate: string;
  religion: string;
  phone: string;
  address: string;
}

function record(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}

function text(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim() && value.trim() !== "-") {
      return value.trim();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return "-";
}

function rawText(...values: unknown[]) {
  const value = text(...values);
  return value === "-" ? "" : value;
}

function formatDate(value: unknown) {
  if (!value) return "-";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateInput(value: unknown) {
  if (!value) return "";
  const rawValue = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(rawValue)) return rawValue.slice(0, 10);

  const date = new Date(rawValue);
  if (Number.isNaN(date.getTime())) return "";

  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function calculateAge(value: unknown) {
  if (!value) return "-";
  const birth = new Date(String(value));
  if (Number.isNaN(birth.getTime())) return "-";

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDelta = today.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }

  return age >= 0 && age < 120 ? String(age) : "-";
}

function normalizeGender(value: unknown) {
  const gender = String(value || "").toLowerCase();
  if (gender === "l" || gender.includes("laki") || gender.includes("male")) {
    return "Laki-laki";
  }
  if (gender === "p" || gender.includes("perempuan") || gender.includes("female")) {
    return "Perempuan";
  }
  return text(value);
}

function normalizeAgeGroup(profile: UnknownRecord, user: UnknownRecord, age: string) {
  const batch = record(profile.batch);
  const squad = record(profile.squad);
  const batchAgeClass = record(batch.age_class);
  const squadAgeClass = record(squad.age_class);
  const userStudent = record(record(user.profiles).student);
  const candidates: unknown[] = [
    profile.kelompok_usia,
    profile.kelompok_umur,
    profile.ku,
    profile.age_class,
    profile.age_group,
    profile.ageClass,
    profile.ageGroup,
    batchAgeClass.name,
    batchAgeClass.code,
    batch.age_class,
    batch.name,
    profile.batch_name,
    profile.class_name,
    profile.kelas,
    profile.group_class,
    profile.groupClass,
    squadAgeClass.name,
    squadAgeClass.code,
    squad.age_class,
    squad.name,
    profile.squad_name,
    userStudent.age_class,
    userStudent.kelompok_usia,
    userStudent.kelompok_umur,
    userStudent.ku,
    userStudent.batch_name,
    userStudent.class_name,
    userStudent.kelas,
    userStudent.group_class,
    user.age_class,
    user.kelompok_usia,
    user.kelas,
    record(user.batch).name,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      const value = candidate.trim();
      if (!/^(undefined|null|-)$/.test(value.toLowerCase())) {
        return value.replace(/^k(?=u[\s-]?\d)/i, "");
      }
    }
    if (typeof candidate === "number" && candidate > 0 && candidate < 100) {
      return `U ${candidate}`;
    }
  }

  const numericAge = Number(
    profile.age ?? userStudent.age ?? age.replace(/\D/g, ""),
  );
  return numericAge >= 5 && numericAge <= 25 ? `U ${numericAge}` : "U 12";
}

const RELATION_LABELS: Record<StudentGuardianRelation, string> = {
  father: "Ayah",
  mother: "Ibu",
  guardian: "Wali",
};

function relationCodeOf(code: unknown, label: string, fallbackId: string): StudentGuardianRelation {
  const value = String(code || label || fallbackId).toLowerCase();
  if (value === "father" || /ayah|father|bapak/.test(value)) return "father";
  if (value === "mother" || /ibu|mother/.test(value)) return "mother";
  return "guardian";
}

function normalizeGuardian(value: unknown, fallbackId: string, persisted = false): AccountGuardian {
  const guardian = record(value);
  const name = rawText(guardian.name, guardian.nama);
  const relation = rawText(guardian.relation, guardian.hubungan);
  const relationCode = relationCodeOf(guardian.relation_code, relation, fallbackId);
  return {
    id: text(guardian.id, fallbackId),
    name: name || "-",
    relation: relation || RELATION_LABELS[relationCode],
    relationCode,
    persisted: persisted && Boolean(rawText(guardian.id)),
    occupation: rawText(guardian.occupation, guardian.pekerjaan),
    address: rawText(guardian.address, guardian.alamat),
    phone: rawText(guardian.phone, guardian.telepon, guardian.no_hp),
  };
}

function normalizeGuardians(
  profile: UnknownRecord,
  user: UnknownRecord,
  apiGuardians: unknown,
) {
  const profileGuardians = Array.isArray(profile.guardians) ? profile.guardians : [];
  const userGuardians = Array.isArray(record(user.profiles).guardians)
    ? (record(user.profiles).guardians as unknown[])
    : [];
  const source = Array.isArray(apiGuardians) && apiGuardians.length > 0
    ? apiGuardians
    : profileGuardians.length > 0
      ? profileGuardians
      : userGuardians;

  const guardians = source
    .map((guardian, index) =>
      normalizeGuardian(guardian, `guardian-${index + 1}`, true),
    )
    .filter((g) => g.name && g.name !== "-");

  const father = record(profile.father);
  const mother = record(profile.mother);
  const fatherName = rawText(father.name, father.nama, profile.father_name, profile.nama_ayah);
  const motherName = rawText(mother.name, mother.nama, profile.mother_name, profile.nama_ibu);

  if (fatherName && !guardians.some((item) => /ayah|father|bapak/i.test(item.relation))) {
    guardians.unshift(normalizeGuardian({
      ...father,
      id: father.id || "father",
      name: fatherName,
      relation: rawText(father.relation, father.hubungan) || "Ayah",
      occupation: rawText(father.occupation, father.pekerjaan, profile.father_occupation, profile.pekerjaan_ayah),
      address: rawText(father.address, father.alamat),
      phone: rawText(father.phone, father.telepon, father.no_hp, profile.emergency_phone),
    }, "father"));
  }

  if (motherName && !guardians.some((item) => /ibu|mother/i.test(item.relation))) {
    guardians.push(normalizeGuardian({
      ...mother,
      id: mother.id || "mother",
      name: motherName,
      relation: rawText(mother.relation, mother.hubungan) || "Ibu",
      occupation: rawText(mother.occupation, mother.pekerjaan, profile.mother_occupation, profile.pekerjaan_ibu),
      address: rawText(mother.address, mother.alamat),
      phone: rawText(mother.phone, mother.telepon, mother.no_hp, profile.emergency_phone),
    }, "mother"));
  }

  return guardians;
}

function emptyGuardianSlot(relationCode: "father" | "mother"): AccountGuardian {
  return {
    id: `new-${relationCode}`,
    name: "",
    relation: RELATION_LABELS[relationCode],
    relationCode,
    persisted: false,
    occupation: "",
    address: "",
    phone: "",
  };
}

/** Father first, mother second, then other guardians; missing parents become empty slots. */
function buildEditableGuardians(guardians: AccountGuardian[]) {
  const father = guardians.find((g) => g.relationCode === "father");
  const mother = guardians.find((g) => g.relationCode === "mother");
  const others = guardians.filter((g) => g !== father && g !== mother);

  return [
    father ?? emptyGuardianSlot("father"),
    mother ?? emptyGuardianSlot("mother"),
    ...others,
  ].map((g) => (g.name === "-" ? { ...g, name: "" } : g));
}

function findFatherAndMother(guardians: AccountGuardian[]) {
  let father: AccountGuardian | undefined;
  let mother: AccountGuardian | undefined;

  // 1. Explicit relation match
  for (const g of guardians) {
    if (!father && /ayah|father|bapak/i.test(g.relation)) {
      father = g;
    } else if (!mother && /ibu|mother/i.test(g.relation)) {
      mother = g;
    }
  }

  // 2. If father is not found, take first available guardian that is not the mother and not marked as ibu
  if (!father && guardians.length > 0) {
    const candidate = guardians.find((g) => g !== mother && !/ibu|mother/i.test(g.relation));
    if (candidate) {
      father = candidate;
    }
  }

  // 3. If mother is not found, take another guardian that is not already used as father
  if (!mother && guardians.length > 1) {
    const candidate = guardians.find((g) => g !== father);
    if (candidate) {
      mother = candidate;
    }
  }

  return { father, mother };
}

export function normalizeStudentAccount(
  userValue: AuthUser | null | undefined,
  apiProfile: unknown,
  apiGuardians: unknown,
  edits: Partial<StudentAccountEdits> | null,
): StudentAccountView {
  const user = record(userValue);
  const profile = {
    ...record(record(user.profiles).student),
    ...record(apiProfile),
  };
  const rawBirthDate = profile.birthdate ?? profile.birth_date ?? profile.tanggal_lahir;
  const age = edits?.birthDate ? calculateAge(edits.birthDate) : calculateAge(rawBirthDate);
  const guardians = normalizeGuardians(profile, user, apiGuardians);
  const { father, mother } = findFatherAndMother(guardians);
  const fullName = text(profile.name, profile.nama, profile.full_name, user.name);

  return {
    avatarSrc: resolveAvatarUrl(
      String(
        profile.photo_url ||
          profile.photo_path ||
          profile.photo ||
          profile.foto ||
          profile.avatar_url ||
          user.avatar_url ||
          "",
      ),
    ),
    fullName: edits?.fullName || fullName,
    nickname: edits?.nickname || text(profile.nickname, profile.nama_panggilan, profile.panggilan, fullName.split(/\s+/)[0]),
    ssbName: text(profile.ssb_name, profile.tenant_name, record(profile.tenant).name, "Liga Top Skor"),
    birthPlace: edits?.birthPlace || text(profile.birth_place, profile.tempat_lahir, profile.birthplace),
    birthDate: edits?.birthDate ? formatDate(edits.birthDate) : formatDate(rawBirthDate),
    birthDateInput: edits?.birthDate ? formatDateInput(edits.birthDate) : formatDateInput(rawBirthDate),
    age,
    gender: edits?.gender ? normalizeGender(edits.gender) : normalizeGender(profile.gender_code ?? profile.gender ?? profile.jenis_kelamin ?? user.gender),
    nationalityCode: rawText(edits?.nationality, profile.nationality_code, profile.nationality, user.nationality),
    religion: edits?.religion || text(profile.religion, profile.agama),
    email: edits?.email || text(profile.email, user.email),
    nik: formatNik(
      profile.nik,
      profile.no_nik,
      profile.no_ktp,
      profile.identity_number,
      record(profile.student).nik,
      record(profile.student).no_nik,
      record(profile.student).no_ktp,
      record(record(user.profiles).student).nik,
      user.nik,
      user.no_nik,
    ),
    groupClass: normalizeAgeGroup(profile, user, age),
    phone: edits?.phone || text(profile.phone, profile.no_hp, profile.telepon, user.phone),
    address: edits?.address || text(profile.address, profile.alamat, user.address),
    guardians,
    editableGuardians: buildEditableGuardians(guardians),
    parents: {
      fatherName: rawText(father?.name, profile.father_name, profile.nama_ayah) || "-",
      fatherOccupation: rawText(father?.occupation, profile.father_occupation, profile.pekerjaan_ayah) || "-",
      motherName: rawText(mother?.name, profile.mother_name, profile.nama_ibu) || "-",
      motherOccupation: rawText(mother?.occupation, profile.mother_occupation, profile.pekerjaan_ibu) || "-",
      emergencyPhone: rawText(father?.phone, mother?.phone, profile.emergency_phone, profile.guardian_phone) || "-",
      parentsAddress: rawText(father?.address, mother?.address, profile.parent_address) || "-",
    },
  };
}
