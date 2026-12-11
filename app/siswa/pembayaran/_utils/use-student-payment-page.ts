"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  getPaymentBillId,
  isBillCancelled,
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  isBillPaid,
  sumOutstandingAmount,
  toCheckoutPaymentMethods,
  type CheckoutPaymentMethod,
} from "@/lib/api/payments/payments.catalog";
import {
  getPaymentErrorCode,
  getPaymentErrorMessage,
  getPaymentErrorStatus,
} from "@/lib/api/payments/payments.errors";
import {
  hasPendingPayment,
  isVaAllowed,
  resolveBillFlow,
} from "@/lib/api/payments/payments.flow";
import type {
  StudentBill,
  StudentBillDetail,
  StudentPayment,
} from "@/lib/api/payments/payments.schemas";
import {
  paymentQueryKeys,
  studentBillDetailOptions,
  studentPaymentProofsOptions,
  useStartStudentBillPayment,
  useStudentBill,
  useStudentBills,
  useStudentBillsSummary,
  useStudentPaymentHistory,
  useStudentPaymentMethods,
  useStudentPaymentProofs,
} from "@/lib/api/payments/use-payments";
import { useQueryClient } from "@tanstack/react-query";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { useTranslation } from "@/store/i18n-store";

/** QRIS tidak bergantung pada daftar payment-methods; ketersediaannya ditentukan payment-quote. */
const QRIS_METHOD: CheckoutPaymentMethod = {
  id: "qris",
  kind: "qris",
  paymentMethodId: "qris",
  badge: "QRIS",
  nameId: "QRIS",
  nameEn: "QRIS",
  descriptionId: "Scan DANA, GoPay, OVO, atau m-banking",
  descriptionEn: "Scan with DANA, GoPay, OVO, or m-banking",
};

function createPaymentIdempotencyKey() {
  const uniquePart =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `student-pay:${uniquePart}`;
}

function requiresNewIdempotencyKey(error: unknown) {
  const data = (error as { data?: { errors?: { retry_requires_new_idempotency_key?: unknown } } })
    ?.data;
  return data?.errors?.retry_requires_new_idempotency_key === true;
}

