import { create } from "zustand";

export type PaymentView = "list" | "checkout" | "instruction" | "success";
export type PaymentTab = "tagihan" | "riwayat";

interface PaymentUiState {
  view: PaymentView;
  activeTab: PaymentTab;
  selectedBillId: string | null;
  selectedChannel: string;
  receiptBillId: string | null;
  lastAttemptId: string | null;
  skipCheckout: boolean;
  setTab: (tab: PaymentTab) => void;
  openCheckout: (billId: string) => void;
  openInstruction: (attemptId?: string | null) => void;
  openSuccess: () => void;
  resumePendingAttempt: (payload: {
    billId: string;
    attemptId?: string | null;
    channel?: string | null;
  }) => void;
  openReceipt: (billId: string) => void;
  closeReceipt: () => void;
  setChannel: (channel: string) => void;
  backFromFlow: () => PaymentView;
  resetFlow: () => void;
  showHistory: () => void;
}

const INITIAL_FLOW = {
  view: "list" as const,
  selectedBillId: null,
  selectedChannel: "qris",
  lastAttemptId: null,
  skipCheckout: false,
};

export const usePaymentUiStore = create<PaymentUiState>((set, get) => ({
  ...INITIAL_FLOW,
  activeTab: "tagihan",
  receiptBillId: null,
  setTab: (activeTab) => set({ activeTab, view: "list" }),
  openCheckout: (selectedBillId) =>
    set({
      selectedBillId,
      view: "checkout",
      selectedChannel: "qris",
      lastAttemptId: null,
      skipCheckout: false,
    }),
  openInstruction: (attemptId) =>
    set({
      view: "instruction",
      lastAttemptId: attemptId ?? get().lastAttemptId,
      skipCheckout: false,
    }),
  openSuccess: () =>
    set({
      view: "success",
      skipCheckout: false,
    }),
  resumePendingAttempt: ({ billId, attemptId, channel }) =>
    set({
      selectedBillId: billId,
      view: "instruction",
      lastAttemptId: attemptId ?? null,
      selectedChannel: channel?.trim() || get().selectedChannel || "qris",
      skipCheckout: true,
    }),
  openReceipt: (receiptBillId) => set({ receiptBillId }),
  closeReceipt: () => set({ receiptBillId: null }),
  setChannel: (selectedChannel) => set({ selectedChannel }),
  backFromFlow: () => {
    const { view, skipCheckout } = get();
    if (view === "success") {
      set({ ...INITIAL_FLOW, activeTab: "riwayat" });
      return "list";
    }
    if (view === "instruction") {
      if (skipCheckout) {
        set(INITIAL_FLOW);
        return "list";
      }
      set({ view: "checkout" });
      return "checkout";
    }
    if (view === "checkout") {
      set(INITIAL_FLOW);
      return "list";
    }
    return "list";
  },
  resetFlow: () => set(INITIAL_FLOW),
  showHistory: () => set({ ...INITIAL_FLOW, activeTab: "riwayat" }),
}));
