"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { useState } from "react";
import { PullToRefresh } from "@/components/pwa/pull-to-refresh";

// Menangani & menepis uncaught error dari ekstensi browser pihak ketiga (misal Web Vitals extension)
if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    const msg = event.message || "";
    if (
      msg.includes("reading 'startTime'") ||
      msg.includes("reportAllChanges")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const msg = typeof reason === "string" ? reason : reason?.message || "";
    if (
      msg.includes("reading 'startTime'") ||
      msg.includes("reportAllChanges")
    ) {
      event.preventDefault();
    }
  });
}

export const QueryProvider = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
            // 403 (peran atau langganan) tidak akan berubah dengan mencoba lagi.
            retry: (failures, error) =>
              (error as { status?: number }).status !== 403 && failures < 3,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <PullToRefresh />
    </QueryClientProvider>
  );
};
