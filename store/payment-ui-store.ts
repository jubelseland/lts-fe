import { create } from "zustand";

export type PaymentView = "list" | "checkout" | "instruction" | "success";
export type PaymentTab = "tagihan" | "riwayat";

interface PaymentUiState {
  view: PaymentView;
  activeTab: PaymentTab;
  selectedBillId: string | null;
  selectedChannel: string;
  qrisCheckoutActive: boolean;
  receiptBillId: string | null;
  setTab: (tab: PaymentTab) => void;
  openCheckout: (billId: string) => void;
  /** Halaman status untuk pembayaran yang masih menunggu (bukti QRIS atau VA). */
  openInstruction: (billId: string) => void;
  openSuccess: () => void;
  openReceipt: (billId: string) => void;
  closeReceipt: () => void;
  setChannel: (channel: string) => void;
  showQrisCheckout: () => void;
  hideQrisCheckout: () => void;
  backFromFlow: () => void;
  resetFlow: () => void;
  showHistory: () => void;
}

const INITIAL_FLOW = {
  view: "list" as const,
  selectedBillId: null,
  selectedChannel: "qris",
  qrisCheckoutActive: false,
};

export const usePaymentUiStore = create<PaymentUiState>((set, get) => ({
  ...INITIAL_FLOW,
  activeTab: "tagihan",
  receiptBillId: null,
  setTab: (activeTab) => set({ activeTab, view: "list" }),
  openCheckout: (selectedBillId) =>
    set({ ...INITIAL_FLOW, selectedBillId, view: "checkout" }),
  openInstruction: (selectedBillId) =>
    set({ selectedBillId, view: "instruction", qrisCheckoutActive: false }),
  openSuccess: () => set({ view: "success", qrisCheckoutActive: false }),
  openReceipt: (receiptBillId) => set({ receiptBillId }),
  closeReceipt: () => set({ receiptBillId: null }),
  setChannel: (selectedChannel) => set({ selectedChannel, qrisCheckoutActive: false }),
  showQrisCheckout: () => set({ qrisCheckoutActive: true }),
  hideQrisCheckout: () => set({ qrisCheckoutActive: false }),
  backFromFlow: () => {
    if (get().view === "success") {
      set({ ...INITIAL_FLOW, activeTab: "riwayat" });
      return;
    }
    set(INITIAL_FLOW);
  },
  resetFlow: () => set(INITIAL_FLOW),
  showHistory: () => set({ ...INITIAL_FLOW, activeTab: "riwayat" }),
}));
