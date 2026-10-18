import type { MaterialSessionHint, TrainingMaterial } from "./materials.schemas";

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

function cleanText(val: unknown): string | null {
  if (val == null) return null;

  if (typeof val === "string") {
    let trimmed = val.trim();
    if (!trimmed || trimmed === "-" || isUuid(trimmed)) return null;

    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        const res = cleanText(parsed);
        if (res) return res;
      } catch {
        // continue
      }
    }

    return trimmed;
  }

  if (Array.isArray(val)) {
    const items: string[] = [];
    for (const item of val) {
      const parsed = cleanText(item);
      if (parsed && !items.includes(parsed)) {
        items.push(parsed);
      }
    }
    return items.length > 0 ? items.join(", ") : null;
  }

  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const candidates = [
      obj.training_focus,
      obj.trainingFocus,
      obj.focus,
      obj.title,
      obj.name,
      obj.topic,
      obj.label,
      obj.text,
      obj.value,
      obj.description,
    ];
    for (const cand of candidates) {
      const candText = cleanText(cand);
      if (candText) return candText;
    }
    if (typeof obj.id === "string" && !isUuid(obj.id) && obj.id.trim()) {
      return obj.id.trim();
    }
    if (typeof obj.en === "string" && !isUuid(obj.en) && obj.en.trim()) {
      return obj.en.trim();
    }
  }

  return null;
}

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

function stripHtml(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanPlain(val: unknown): string | null {
  const text = cleanText(val);
  if (!text) return null;
  return looksLikeHtml(text) ? stripHtml(text) || null : text;
}

function cleanRich(val: unknown): string | null {
  return cleanText(val);
}

function isPlainDuplicate(text: string | null | undefined, title: string) {
  if (!text?.trim() || !title.trim()) return !text?.trim();
  if (looksLikeHtml(text)) return false;
  return text.trim().toLowerCase() === title.trim().toLowerCase();
}

function unwrapSession(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;

  if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) {
    const data = obj.data as Record<string, unknown>;
    if (data.session && typeof data.session === "object") {
      return data.session as Record<string, unknown>;
    }
    if (data.material && typeof data.material === "object" && data.id) {
      return data;
    }
    if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
      return data.data as Record<string, unknown>;
    }
    return data;
  }

  if (obj.session && typeof obj.session === "object") {
    return obj.session as Record<string, unknown>;
  }

  return obj;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return null;
}

function pickTitle(source: Record<string, unknown>, hint?: MaterialSessionHint): string {
  const nested =
    asRecord(source.training_material) ||
    asRecord(source.material) ||
    asRecord(source.materi) ||
    asRecord(source.module) ||
    asRecord(source.syllabus) ||
    asRecord(source.session) ||
    asRecord(source.training_session) ||
    asRecord(source.schedule);

  const candidates = [
    source.training_focus,
    source.trainingFocus,
    nested?.training_focus,
    nested?.trainingFocus,
    source.training_focus_description,
    nested?.training_focus_description,
    source.focus,
    nested?.focus,
    nested?.title,
    nested?.name,
    nested?.topic,
    source.material_title,
    source.materi,
    source.materi_latihan,
    source.topic,
    source.topic_title,
    source.title,
    source.theme,
    hint?.title,
  ];

  for (const candidate of candidates) {
    const text = cleanPlain(candidate);
    if (text && text !== "-") return text;
  }

  return "Materi Latihan";
}

function pickLongText(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const text = cleanRich(source[key]);
    if (text) return text;
  }
  return null;
}

function normalizeStepItem(item: unknown): string | null {
  if (typeof item === "string") return cleanText(item);
  const rec = asRecord(item);
  if (!rec) return null;
  return (
    cleanText(rec.title) ||
    cleanText(rec.name) ||
    cleanText(rec.topic) ||
    cleanText(rec.description) ||
    cleanText(rec.instruction) ||
    cleanText(rec.text)
  );
}

