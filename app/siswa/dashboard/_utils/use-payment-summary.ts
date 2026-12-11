import { useMemo } from "react";
import {
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  sumOutstandingAmount,
} from "@/lib/api/payments/payments.catalog";
import { useStudentBills, useStudentBillsSummary } from "@/lib/api/payments/use-payments";

/** Total tunggakan dan jumlah tagihan aktif untuk kartu ringkasan beranda. */
export function usePaymentSummary() {
  const { data: billsSummary } = useStudentBillsSummary();
  const { data: studentBills } = useStudentBills();

  return useMemo(() => {
    const pendingBills = (studentBills ?? []).filter(isBillOutstanding);
    const fromBills = {
      total: sumOutstandingAmount(pendingBills),
      activeBills: pendingBills.length,
    };

    if (!billsSummary && !studentBills) return { total: null, activeBills: null };

    return {
      total: hasSummaryAmount(billsSummary) ? getSummaryOutstanding(billsSummary) : fromBills.total,
      activeBills: hasSummaryCount(billsSummary)
        ? getSummaryActiveCount(billsSummary)
        : fromBills.activeBills,
    };
  }, [billsSummary, studentBills]);
}
