import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { paymentsService } from "./payments.service";
import type { StudentBill, StudentBillDetail, StudentPaymentProof } from "./payments.schemas";

export const paymentQueryKeys = {
  all: ["student-bills"] as const,
  list: ["student-bills", "list"] as const,
  summary: ["student-bills", "summary"] as const,
  history: ["student-bills", "history"] as const,
  methods: ["student-bills", "methods"] as const,
  quote: (billId: string) => ["student-bills", "quote", billId] as const,
  proofs: (billId: string) => ["student-bills", "proofs", billId] as const,
  detail: (billId: string) => ["student-bills", "detail", billId] as const,
  payments: (billId: string) => ["student-bills", "payments", billId] as const,
  receipt: (billId: string) => ["student-bills", "receipt", billId] as const,
};

function usePaymentsEnabled() {
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  return isAuthenticated && Boolean(tokenStore.get());
}

function asBillList(value: unknown): StudentBill[] {
  return Array.isArray(value) ? value : [];
}

export function studentBillDetailOptions(billId: string) {
  return queryOptions({
    queryKey: paymentQueryKeys.detail(billId),
    queryFn: async (): Promise<StudentBillDetail | null> => {
      const response = await paymentsService.getBill(billId);
      return response.data ?? null;
    },
  });
}

export function studentPaymentProofsOptions(billId: string) {
  return queryOptions({
    queryKey: paymentQueryKeys.proofs(billId),
    queryFn: async (): Promise<StudentPaymentProof[]> => {
      const response = await paymentsService.listPaymentProofs(billId);
      return response.data;
    },
  });
}

export function useStudentBills(options?: { enabled?: boolean }) {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.list,
    enabled: (options?.enabled ?? true) && authEnabled,
    queryFn: async () => {
      const response = await paymentsService.listBills();
      return asBillList(response.data);
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useStudentBill(billId?: string | null, options?: { refetchInterval?: number | false }) {
  const queryClient = useQueryClient();
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    ...studentBillDetailOptions(billId || "none"),
    enabled: Boolean(billId) && authEnabled,
    refetchInterval: options?.refetchInterval,
    placeholderData: (): StudentBillDetail | undefined => {
      if (!billId) return undefined;
      const lists = queryClient.getQueriesData<StudentBill[]>({ queryKey: paymentQueryKeys.list });
      for (const [, bills] of lists) {
        const matchingBill = asBillList(bills).find((bill) => bill.id === billId);
        if (matchingBill) {
          return {
            ...matchingBill,
            payments: [],
            payment_attempts: [],
          };
        }
      }
      return undefined;
    },
  });
}

export function useStudentBillsSummary() {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.summary,
    enabled: authEnabled,
    queryFn: async () => {
      const response = await paymentsService.getSummary();
      return response.data ?? {};
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useStudentBillPayments(billId?: string | null) {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.payments(billId || "none"),
    enabled: Boolean(billId) && authEnabled,
    queryFn: async () => {
      if (!billId) return [];
      const response = await paymentsService.listBillPayments(billId);
      return Array.isArray(response.data) ? response.data : [];
    },
  });
}

export function useStudentPaymentHistory() {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.history,
    enabled: authEnabled,
    queryFn: async () => {
      const response = await paymentsService.listPaymentHistory();
      return Array.isArray(response.data) ? response.data : [];
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useStudentPaymentMethods() {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.methods,
    enabled: authEnabled,
    queryFn: async () => {
      const response = await paymentsService.listPaymentMethods();
      return Array.isArray(response.data) ? response.data : [];
    },
    staleTime: 5 * 60_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useStudentPaymentProofs(
  billId?: string | null,
  options?: { refetchInterval?: number | false },
) {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    ...studentPaymentProofsOptions(billId || "none"),
    enabled: Boolean(billId) && authEnabled,
    refetchInterval: options?.refetchInterval,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useStudentBillQrisQuote(billId: string) {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.quote(billId),
    enabled: authEnabled,
    queryFn: async () => {
      const response = await paymentsService.getBillQrisQuote(billId);
      return response.data;
    },
    // URL gambar QRIS hanya berlaku sekitar 10 menit, jadi quote tidak disimpan di cache.
    staleTime: 0,
    gcTime: 0,
    retry: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 8 * 60_000,
  });
}

export function useSubmitStudentPaymentProof() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ billId, formData }: { billId: string; formData: FormData }) => {
      const response = await paymentsService.submitPaymentProof(billId, formData);
      return response;
    },
    onSuccess: async (response, { billId }) => {
      // Tampilkan status "menunggu" dari respons 201 tanpa menunggu refetch.
      await Promise.all([
        queryClient.cancelQueries({ queryKey: paymentQueryKeys.proofs(billId) }),
        queryClient.cancelQueries({ queryKey: paymentQueryKeys.detail(billId) }),
      ]);
      queryClient.setQueryData<StudentPaymentProof[]>(paymentQueryKeys.proofs(billId), (current) => [
        response.data,
        ...(current ?? []).filter((proof) => proof.id !== response.data.id),
      ]);
      queryClient.setQueryData<StudentBillDetail | null>(paymentQueryKeys.detail(billId), (current) =>
        current ? { ...current, payment_attempt_status: "pending" } : current,
      );
      void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.list });
      void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.summary });
    },
  });
}

export function useStudentBillReceipt(billId?: string | null, options?: { enabled?: boolean }) {
  const authEnabled = usePaymentsEnabled();

  return useQuery({
    queryKey: paymentQueryKeys.receipt(billId || "none"),
    enabled:
      Boolean(billId) &&
      billId !== "undefined" &&
      billId !== "null" &&
      billId !== "none" &&
      authEnabled &&
      (options?.enabled ?? true),
    queryFn: async () => {
      if (!billId) return null;
      return paymentsService.getReceipt(billId);
    },
    staleTime: 30_000,
    retry: 0,
  });
}

export function useStartStudentBillPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      billId,
      idempotencyKey,
    }: {
      billId: string;
      idempotencyKey: string;
    }) => {
      return paymentsService.startStudentBillPayment(billId, idempotencyKey);
    },
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.detail(variables.billId) });
    },
  });
}

export function useDownloadBillReceipt() {
  return useMutation({
    mutationFn: ({
      billId,
      downloadUrl,
    }: {
      billId: string;
      downloadUrl?: string | null;
    }) => paymentsService.downloadReceipt(billId, downloadUrl),
  });
}