export function useStudentPaymentPage() {
  const { t, lang } = useTranslation();
  const view = usePaymentUiStore((state) => state.view);
  const activeTab = usePaymentUiStore((state) => state.activeTab);
  const selectedBillId = usePaymentUiStore((state) => state.selectedBillId);
  const selectedChannel = usePaymentUiStore((state) => state.selectedChannel);
  const qrisCheckoutActive = usePaymentUiStore((state) => state.qrisCheckoutActive);
  const setTab = usePaymentUiStore((state) => state.setTab);
  const openCheckout = usePaymentUiStore((state) => state.openCheckout);
  const openInstruction = usePaymentUiStore((state) => state.openInstruction);
  const openSuccess = usePaymentUiStore((state) => state.openSuccess);
  const openReceipt = usePaymentUiStore((state) => state.openReceipt);
  const setChannel = usePaymentUiStore((state) => state.setChannel);
  const showQrisCheckout = usePaymentUiStore((state) => state.showQrisCheckout);
  const hideQrisCheckout = usePaymentUiStore((state) => state.hideQrisCheckout);
  const backFromFlow = usePaymentUiStore((state) => state.backFromFlow);
  const resetFlow = usePaymentUiStore((state) => state.resetFlow);
  const showHistory = usePaymentUiStore((state) => state.showHistory);
  const queryClient = useQueryClient();
  const [isManualChecking, setIsManualChecking] = useState(false);
  const paymentIdempotencyKeys = useRef<Record<string, string>>({});
  const openingBillId = useRef<string | null>(null);

  const billsQuery = useStudentBills();
  const summaryQuery = useStudentBillsSummary();
  const historyQuery = useStudentPaymentHistory();
  const methodsQuery = useStudentPaymentMethods();
  const startPayment = useStartStudentBillPayment();

  const bills = Array.isArray(billsQuery.data) ? billsQuery.data : [];
  const pendingBills = useMemo(() => bills.filter(isBillOutstanding), [bills]);
  const paidBills = useMemo(() => bills.filter(isBillPaid), [bills]);
  const cancelledBills = useMemo(() => bills.filter(isBillCancelled), [bills]);
  const resumeProbeId =
    selectedBillId ||
    (view === "list" && pendingBills.length === 1 ? pendingBills[0]?.id : null);
  const listedBill = pendingBills.find((bill) => bill.id === resumeProbeId);
  const selectedBillQuery = useStudentBill(resumeProbeId, {
    // Verifikasi bukti QRIS dilakukan manual; VA berubah jauh lebih cepat.
    refetchInterval:
      view === "instruction" ? (listedBill?.virtual_account ? 5_000 : 15_000) : false,
  });
  const proofsQuery = useStudentPaymentProofs(
    view === "list" ? null : selectedBillId,
    { refetchInterval: view === "instruction" ? 15_000 : false },
  );

  const historyFromApi = Array.isArray(historyQuery.data) ? historyQuery.data : [];
  const historyItems = useMemo<StudentPayment[]>(() => {
    const cancelledBillIds = new Set(cancelledBills.map((bill) => bill.id));
    const apiHistory = historyFromApi.filter(
      (payment) => !cancelledBillIds.has(getPaymentBillId(payment) || ""),
    );
    const existingBillIds = new Set(apiHistory.map((payment) => getPaymentBillId(payment)));
    const cancelledHistory = cancelledBills
      .filter((bill) => !existingBillIds.has(bill.id))
      .map((bill) => ({
        id: bill.id,
        finance_bill_id: bill.id,
        amount: bill.amount_due || bill.original_amount,
        paid_at: bill.issued_at,
        status: bill.status,
        status_code: "cancelled",
        channel: null,
        invoice_number: bill.invoice_number,
        bill,
      }));

    if (historyFromApi.length > 0) return [...apiHistory, ...cancelledHistory];
    const paidHistory = paidBills.map((bill) => ({
      id: bill.id,
      finance_bill_id: bill.id,
      amount_paid: bill.total_paid || bill.amount_due,
      paid_at: bill.issued_at,
      status: bill.status,
      status_code: bill.status_code,
      channel: "transfer",
      invoice_number: bill.invoice_number,
      bill,
    }));
    return [...paidHistory, ...cancelledHistory];
  }, [cancelledBills, historyFromApi, paidBills]);

  const selectedBill =
    selectedBillQuery.data ??
    pendingBills.find((bill) => bill.id === selectedBillId) ??
    paidBills.find((bill) => bill.id === selectedBillId) ??
    null;

  const proofs = proofsQuery.data ?? [];
  const latestProof = proofs[0] ?? null;
  const pendingProof = latestProof?.status === "pending" ? latestProof : null;
  const rejectedProof = latestProof?.status === "failed" ? latestProof : null;
  const settledProof = latestProof?.status === "paid" ? latestProof : null;

  const checkoutMethods = useMemo(() => {
    const virtualAccounts = toCheckoutPaymentMethods(
      Array.isArray(methodsQuery.data) ? methodsQuery.data : [],
    ).filter((method) => method.kind === "va");
    return [QRIS_METHOD, ...(selectedBill && isVaAllowed(selectedBill) ? virtualAccounts : [])];
  }, [methodsQuery.data, selectedBill]);

  const totalDue = hasSummaryAmount(summaryQuery.data)
    ? getSummaryOutstanding(summaryQuery.data)
    : sumOutstandingAmount(pendingBills);
  const activeCount = hasSummaryCount(summaryQuery.data)
    ? getSummaryActiveCount(summaryQuery.data)
    : pendingBills.length;

  const waitingResumeProbe =
    view === "list" &&
    pendingBills.length === 1 &&
    (selectedBillQuery.isPending ||
      selectedBillQuery.isPlaceholderData ||
      Boolean(selectedBillQuery.data && hasPendingPayment(selectedBillQuery.data)));
  const isListLoading = billsQuery.isPending || summaryQuery.isPending || waitingResumeProbe;
  const isListError = billsQuery.isError && !billsQuery.data;

  const refreshLists = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.list });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.summary });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.history });
  }, [queryClient]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  /**
   * Ambil detail + bukti terbaru lalu buka tampilan yang sesuai. Dipakai saat
   * tagihan dipilih, dari deep link notifikasi, dan setelah error 404/409/422.
   */
  const openBill = useCallback(
    async (billId: string) => {
      if (openingBillId.current === billId) return;
      openingBillId.current = billId;

      try {
        const [detail, billProofs] = await Promise.all([
          queryClient.fetchQuery({ ...studentBillDetailOptions(billId), staleTime: 0 }),
          queryClient.fetchQuery({ ...studentPaymentProofsOptions(billId), staleTime: 0 }),
        ]);
        if (!detail) throw new Error(t("student_spp_load_error"));

        const flow = resolveBillFlow(detail, billProofs);
        if (flow.kind === "paid") {
          showHistory();
          openReceipt(billId);
        } else if (flow.kind === "cancelled") {
          resetFlow();
          toast.error(t("student_spp_bill_cancelled"));
        } else if (flow.kind === "payable") {
          openCheckout(billId);
        } else {
          openInstruction(billId);
        }
        scrollToTop();
      } catch (error) {
        if (getPaymentErrorStatus(error) === 404) {
          resetFlow();
          refreshLists();
        }
        toast.error(getPaymentErrorMessage(error, t("student_spp_load_error")));
      } finally {
        openingBillId.current = null;
      }
    },
    [openCheckout, openInstruction, openReceipt, queryClient, refreshLists, resetFlow, showHistory, t],
  );

  // Langsung tampilkan status bila satu-satunya tagihan sedang menunggu pembayaran.
  useEffect(() => {
    if (view !== "list" || activeTab !== "tagihan") return;
    if (pendingBills.length !== 1) return;
    if (selectedBillQuery.isPlaceholderData || !selectedBillQuery.isSuccess) return;

    const bill = selectedBillQuery.data;
    if (!bill || bill.id !== pendingBills[0].id || !hasPendingPayment(bill)) return;
    openInstruction(bill.id);
  }, [
    activeTab,
    openInstruction,
    pendingBills,
    selectedBillQuery.data,
    selectedBillQuery.isPlaceholderData,
    selectedBillQuery.isSuccess,
    view,
  ]);

  // Halaman status berpindah sendiri begitu pembayaran disetujui atau ditolak.
  useEffect(() => {
    if (view !== "instruction" || !selectedBillId) return;
    const bill = selectedBillQuery.data;
    if (!bill || selectedBillQuery.isPlaceholderData || !proofsQuery.data) return;
    if (selectedBillQuery.isFetching || proofsQuery.isFetching) return;

    const flow = resolveBillFlow(bill, proofsQuery.data);
    if (flow.kind === "paid") {
      openSuccess();
      // Rincian biaya di halaman sukses dibaca dari bukti yang sudah disetujui.
      void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.proofs(selectedBillId) });
    } else if (flow.kind === "cancelled") {
      resetFlow();
      toast.error(t("student_spp_bill_cancelled"));
    } else if (flow.kind === "payable") {
      openCheckout(selectedBillId);
      if (flow.rejected) toast.error(t("student_spp_qris_rejected_title"));
    } else {
      return;
    }
    refreshLists();
    scrollToTop();
  }, [
    openCheckout,
    openSuccess,
    proofsQuery.data,
    proofsQuery.isFetching,
    queryClient,
    refreshLists,
    resetFlow,
    selectedBillId,
    selectedBillQuery.data,
    selectedBillQuery.isFetching,
    selectedBillQuery.isPlaceholderData,
    t,
    view,
  ]);

  const payWithVirtualAccount = async () => {
    if (!selectedBill) return;

    const idempotencyKey =
      paymentIdempotencyKeys.current[selectedBill.id] ?? createPaymentIdempotencyKey();
    paymentIdempotencyKeys.current[selectedBill.id] = idempotencyKey;

    try {
      const response = await startPayment.mutateAsync({
        billId: selectedBill.id,
        idempotencyKey,
      });
      const started = response.data ?? null;
      const refreshed = await selectedBillQuery.refetch();
      const latestBill = refreshed.data;

      if (started?.payment_status === "paid") {
        openSuccess();
        refreshLists();
        scrollToTop();
        return;
      }

      if (started?.payment_status === "rejected") {
        delete paymentIdempotencyKeys.current[selectedBill.id];
        toast.error(response.message || t("student_spp_toast_confirm_error"));
        return;
      }

      const paymentStatus = started?.payment_status ?? latestBill?.payment_status;
      if (
        !paymentStatus ||
        !["active", "processing", "unknown", "review_required"].includes(paymentStatus)
      ) {
        toast.error(response.message || t("student_spp_toast_confirm_error"));
        return;
      }

      queryClient.setQueryData<StudentBillDetail | null>(
        paymentQueryKeys.detail(selectedBill.id),
        (current) =>
          current
            ? {
                ...current,
                payment_status: paymentStatus,
                virtual_account: started?.virtual_account ?? current.virtual_account ?? null,
              }
            : current,
      );

      toast.success(t("student_spp_toast_btn_va_pending_title"), {
        description: t("student_spp_toast_btn_va_pending_desc"),
        duration: 2500,
      });
      openInstruction(selectedBill.id);
      scrollToTop();
    } catch (error) {
      if (requiresNewIdempotencyKey(error)) {
        delete paymentIdempotencyKeys.current[selectedBill.id];
      }
      toast.error(getPaymentErrorMessage(error, t("student_spp_toast_confirm_error")));
      // Bukti QRIS yang menunggu membuat VA ditolak; tampilkan keadaan terbaru.
      if (
        ["PAYMENT_NOT_AVAILABLE", "BILL_ALREADY_PAID"].includes(getPaymentErrorCode(error)) ||
        getPaymentErrorStatus(error) === 404
      ) {
        await openBill(selectedBill.id);
        return;
      }
      const refreshed = await selectedBillQuery.refetch();
      if (refreshed.data && hasPendingPayment(refreshed.data)) {
        openInstruction(selectedBill.id);
        return;
      }
      if (refreshed.data?.payment_status === "rejected") {
        delete paymentIdempotencyKeys.current[selectedBill.id];
      }
    }
  };

  const showSubmittedProof = (billId: string) => {
    openInstruction(billId);
    scrollToTop();
  };

  const refreshSelectedBill = async () => {
    setIsManualChecking(true);
    try {
      await Promise.all([selectedBillQuery.refetch(), proofsQuery.refetch()]);
    } finally {
      setIsManualChecking(false);
    }
  };

  const openHistoryReceipt = (payment: StudentPayment) => {
    const billId = getPaymentBillId(payment);
    if (!billId) {
      toast.error(t("student_spp_receipt_error"));
      return;
    }
    openReceipt(billId);
  };

  return {
    t,
    lang,
    view,
    activeTab,
    setTab,
    selectedBill,
    qrisCheckoutActive,
    hasSelectedBillId: Boolean(selectedBillId),
    isSelectedBillLoading: Boolean(selectedBillId) && selectedBillQuery.isPending,
    isSelectedBillError: Boolean(selectedBillId) && selectedBillQuery.isError,
    retrySelectedBill: () => {
      void selectedBillQuery.refetch();
      void proofsQuery.refetch();
    },
    // Tanpa daftar bukti, halaman status belum tahu apakah yang menunggu QRIS atau VA.
    isStatusReady: proofsQuery.data !== undefined,
    isStatusError: proofsQuery.isError,
    selectedChannel,
    checkoutMethods,
    pendingProof,
    rejectedProof,
    settledProof,
    setChannel,
    showQrisCheckout,
    hideQrisCheckout,
    pendingBills,
    historyItems,
    totalDue,
    activeCount,
    isListLoading,
    isListError,
    retryList: () => {
      void billsQuery.refetch();
      void summaryQuery.refetch();
      void historyQuery.refetch();
      void methodsQuery.refetch();
    },
    isHistoryLoading: historyQuery.isPending && historyFromApi.length === 0 && paidBills.length === 0,
    isSubmitting: startPayment.isPending,
    isCheckingStatus: isManualChecking,
    startPay: (bill: StudentBill) => void openBill(bill.id),
    openBill,
    payWithVirtualAccount,
    showSubmittedProof,
    refreshSelectedBill,
    openHistoryReceipt,
    backFromFlow,
    resetFlow,
  };
}
