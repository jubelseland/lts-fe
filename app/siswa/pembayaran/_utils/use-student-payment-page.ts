"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  findCheckoutPaymentMethod,
  getAttemptMethodCode,
  getBillPayAmount,
  getLatestPendingAttempt,
  getPaymentBillId,
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  isBillPaid,
  isFlowPaid,
  sumOutstandingAmount,
  toCheckoutPaymentMethods,
} from "@/lib/api/payments/payments.catalog";
import { paymentsService } from "@/lib/api/payments/payments.service";
import type {
  StudentBill,
  StudentBillDetail,
  StudentPayment,
  StudentPaymentAttempt,
} from "@/lib/api/payments/payments.schemas";
import {
  paymentQueryKeys,
  useCreateBillPaymentAttempt,
  useStudentBill,
  useStudentBills,
  useStudentBillsSummary,
  useStudentPaymentHistory,
  useStudentPaymentMethods,
} from "@/lib/api/payments/use-payments";
import { useQueryClient } from "@tanstack/react-query";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { useTranslation } from "@/store/i18n-store";

export function useStudentPaymentPage() {
  const { t, lang } = useTranslation();
  const view = usePaymentUiStore((state) => state.view);
  const activeTab = usePaymentUiStore((state) => state.activeTab);
  const selectedBillId = usePaymentUiStore((state) => state.selectedBillId);
  const selectedChannel = usePaymentUiStore((state) => state.selectedChannel);
  const lastAttemptId = usePaymentUiStore((state) => state.lastAttemptId);
  const setTab = usePaymentUiStore((state) => state.setTab);
  const openCheckout = usePaymentUiStore((state) => state.openCheckout);
  const openInstruction = usePaymentUiStore((state) => state.openInstruction);
  const openSuccess = usePaymentUiStore((state) => state.openSuccess);
  const resumePendingAttempt = usePaymentUiStore((state) => state.resumePendingAttempt);
  const openReceipt = usePaymentUiStore((state) => state.openReceipt);
  const setChannel = usePaymentUiStore((state) => state.setChannel);
  const backFromFlow = usePaymentUiStore((state) => state.backFromFlow);
  const resetFlow = usePaymentUiStore((state) => state.resetFlow);
  const skipCheckout = usePaymentUiStore((state) => state.skipCheckout);
  const queryClient = useQueryClient();
  const [isManualChecking, setIsManualChecking] = useState(false);

  const billsQuery = useStudentBills();
  const summaryQuery = useStudentBillsSummary();
  const historyQuery = useStudentPaymentHistory();
  const methodsQuery = useStudentPaymentMethods();
  const createAttempt = useCreateBillPaymentAttempt();

  const bills = Array.isArray(billsQuery.data) ? billsQuery.data : [];
  const pendingBills = useMemo(() => bills.filter(isBillOutstanding), [bills]);
  const paidBills = useMemo(() => bills.filter(isBillPaid), [bills]);
  const resumeProbeId =
    selectedBillId ||
    (view === "list" && pendingBills.length === 1 ? pendingBills[0]?.id : null);
  const selectedBillQuery = useStudentBill(resumeProbeId, {
    refetchInterval: view === "instruction" ? 5_000 : false,
  });

  const historyFromApi = Array.isArray(historyQuery.data) ? historyQuery.data : [];
  const historyItems = useMemo<StudentPayment[]>(() => {
    if (historyFromApi.length > 0) return historyFromApi;
    return paidBills.map((bill) => ({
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
  }, [historyFromApi, paidBills]);

  const paymentMethods = useMemo(
    () => toCheckoutPaymentMethods(Array.isArray(methodsQuery.data) ? methodsQuery.data : []),
    [methodsQuery.data],
  );
  const selectedMethod = findCheckoutPaymentMethod(paymentMethods, selectedChannel);

  useEffect(() => {
    if (skipCheckout) return;
    if (!selectedMethod || selectedMethod.id === selectedChannel) return;
    setChannel(selectedMethod.id);
  }, [selectedChannel, selectedMethod, setChannel, skipCheckout]);

  const selectedBill =
    selectedBillQuery.data ??
    pendingBills.find((bill) => bill.id === selectedBillId) ??
    paidBills.find((bill) => bill.id === selectedBillId) ??
    null;

  const selectedAttempt = useMemo<StudentPaymentAttempt | null>(() => {
    const attempts = Array.isArray(selectedBillQuery.data?.payment_attempts)
      ? selectedBillQuery.data.payment_attempts
      : [];
    return (
      attempts.find((attempt) => attempt.id === lastAttemptId) ??
      getLatestPendingAttempt(attempts) ??
      attempts.at(-1) ??
      null
    );
  }, [lastAttemptId, selectedBillQuery.data]);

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
      Boolean(getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts)));
  const isListLoading = billsQuery.isPending || summaryQuery.isPending || waitingResumeProbe;
  const isListError = billsQuery.isError && !billsQuery.data;

  const resumeAttempt = (billId: string, attempt: StudentPaymentAttempt) => {
    resumePendingAttempt({
      billId,
      attemptId: attempt.id,
      channel: getAttemptMethodCode(attempt) || "qris",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (view !== "list" || activeTab !== "tagihan") return;
    if (pendingBills.length !== 1) return;
    if (selectedBillQuery.isPlaceholderData || !selectedBillQuery.isSuccess) return;

    const bill = pendingBills[0];
    const attempt = getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts);
    if (!bill || !attempt) return;
    resumeAttempt(bill.id, attempt);
  }, [
    activeTab,
    pendingBills,
    selectedBillQuery.data,
    selectedBillQuery.isPlaceholderData,
    selectedBillQuery.isSuccess,
    view,
  ]);

  const finishPaid = useCallback(() => {
    openSuccess();
    window.scrollTo({ top: 0, behavior: "smooth" });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.list });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.summary });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.history });
  }, [openSuccess, queryClient]);

  useEffect(() => {
    if (view !== "instruction") return;
    if (!isFlowPaid(selectedBillQuery.data, selectedAttempt)) return;
    finishPaid();
  }, [finishPaid, selectedAttempt, selectedBillQuery.data, view]);

  const startPay = async (bill: StudentBill) => {
    let detail =
      queryClient.getQueryData<StudentBillDetail>(paymentQueryKeys.detail(bill.id)) ?? null;

    if (!getLatestPendingAttempt(detail?.payment_attempts)) {
      try {
        const response = await paymentsService.getBill(bill.id);
        detail = response.data ?? null;
        if (detail) queryClient.setQueryData(paymentQueryKeys.detail(bill.id), detail);
      } catch {
        detail = null;
      }
    }

    const pendingAttempt = getLatestPendingAttempt(detail?.payment_attempts);
    if (pendingAttempt) {
      resumeAttempt(bill.id, pendingAttempt);
      return;
    }

    openCheckout(bill.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitPayment = async () => {
    if (!selectedBill) return;

    const existingAttempt = getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts);
    if (existingAttempt) {
      resumeAttempt(selectedBill.id, existingAttempt);
      return;
    }

    const amount = getBillPayAmount(selectedBill);
    if (amount <= 0) {
      toast.error(t("student_spp_toast_confirm_error"));
      return;
    }

    const paymentMethodId = selectedMethod?.paymentMethodId;
    if (!paymentMethodId) {
      toast.error(t("student_spp_toast_confirm_error"));
      return;
    }

    try {
      const response = await createAttempt.mutateAsync({
        billId: selectedBill.id,
        payload: {
          amount,
          payment_method_id: paymentMethodId,
        },
      });
      const attempt = response.data ?? null;
      const refreshed = await selectedBillQuery.refetch();
      const latestBill = refreshed.data;

      if (isFlowPaid(latestBill, attempt)) {
        finishPaid();
        return;
      }

      toast.success(t("student_spp_toast_pending_title"), {
        description: t("student_spp_toast_pending_desc"),
        duration: 2500,
      });
      openInstruction(attempt?.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      const refreshed = await selectedBillQuery.refetch();
      const pendingAttempt = getLatestPendingAttempt(refreshed.data?.payment_attempts);
      if (pendingAttempt) {
        resumeAttempt(selectedBill.id, pendingAttempt);
        return;
      }
      toast.error(t("student_spp_toast_confirm_error"));
    }
  };

  const refreshSelectedBill = async () => {
    setIsManualChecking(true);
    try {
      const result = await selectedBillQuery.refetch();
      const bill = result.data;
      if (isFlowPaid(bill, selectedAttempt)) {
        finishPaid();
      }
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
    selectedChannel,
    paymentMethods,
    setChannel,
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
    isSubmitting: createAttempt.isPending,
    isCheckingStatus: isManualChecking,
    startPay,
    submitPayment,
    refreshSelectedBill,
    openHistoryReceipt,
    backFromFlow,
    resetFlow,
    skipCheckout,
    selectedAttempt,
  };
}
