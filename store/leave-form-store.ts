import { create } from "zustand";
import { todayIsoDate } from "@/lib/api/leaves/leaves.catalog";
import type { LeaveKind } from "@/lib/api/leaves/leaves.schemas";

export type LeaveFormField = "start_date" | "end_date" | "reason" | "attachment";
export type LeaveFormErrors = Partial<Record<LeaveFormField, string>>;

interface LeaveFormStore {
  view: "list" | "form";
  kind: LeaveKind;
  startDate: string;
  endDate: string;
  reason: string;
  attachment: File | null;
  errors: LeaveFormErrors;
  previewLeaveId: string | null;
  openForm: () => void;
  closeForm: () => void;
  setKind: (kind: LeaveKind) => void;
  setStartDate: (startDate: string) => void;
  setEndDate: (endDate: string) => void;
  setReason: (reason: string) => void;
  setAttachment: (attachment: File | null) => void;
  setErrors: (errors: LeaveFormErrors) => void;
  openPreview: (leaveId: string) => void;
  closePreview: () => void;
}

function initialForm() {
  const today = todayIsoDate();
  return {
    kind: "SAKIT" as LeaveKind,
    startDate: today,
    endDate: today,
    reason: "",
    attachment: null,
    errors: {},
  };
}

export const useLeaveFormStore = create<LeaveFormStore>((set) => ({
  view: "list",
  ...initialForm(),
  previewLeaveId: null,
  openForm: () => set({ view: "form", ...initialForm() }),
  closeForm: () => set({ view: "list", ...initialForm() }),
  setKind: (kind) => set({ kind }),
  setStartDate: (startDate) =>
    set((state) => ({
      startDate,
      endDate: state.endDate < startDate ? startDate : state.endDate,
      errors: { ...state.errors, start_date: undefined, end_date: undefined },
    })),
  setEndDate: (endDate) =>
    set((state) => ({ endDate, errors: { ...state.errors, end_date: undefined } })),
  setReason: (reason) =>
    set((state) => ({ reason, errors: { ...state.errors, reason: undefined } })),
  setAttachment: (attachment) =>
    set((state) => ({ attachment, errors: { ...state.errors, attachment: undefined } })),
  setErrors: (errors) => set({ errors }),
  openPreview: (previewLeaveId) => set({ previewLeaveId }),
  closePreview: () => set({ previewLeaveId: null }),
}));
