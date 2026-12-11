import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  FileText,
  Megaphone,
  Presentation,
  ShoppingBag,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Announcement } from "@/lib/api/home/home.schemas";
import { getAnnouncementContent, getAnnouncementTitle } from "@/lib/api/home/home.catalog";
import type { RolePathPrefix } from "@/lib/nav/role-nav";
import type { PwaNotification } from "./notifications.schemas";

export type NotificationKind =
  | "tournament"
  | "payment"
  | "marketplace"
  | "schedule"
  | "report"
  | "announcement"
  | "injury"
  | "leave"
  | "attendance"
  | "class"
  | "team"
  | "general";

export type NotificationVisual = {
  kind: NotificationKind;
  labelKey:
    | "student_notif_cat_tournament"
    | "student_notif_cat_payment"
    | "student_notif_cat_marketplace"
    | "student_notif_cat_schedule"
    | "student_notif_cat_report"
    | "student_notif_cat_announcement"
    | "student_notif_cat_injury"
    | "student_notif_cat_leave"
    | "student_notif_cat_attendance"
    | "student_notif_cat_class"
    | "student_notif_cat_team"
    | "student_notif_cat_general";
  icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
  accentClass: string;
};

const VISUALS: Record<NotificationKind, NotificationVisual> = {
  tournament: {
    kind: "tournament",
    labelKey: "student_notif_cat_tournament",
    icon: Trophy,
    badgeClass: "border-amber-200/80 bg-amber-50 text-amber-800",
    iconClass: "border-amber-200/70 bg-amber-50 text-amber-600",
    accentClass: "bg-amber-400",
  },
  payment: {
    kind: "payment",
    labelKey: "student_notif_cat_payment",
    icon: CreditCard,
    badgeClass: "border-rose-100 bg-rose-50 text-rose-700",
    iconClass: "border-rose-100 bg-rose-50 text-rose-600",
    accentClass: "bg-rose-400",
  },
  marketplace: {
    kind: "marketplace",
    labelKey: "student_notif_cat_marketplace",
    icon: ShoppingBag,
    badgeClass: "border-fuchsia-100 bg-fuchsia-50 text-fuchsia-700",
    iconClass: "border-fuchsia-100 bg-fuchsia-50 text-fuchsia-600",
    accentClass: "bg-fuchsia-400",
  },
  schedule: {
    kind: "schedule",
    labelKey: "student_notif_cat_schedule",
    icon: CalendarDays,
    badgeClass: "border-sky-100 bg-sky-50 text-sky-700",
    iconClass: "border-sky-100 bg-sky-50 text-sky-600",
    accentClass: "bg-sky-400",
  },
  report: {
    kind: "report",
    labelKey: "student_notif_cat_report",
    icon: BarChart3,
    badgeClass: "border-emerald-100 bg-emerald-50 text-emerald-700",
    iconClass: "border-emerald-100 bg-emerald-50 text-emerald-600",
    accentClass: "bg-emerald-400",
  },
  announcement: {
    kind: "announcement",
    labelKey: "student_notif_cat_announcement",
    icon: Megaphone,
    badgeClass: "border-indigo-100 bg-indigo-50 text-indigo-700",
    iconClass: "border-indigo-100 bg-indigo-50 text-indigo-600",
    accentClass: "bg-indigo-400",
  },
  injury: {
    kind: "injury",
    labelKey: "student_notif_cat_injury",
    icon: AlertTriangle,
    badgeClass: "border-orange-100 bg-orange-50 text-orange-700",
    iconClass: "border-orange-100 bg-orange-50 text-orange-600",
    accentClass: "bg-orange-400",
  },
  leave: {
    kind: "leave",
    labelKey: "student_notif_cat_leave",
    icon: FileText,
    badgeClass: "border-blue-100 bg-blue-50 text-blue-700",
    iconClass: "border-blue-100 bg-blue-50 text-blue-600",
    accentClass: "bg-blue-400",
  },
  attendance: {
    kind: "attendance",
    labelKey: "student_notif_cat_attendance",
    icon: ClipboardCheck,
    badgeClass: "border-teal-100 bg-teal-50 text-teal-700",
    iconClass: "border-teal-100 bg-teal-50 text-teal-600",
    accentClass: "bg-teal-400",
  },
  class: {
    kind: "class",
    labelKey: "student_notif_cat_class",
    icon: Presentation,
    badgeClass: "border-cyan-100 bg-cyan-50 text-cyan-700",
    iconClass: "border-cyan-100 bg-cyan-50 text-cyan-600",
    accentClass: "bg-cyan-400",
  },
  team: {
    kind: "team",
    labelKey: "student_notif_cat_team",
    icon: Users,
    badgeClass: "border-violet-100 bg-violet-50 text-violet-700",
    iconClass: "border-violet-100 bg-violet-50 text-violet-600",
    accentClass: "bg-violet-400",
  },
  general: {
    kind: "general",
    labelKey: "student_notif_cat_general",
    icon: Bell,
    badgeClass: "border-slate-200 bg-slate-50 text-slate-600",
    iconClass: "border-slate-200 bg-slate-50 text-slate-500",
    accentClass: "bg-slate-400",
  },
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function localize(value: unknown, language: "id" | "en" = "id") {
  if (typeof value === "string" && value.trim()) return value.trim();
  const record = asRecord(value);
  if (!record) return null;
  return pickString(record[language], language === "id" ? record.en : record.id, record.id, record.en);
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (
    !(trimmed.startsWith("{") && trimmed.endsWith("}")) &&
    !(trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    return value;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function nestedData(notification: PwaNotification) {
  return asRecord(parseMaybeJson(notification.data));
}

function dataBags(notification: PwaNotification) {
  const data = nestedData(notification);
  const record = notification as Record<string, unknown>;
  return [
    data,
    asRecord(parseMaybeJson(data?.payload)),
    asRecord(parseMaybeJson(data?.data)),
    asRecord(parseMaybeJson(data?.attributes)),
    asRecord(parseMaybeJson(data?.resource)),
    asRecord(parseMaybeJson(data?.notifiable)),
    asRecord(parseMaybeJson(data?.announcement)),
    asRecord(parseMaybeJson(record.payload)),
    asRecord(parseMaybeJson(record.notifiable)),
    asRecord(parseMaybeJson(record.announcement)),
  ].filter((item): item is Record<string, unknown> => Boolean(item));
}

export function looksLikeNotificationHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

export function toNotificationPlainText(value: string) {
  let text = value.trim();
  if (!looksLikeNotificationHtml(text) && /&lt;[a-z]/i.test(text)) {
    text = decodeHtmlEntities(text);
  }
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeNotificationRichText(value: string) {
  const text = value.trim();
  if (looksLikeNotificationHtml(text)) return text;
  if (/&lt;[a-z]/i.test(text)) return decodeHtmlEntities(text);
  return text;
}

export function getNotificationTitle(
  notification: PwaNotification,
  fallback: string,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  const title =
    localize(notification.title, language) ||
    localize(data?.title, language) ||
    localize(data?.heading, language) ||
    localize(data?.subject, language) ||
    fallback;
  return toNotificationPlainText(title);
}

export function getNotificationBody(
  notification: PwaNotification,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  const body =
    localize(notification.body, language) ||
    localize(notification.message, language) ||
    localize(notification.content, language) ||
    localize(notification.description, language) ||
    localize(data?.body, language) ||
    localize(data?.message, language) ||
    localize(data?.content, language) ||
    localize(data?.description, language);
  return body ? normalizeNotificationRichText(body) : body;
}

export function isNotificationUnread(notification: PwaNotification) {
  if (notification.is_read === true) return false;
  if (notification.is_read === false) return true;

  const status = `${notification.status ?? ""}`.toLocaleLowerCase("id-ID");
  if (["read", "dibaca", "sudah_dibaca", "sudah dibaca"].includes(status)) return false;
  if (["unread", "belum_dibaca", "belum dibaca"].includes(status)) return true;
  return !notification.read_at;
}

function collectTypeHints(notification: PwaNotification) {
  const data = nestedData(notification);
  return [
    notification.type,
    notification.category,
    notification.notification_type,
    notification.kind,
    data?.type,
    data?.category,
    data?.notification_type,
    data?.kind,
    data?.event,
    data?.event_type,
    data?.code,
    notification.title,
    getNotificationBody(notification),
    getRawNotificationLink(notification),
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase("id-ID");
}

const TYPE_KIND_ALIASES: Record<string, NotificationKind> = {
  announcement: "announcement",
  pengumuman: "announcement",
  schedule: "schedule",
  jadwal: "schedule",
  training: "schedule",
  latihan: "schedule",
  attendance: "attendance",
  absensi: "attendance",
  checkin: "attendance",
  checkout: "attendance",
  leave: "leave",
  izin: "leave",
  payment: "payment",
  billing: "payment",
  invoice: "payment",
  spp: "payment",
  keuangan: "payment",
  tagihan: "payment",
  marketplace: "marketplace",
  order: "marketplace",
  pesanan: "marketplace",
  store: "marketplace",
  merch: "marketplace",
  merchandise: "marketplace",
  injury: "injury",
  cidera: "injury",
  cedera: "injury",
  tournament: "tournament",
  turnamen: "tournament",
  report: "report",
  raport: "report",
  class: "class",
  kelas: "class",
  team: "team",
  tim: "team",
};

function kindFromTypeCode(value: string): NotificationKind | null {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/_+/g, ".");
  if (TYPE_KIND_ALIASES[normalized]) return TYPE_KIND_ALIASES[normalized];
  const head = normalized.split(".")[0];
  return TYPE_KIND_ALIASES[head] ?? null;
}

function matchKind(haystack: string): NotificationKind | null {
  if (/(pesanan|marketplace|merchandise|\border\b)/.test(haystack)) return "marketplace";
  if (/(absensi|attendance|check[-_ ]?in|check[-_ ]?out|tercatat)/.test(haystack)) return "attendance";
  if (/(cidera|cedera|injury)/.test(haystack)) return "injury";
  if (/(izin|pengajuan izin|\bleave\b)/.test(haystack)) return "leave";
  if (/(pengumuman|announcement)/.test(haystack)) return "announcement";
  if (/(jadwal|sesi latihan|latihan tambahan|reschedule|\bschedule\b)/.test(haystack)) return "schedule";
  if (/(spp|tagihan|keuangan|\bbill\b|\binvoice\b)/.test(haystack)) return "payment";
  if (/(pembayaran|payment)/.test(haystack) && !/(pesanan|marketplace)/.test(haystack)) return "payment";
  if (/(turnamen|tournament|prestasi|roster)/.test(haystack)) return "tournament";
  if (/(raport|report|penilaian|evaluasi)/.test(haystack)) return "report";
  if (/(kelas|\bclass\b|batch)/.test(haystack)) return "class";
  if (/(tim|\bteam\b|squad)/.test(haystack)) return "team";
  return null;
}

/** Pengingat langganan (admin SSB): tidak ada halaman invoice di PWA, cukup tampilkan isinya. */
function isSubscriptionReminder(notification: PwaNotification) {
  return [notification.type, notification.notification_type, nestedData(notification)?.type].includes(
    "subscription_reminder",
  );
}

export function getNotificationKind(notification: PwaNotification): NotificationKind {
  if (isSubscriptionReminder(notification)) return "general";
  const data = nestedData(notification);
  const typed = [
    notification.type,
    notification.category,
    notification.notification_type,
    notification.kind,
    data?.type,
    data?.category,
    data?.notification_type,
    data?.kind,
    data?.event,
    data?.event_type,
    data?.code,
  ].filter((value): value is string => typeof value === "string");

  for (const value of typed) {
    const kind = kindFromTypeCode(value);
    if (kind) return kind;
  }

  return matchKind(typed.join(" ")) || matchKind(collectTypeHints(notification)) || "general";
}

export function getNotificationVisual(notification: PwaNotification) {
  return VISUALS[getNotificationKind(notification)];
}

function getRawNotificationLink(notification: PwaNotification) {
  const data = nestedData(notification);
  return pickString(
    notification.link,
    notification.url,
    notification.action_url,
    data?.link,
    data?.url,
    data?.action_url,
    data?.cta_url,
    data?.target_url,
  );
}

function extractAppPath(value: string) {
  try {
    const url = new URL(value);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}

export function normalizeNotificationHref(raw: string | null | undefined) {
  if (!raw?.trim()) return null;
  const value = raw.trim();
  if (value === "#" || value === "null" || value === "undefined") return null;

  if (/^(https?:|ssb:|app:)/i.test(value)) {
    const path = extractAppPath(value.replace(/^(ssb|app):\/\//i, "https://local/"));
    if (!path || path === "/") return null;
    return path;
  }

  if (value.startsWith("/")) return value;
  if (/^(siswa|pelatih|orang-tua)\//.test(value)) return `/${value}`;
  return null;
}

function pickId(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return encodeURIComponent(String(value));
    }
    if (typeof value === "string" && value.trim()) return encodeURIComponent(value.trim());
  }
  return null;
}

function relatedId(notification: PwaNotification, keys: string[]) {
  const data = nestedData(notification);
  const record = notification as Record<string, unknown>;
  const nestedOrder = asRecord(data?.order);
  const nestedResource = asRecord(data?.resource);
  for (const key of keys) {
    const value = pickId(record[key], data?.[key], nestedOrder?.[key], nestedResource?.[key], nestedOrder?.id);
    if (value) return value;
  }
  return null;
}

function comparableText(value: string) {
  return toNotificationPlainText(value)
    .toLocaleLowerCase("id-ID")
    .replace(/[“”"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function announcementIdFromLink(raw: string | null, selfId: string) {
  const path = normalizeNotificationHref(raw);
  if (!path) return null;
  const match = path.match(/\/pengumuman\/([^/?#]+)/i);
  if (!match?.[1]) return null;
  try {
    const id = decodeURIComponent(match[1]);
    if (!id || id === selfId) return null;
    return encodeURIComponent(id);
  } catch {
    return null;
  }
}

function announcementSubjectId(notification: PwaNotification) {
  const selfId = String(notification.id);
  const accept = (value: string | null) => {
    if (!value) return null;
    return decodeURIComponent(value) === selfId ? null : value;
  };

  const keys = [
    "announcement_id",
    "related_id",
    "resource_id",
    "subject_id",
    "model_id",
    "entity_id",
  ];
  const record = notification as Record<string, unknown>;
  const bags = [record, ...dataBags(notification)];

  for (const bag of bags) {
    for (const key of keys) {
      const value = accept(pickId(bag[key]));
      if (value) return value;
    }
  }

  for (const bag of bags) {
    const nested = asRecord(bag.announcement) ?? asRecord(bag.resource);
    const value = accept(pickId(nested?.id, nested?.announcement_id));
    if (value) return value;
  }

  const notifiableType = (
    pickString(record.notifiable_type, nestedData(notification)?.notifiable_type) ?? ""
  ).toLowerCase();
  if (notifiableType.includes("announcement") || notifiableType.includes("pengumuman")) {
    const value = accept(pickId(record.notifiable_id, nestedData(notification)?.notifiable_id));
    if (value) return value;
  }

  for (const bag of dataBags(notification)) {
    const value = accept(pickId(bag.id));
    if (value) return value;
  }

  return announcementIdFromLink(getRawNotificationLink(notification), selfId);
}

export function matchAnnouncementId(
  notification: PwaNotification,
  announcements: Announcement[] = [],
  language: "id" | "en" = "id",
) {
  if (!announcements.length) return null;

  const title = comparableText(getNotificationTitle(notification, "", language));
  if (!title) return null;

  const scored = announcements.flatMap((item) => {
    const itemTitle = comparableText(getAnnouncementTitle(item, language));
    if (!itemTitle) return [];
    if (itemTitle === title) return [{ item, score: 3 }];
    if (itemTitle.includes(title) || title.includes(itemTitle)) return [{ item, score: 2 }];
    return [];
  });

  if (!scored.length) return null;

  const best = Math.max(...scored.map((row) => row.score));
  let matches = scored.filter((row) => row.score === best).map((row) => row.item);

  const body = comparableText(getNotificationBody(notification, language) ?? "");
  if (body && matches.length > 1) {
    const withBody = matches.filter((item) => {
      const content = comparableText(getAnnouncementContent(item, language));
      return Boolean(content) && (content.includes(body) || body.includes(content.slice(0, 48)));
    });
    if (withBody.length) matches = withBody;
  }

  if (matches.length > 1) {
    const created = Date.parse(notification.created_at ?? "");
    if (Number.isFinite(created)) {
      matches = [...matches].sort((left, right) => {
        const leftDelta = Math.abs(Date.parse(left.published_at ?? "") - created);
        const rightDelta = Math.abs(Date.parse(right.published_at ?? "") - created);
        return leftDelta - rightDelta;
      });
    }
  }

  return matches[0]?.id ?? null;
}

function coerceRoleHref(path: string, prefix: RolePathPrefix) {
  if (prefix !== "/pelatih") return path;
  if (path.startsWith("/pelatih/cidera/")) return "/pelatih/cidera";
  if (path === "/pelatih/turnamen" || path.startsWith("/pelatih/turnamen/")) return "/pelatih/dashboard";
  if (path === "/pelatih/pembayaran" || path.startsWith("/pelatih/pembayaran/")) return "/pelatih/dashboard";
  if (path === "/pelatih/merchandise" || path.startsWith("/pelatih/merchandise/")) return "/pelatih/dashboard";
  if (path === "/pelatih/raport" || path.startsWith("/pelatih/raport/")) return "/pelatih/kelas";
  if (path === "/pelatih/tim" || path.startsWith("/pelatih/tim/")) return "/pelatih/kelas";
  return path;
}

function remapRoleHref(path: string, prefix: RolePathPrefix) {
  if (!/^\/(siswa|pelatih|orang-tua)(\/|$)/.test(path)) return path;
  return coerceRoleHref(path.replace(/^\/(siswa|pelatih|orang-tua)/, prefix), prefix);
}

function hrefFromKind(notification: PwaNotification, prefix: RolePathPrefix) {
  const kind = getNotificationKind(notification);
  const hints = collectTypeHints(notification);
  const slug = relatedId(notification, ["slug", "tournament_slug", "achievement_slug"]);
  const id = relatedId(notification, [
    "related_id",
    "resource_id",
    "tournament_id",
    "achievement_id",
    "bill_id",
    "invoice_id",
    "payment_id",
    "order_id",
    "marketplace_order_id",
    "report_id",
    "announcement_id",
    "injury_id",
    "leave_id",
    "session_id",
    "schedule_id",
    "attendance_id",
    "class_id",
    "team_id",
  ]);

  switch (kind) {
    case "tournament":
      if (prefix === "/pelatih") return `${prefix}/dashboard`;
      return slug ? `${prefix}/turnamen/${slug}` : id ? `${prefix}/turnamen/${id}` : `${prefix}/turnamen`;
    case "payment":
      return prefix === "/pelatih" ? `${prefix}/dashboard` : `${prefix}/pembayaran`;
    case "marketplace": {
      if (prefix === "/pelatih") return `${prefix}/dashboard`;
      const orderId = relatedId(notification, ["order_id", "marketplace_order_id", "related_id", "resource_id"]);
      return orderId
        ? `${prefix}/merchandise/pembayaran/${orderId}`
        : `${prefix}/merchandise/pesanan`;
    }
    case "schedule":
      return `${prefix}/jadwal`;
    case "report":
      return prefix === "/pelatih" ? `${prefix}/kelas` : `${prefix}/raport`;
    case "announcement": {
      const announcementId = announcementSubjectId(notification);
      return announcementId ? `${prefix}/pengumuman/${announcementId}` : `${prefix}/dashboard`;
    }
    case "injury":
      if (prefix === "/pelatih") return id ? `${prefix}/cidera/${id}` : `${prefix}/cidera`;
      return id ? `${prefix}/cidera/${id}` : `${prefix}/cidera`;
    case "leave":
      return `${prefix}/izin`;
    case "attendance":
      if (prefix === "/pelatih" && /(check[-_ ]?in|check[-_ ]?out|absen masuk|absen keluar|official)/.test(hints)) {
        return `${prefix}/absen-masuk`;
      }
      return `${prefix}/absensi`;
    case "class":
      return `${prefix}/kelas`;
    case "team":
      return prefix === "/pelatih" ? `${prefix}/kelas` : `${prefix}/tim`;
    default:
      return null;
  }
}

export type NotificationHrefOptions = {
  announcements?: Announcement[];
  language?: "id" | "en";
};

function announcementHref(
  notification: PwaNotification,
  prefix: RolePathPrefix,
  options?: NotificationHrefOptions,
) {
  const announcementId =
    announcementSubjectId(notification) ||
    matchAnnouncementId(notification, options?.announcements ?? [], options?.language ?? "id");
  return announcementId ? `${prefix}/pengumuman/${announcementId}` : `${prefix}/dashboard`;
}

const BILL_PAYMENT_TYPES = ["finance_payment_settled", "finance_payment_rejected"];

/** Notifikasi pembayaran tagihan membuka tagihan yang bersangkutan. */
function billPaymentHref(notification: PwaNotification, prefix: RolePathPrefix) {
  if (prefix === "/pelatih") return null;
  const data = nestedData(notification);
  const record = notification as Record<string, unknown>;
  const isBillPayment = [notification.type, notification.notification_type, data?.type].some(
    (type) => typeof type === "string" && BILL_PAYMENT_TYPES.includes(type),
  );
  if (!isBillPayment) return null;

  const billId = pickId(data?.finance_bill_id, record.finance_bill_id);
  return billId ? `${prefix}/pembayaran?bill=${billId}` : null;
}

export function getNotificationHref(
  notification: PwaNotification,
  prefix: RolePathPrefix = "/siswa",
  options?: NotificationHrefOptions,
) {
  if (isSubscriptionReminder(notification)) return null;
  if (getNotificationKind(notification) === "announcement") {
    return announcementHref(notification, prefix, options);
  }

  const billHref = billPaymentHref(notification, prefix);
  if (billHref) return billHref;

  const raw = normalizeNotificationHref(getRawNotificationLink(notification));
  if (raw) return remapRoleHref(raw, prefix);
  return hrefFromKind(notification, prefix);
}

export function getNotificationActionLabel(
  notification: PwaNotification,
  fallback: string,
  language: "id" | "en" = "id",
) {
  const data = nestedData(notification);
  return (
    localize(notification.action_label, language) ||
    localize(notification.cta_label, language) ||
    localize(data?.action_label, language) ||
    localize(data?.cta_label, language) ||
    localize(data?.button_label, language) ||
    fallback
  );
}

export function formatNotificationTime(
  value: string | null | undefined,
  language: "id" | "en",
) {
  if (!value) return language === "id" ? "Baru saja" : "Just now";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return language === "id" ? "Baru saja" : "Just now";

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60_000));
  if (minutes < 1) return language === "id" ? "Baru saja" : "Just now";
  if (minutes < 60) {
    return language === "id" ? `${minutes} menit lalu` : `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return language === "id" ? `${hours} jam lalu` : `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) {
    const time = new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
    return language === "id" ? `Kemarin, ${time}` : `Yesterday, ${time}`;
  }

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function markNotificationRead(notification: PwaNotification): PwaNotification {
  return {
    ...notification,
    status: "read",
    is_read: true,
    read_at: notification.read_at || new Date().toISOString(),
  };
}
