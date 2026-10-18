export const PAYMENT_TAB_VALUES = ["tagihan", "riwayat"] as const;

export type PaymentTab = (typeof PAYMENT_TAB_VALUES)[number];

export const PAYMENT_TAB_COUNT = PAYMENT_TAB_VALUES.length;
export const PAYMENT_PANEL_WIDTH = 100 / PAYMENT_TAB_COUNT;

export * from "./use-student-payment-page";
export * from "./use-count-up";
export * from "./filter-payments";
