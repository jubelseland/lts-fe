"use client";

import { useState, useEffect } from "react";

const STORAGE_KEYS = {
  STUDENT_LEAVES: "coach_seen_student_leaves_v3",
  EMPLOYEE_LEAVES: "coach_seen_employee_leaves_v3",
  INJURIES: "coach_seen_injuries_v3",
};

type SeenState = Record<string, string>; // { [itemId]: status }

function getStorageSeen(key: string): SeenState {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function setStorageSeen(key: string, data: SeenState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}

export function normalizeStatus(statusRaw?: any): string {
  const s = String(statusRaw || "").toLowerCase().trim();
  if (
    s.includes("approv") ||
    s.includes("setuju") ||
    s.includes("accept") ||
    s.includes("terima")
  ) {
    return "disetujui";
  }
  if (
    s.includes("reject") ||
    s.includes("tolak") ||
    s.includes("declin") ||
    s.includes("batal") ||
    s.includes("cancel")
  ) {
    return "ditolak";
  }
  if (s.includes("review")) {
    return "review";
  }
  return "pending";
}

function getItemId(item: any): string | null {
  if (!item) return null;
  return String(item.id || item.leave_id || item.report_id || item._id || "").trim() || null;
}

/**
 * Helper untuk mendeteksi apakah suatu permohonan/laporan masih berstatus pending
 */
export function isPendingStatus(statusRaw?: any): boolean {
  return normalizeStatus(statusRaw) === "pending";
}

/**
 * Memeriksa apakah item ini belum pernah dilihat (data baru) ATAU statusnya telah berubah
 */
export function isItemUnseen(item: any, seenMap: SeenState): boolean {
  const id = getItemId(item);
  if (!id) return false;

  const currentStatus = normalizeStatus(item.status);

  // Jika item belum pernah tercatat sama sekali di storage
  if (!(id in seenMap)) {
    return true;
  }

  // Jika item sudah pernah dicatat, periksa apakah statusnya berubah
  const lastSeenStatus = seenMap[id];
  return lastSeenStatus !== currentStatus;
}

/**
 * Menghitung total data yang belum dilihat atau baru mengalami perubahan status
 */
export function countUnseenItems(items: any[], storageKey: string): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  const seenMap = getStorageSeen(storageKey);

  return items.filter((item) => isItemUnseen(item, seenMap)).length;
}

/**
 * Hook reaktif untuk menghitung data cidera yang belum dilihat / berubah status
 */
export function useUnreadInjuriesCount(reports: any[]): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const calculate = () => {
      setCount(countUnseenItems(reports, STORAGE_KEYS.INJURIES));
    };
    calculate();

    const handleUpdate = () => calculate();
    window.addEventListener("coach-notification-update", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("coach-notification-update", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [reports]);

  return count;
}

/**
 * Hook reaktif untuk menghitung data izin siswa yang belum dilihat / berubah status
 */
export function useUnreadStudentLeavesCount(leaves: any[]): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const calculate = () => {
      setCount(countUnseenItems(leaves, STORAGE_KEYS.STUDENT_LEAVES));
    };
    calculate();

    const handleUpdate = () => calculate();
    window.addEventListener("coach-notification-update", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("coach-notification-update", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [leaves]);

  return count;
}

/**
 * Hook reaktif untuk menghitung data cuti pegawai yang belum dilihat / berubah status
 */
export function useUnreadEmployeeLeavesCount(leaves: any[]): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const calculate = () => {
      setCount(countUnseenItems(leaves, STORAGE_KEYS.EMPLOYEE_LEAVES));
    };
    calculate();

    const handleUpdate = () => calculate();
    window.addEventListener("coach-notification-update", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("coach-notification-update", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [leaves]);

  return count;
}

/**
 * Tandai semua item dalam daftar sebagai sudah dilihat (menyimpan status saat ini)
 */
export function markItemsAsSeen(items: any[], storageKey: string) {
  if (typeof window === "undefined" || !Array.isArray(items) || items.length === 0) return;
  const currentSeen = getStorageSeen(storageKey);
  const updatedSeen: SeenState = { ...currentSeen };

  items.forEach((item) => {
    const id = getItemId(item);
    if (id) {
      updatedSeen[id] = normalizeStatus(item.status);
    }
  });

  setStorageSeen(storageKey, updatedSeen);
  window.dispatchEvent(new Event("coach-notification-update"));
}

export function markInjuriesAsSeen(reports: any[]) {
  markItemsAsSeen(reports, STORAGE_KEYS.INJURIES);
}

export function markSingleInjuryAsSeen(report: any) {
  if (!report) return;
  markItemsAsSeen([report], STORAGE_KEYS.INJURIES);
}

export function markStudentLeavesAsSeen(leaves: any[]) {
  markItemsAsSeen(leaves, STORAGE_KEYS.STUDENT_LEAVES);
}

export function markEmployeeLeavesAsSeen(leaves: any[]) {
  markItemsAsSeen(leaves, STORAGE_KEYS.EMPLOYEE_LEAVES);
}

export function isInjuryUnseen(report: any): boolean {
  return isItemUnseen(report, getStorageSeen(STORAGE_KEYS.INJURIES));
}

export function isStudentLeaveUnseen(leave: any): boolean {
  return isItemUnseen(leave, getStorageSeen(STORAGE_KEYS.STUDENT_LEAVES));
}

export function isEmployeeLeaveUnseen(leave: any): boolean {
  return isItemUnseen(leave, getStorageSeen(STORAGE_KEYS.EMPLOYEE_LEAVES));
}

export function countPendingItems(items: any[]): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  return items.filter((item) => item && isPendingStatus(item.status)).length;
}
