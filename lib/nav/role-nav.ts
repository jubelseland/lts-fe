import {
  ClipboardCheck,
  CreditCard,
  Trophy,
  BarChart3,
  AlertTriangle,
  Info,
  Presentation,
  FileText,
  CalendarDays,
  Home,
  Calendar,
  Bell,
  User,
  type LucideIcon,
} from "lucide-react";
import type { AuthUser, UserRole } from "@/lib/api/auth/auth.schemas";

export type RolePathPrefix = "/siswa" | "/pelatih" | "/orang-tua";

export function rolePathPrefix(role?: UserRole | null): RolePathPrefix {
  if (role === "parent") return "/orang-tua";
  if (role === "teacher" || role === "pelatih" || role === "admin" || role === "employee") {
    return "/pelatih";
  }
  return "/siswa";
}

export function homePathForUser(user: Pick<AuthUser, "role">) {
  return `${rolePathPrefix(user.role)}/dashboard`;
}

export function isRoleHomePath(pathname: string) {
  return /\/(siswa|orang-tua|pelatih)\/dashboard\/?$/.test(pathname);
}

export interface DockTab {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
  hasBadge?: boolean;
}

export function getDockTabs(role: UserRole): DockTab[] {
  const home = homePathForUser({ role });
  const roleBase = rolePathPrefix(role).slice(1);

  if (role === "parent") {
    return [
      { id: "beranda", label: "Beranda", icon: Home, path: home },
      { id: "spp", label: "SPP", icon: CreditCard, path: `/${roleBase}/pembayaran` },
      { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${roleBase}/jadwal` },
      { id: "akun", label: "Akun", icon: User, path: `/${roleBase}/dashboard/akun` },
    ];
  }

  if (role === "teacher" || role === "pelatih" || role === "admin" || role === "employee") {
    return [
      { id: "beranda", label: "Beranda", icon: Home, path: home },
      { id: "kelas", label: "Kelas", icon: Presentation, path: `/${roleBase}/kelas` },
      { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${roleBase}/jadwal` },
      { id: "akun", label: "Akun", icon: User, path: `/${roleBase}/dashboard/akun` },
    ];
  }

  return [
    { id: "beranda", label: "Beranda", icon: Home, path: home },
    { id: "jadwal", label: "Jadwal", icon: Calendar, path: `/${roleBase}/jadwal` },
    { id: "notif", label: "Notif", icon: Bell, path: `/${roleBase}/notifikasi`, hasBadge: true },
    { id: "akun", label: "Akun", icon: User, path: `/${roleBase}/dashboard/akun` },
  ];
}

const STUDENT_DOCK_ROUTES = new Set(["/siswa/dashboard", "/siswa/lainnya"]);

export function shouldShowMobileDock(pathname: string, role: UserRole) {
  if (role !== "student") return true;
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return STUDENT_DOCK_ROUTES.has(normalized);
}

export function isDockTabActive(tab: DockTab, pathname: string) {
  if (tab.id === "akun") return pathname.includes("/akun");
  if (tab.id === "jadwal") return pathname.includes("/jadwal");
  if (tab.id === "notif") return pathname.includes("/notifikasi");
  if (tab.id === "spp") return pathname.includes("/pembayaran");
  if (tab.id === "kelas") return pathname.includes("/kelas");
  if (tab.id === "beranda") {
    return (
      pathname.includes("/dashboard")
    ) && !pathname.includes("/akun");
  }
  return false;
}

export interface RoleMenuItem {
  label: string;
  icon: LucideIcon;
  color: string;
}

export function getHomeMenu(role: UserRole): RoleMenuItem[] {
  if (role === "parent") {
    return [
      { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
      { label: "SPP", icon: CreditCard, color: "text-sky-500" },
      { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
      { label: "Jadwal", icon: CalendarDays, color: "text-blue-600" },
      { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
      { label: "Cidera", icon: AlertTriangle, color: "text-red-500" },
      { label: "Kelas", icon: Presentation, color: "text-orange-500" },
      { label: "Profil SSB", icon: Info, color: "text-sky-600" },
    ];
  }

  if (role === "teacher" || role === "pelatih" || role === "admin" || role === "employee") {
    return [
      { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
      { label: "Jadwal", icon: CalendarDays, color: "text-blue-600" },
      { label: "Kelas", icon: Presentation, color: "text-orange-500" },
      { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
      { label: "Cidera", icon: AlertTriangle, color: "text-red-500" },
      { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
      { label: "Izin", icon: FileText, color: "text-blue-600" },
      { label: "Profil SSB", icon: Info, color: "text-sky-600" },
    ];
  }

  return [
    { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
    { label: "Izin", icon: FileText, color: "text-blue-600" },
    { label: "SPP", icon: CreditCard, color: "text-sky-500" },
    { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
    { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
    { label: "Kelas", icon: Presentation, color: "text-orange-500" },
    { label: "Profil Akademi", icon: Info, color: "text-sky-600" },
    { label: "Cidera", icon: AlertTriangle, color: "text-red-500" },
  ];
}

export function pathForMenuLabel(role: UserRole, label: string) {
  const roleBase = rolePathPrefix(role).slice(1);
  if (label.includes("Raport") || label.includes("Evaluasi") || label.includes("Nilai")) {
    return `/${roleBase}/raport`;
  }
  if (label === "Absensi" || label.includes("Kehadiran")) {
    return `/${roleBase}/absensi`;
  }
  if (label.includes("Izin") || label.includes("Sakit") || label.includes("Ketidakhadiran")) {
    return `/${roleBase}/izin`;
  }
  if (label.includes("SPP") || label.includes("Transaksi") || label.includes("Pembayaran")) {
    return `/${roleBase}/pembayaran`;
  }
  if (label.includes("Turnamen") || label.includes("Tournament") || label.includes("Prestasi")) {
    return `/${roleBase}/turnamen`;
  }
  if (label.includes("Jadwal") || label.includes("Latihan") || label.includes("Materi")) {
    return `/${roleBase}/jadwal`;
  }
  if (label.includes("Kelas") || label.includes("Kelompok")) {
    return `/${roleBase}/kelas`;
  }
  if (label.includes("Profil") || label.includes("SSB") || label.includes("Akademi")) {
    return `/${roleBase}/profil-akademi`;
  }
  if (label.includes("Lainnya") || label.includes("Sanksi")) {
    return `/${roleBase}/lainnya`;
  }
  if (label.includes("Merchandise")) {
    return `/${roleBase}/merchandise`;
  }
  return null;
}