function pickSteps(source: Record<string, unknown>): string[] {
  const nested =
    asRecord(source.training_material) ||
    asRecord(source.material) ||
    asRecord(source.materi) ||
    asRecord(source.module) ||
    asRecord(source.syllabus);

  const pools = [
    source.steps,
    source.drills,
    source.drill_items,
    source.items,
    source.points,
    source.checklist,
    source.syllabus_items,
    source.training_steps,
    nested?.steps,
    nested?.drills,
    nested?.items,
    nested?.points,
  ];

  for (const pool of pools) {
    if (!Array.isArray(pool) || pool.length === 0) continue;
    const steps = pool.map(normalizeStepItem).filter((step): step is string => Boolean(step));
    if (steps.length > 0) return steps;
  }

  return [];
}

function pickEquipment(source: Record<string, unknown>): string[] {
  const nested =
    asRecord(source.training_material) ||
    asRecord(source.material) ||
    asRecord(source.materi);

  const pools = [source.equipment, source.tools, nested?.equipment, nested?.tools];
  for (const pool of pools) {
    if (!Array.isArray(pool)) continue;
    const items = pool.map((item) => cleanText(item)).filter((item): item is string => Boolean(item));
    if (items.length > 0) return items;
  }
  return [];
}

export function extractMaterialFromSession(
  payload: unknown,
  sessionId: string,
  hint?: MaterialSessionHint
): TrainingMaterial {
  const source = unwrapSession(payload) ?? {};
  const nested =
    asRecord(source.training_material) ||
    asRecord(source.material) ||
    asRecord(source.materi) ||
    asRecord(source.module) ||
    asRecord(source.syllabus) ||
    {};

  const title = pickTitle(source, hint);
  const rawDescription =
    pickLongText(nested, [
      "training_focus_description",
      "trainingFocusDescription",
      "description",
      "summary",
      "notes",
      "body",
    ]) ||
    pickLongText(source, [
      "training_focus_description",
      "trainingFocusDescription",
      "description",
      "deskripsi",
      "notes",
      "catatan",
      "summary",
      "materi_description",
      "training_description",
    ]);
  const rawObjective =
    pickLongText(nested, [
      "training_focus_description",
      "trainingFocusDescription",
      "objective",
      "objectives",
      "goal",
      "fokus",
    ]) ||
    pickLongText(source, [
      "training_focus_description",
      "trainingFocusDescription",
      "objective",
      "objectives",
      "training_objective",
      "sasaran",
      "fokus",
      "focus_description",
    ]);
  const description = isPlainDuplicate(rawDescription, title) ? null : rawDescription;
  const objective = isPlainDuplicate(rawObjective, title) ? null : rawObjective;
  const focus =
    pickLongText(nested, ["focus", "theme"]) ||
    pickLongText(source, ["training_focus", "focus", "theme"]);
  const notesRaw =
    pickLongText(nested, ["coach_notes", "notes"]) ||
    pickLongText(source, ["coach_notes"]);
  const notes = isPlainDuplicate(notesRaw, title) ? null : notesRaw;

  const durationRaw = nested.duration_minutes ?? source.duration_minutes ?? source.duration;
  const duration_minutes =
    typeof durationRaw === "number" && Number.isFinite(durationRaw) ? durationRaw : null;

  const id =
    cleanText(nested.id) ||
    cleanText(source.material_id) ||
    cleanText(source.materi_id) ||
    `materi-${sessionId}`;

  return {
    id,
    session_id: sessionId,
    title,
    description,
    objective,
    focus: focus && focus !== title ? focus : focus || title,
    duration_minutes,
    steps: pickSteps(source),
    equipment: pickEquipment(source),
    notes,
  };
}

export function isMaterialThin(material: TrainingMaterial) {
  const title = material.title || "";
  const hasRealBody =
    !isPlainDuplicate(material.description, title) ||
    !isPlainDuplicate(material.objective, title) ||
    !isPlainDuplicate(material.notes, title);
  return !hasRealBody && material.steps.length === 0;
}

export { looksLikeHtml, stripHtml };
