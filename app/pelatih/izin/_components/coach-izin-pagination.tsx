"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Hash, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "@/store/i18n-store";

interface CoachIzinPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export function CoachIzinPagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: CoachIzinPaginationProps) {
  const { lang } = useTranslation();
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);

  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Generate page numbers with smart ellipsis so it never overflows
  const getVisiblePages = () => {
    if (totalPages <= 4) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [];
    if (currentPage <= 2) {
      pages.push(1, 2, "...", totalPages);
    } else if (currentPage >= totalPages - 1) {
      pages.push(1, "...", totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", currentPage, "...", totalPages);
    }
    return pages;
  };

  const visiblePages = getVisiblePages();

  return (
    <>
      <div className="w-full bg-white border border-slate-200/80 rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xs flex items-center justify-between gap-1 sm:gap-3 select-none overflow-hidden">
        {/* Left Side: Clean Compact Total Items Info */}
        <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
          <span className="hidden xs:inline">{lang === "en" ? "Showing" : "Menampilkan"}</span>
          <span className="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-md border border-slate-200/60 text-[11px]">
            {startItem}–{endItem}
          </span>
          <span className="text-slate-400">{lang === "en" ? "of" : "dari"}</span>
          <span className="font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-100/80 text-[11px]">
            {totalItems} <span className="hidden xs:inline">data</span>
          </span>
        </div>

        {/* Right Side: Compact Numeric Navigation */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Prev Button */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="w-6.5 h-6.5 sm:w-7.5 sm:h-7.5 rounded-lg border border-slate-200/90 bg-slate-50 hover:bg-slate-100 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed disabled:pointer-events-none transition-all flex items-center justify-center text-slate-700 shadow-2xs cursor-pointer shrink-0"
            aria-label="Previous Page"
            title={lang === "en" ? "Previous" : "Sebelumnya"}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {/* Page Number Pills */}
          <div className="flex items-center gap-1">
            {visiblePages.map((page, idx) => {
              if (typeof page === "string") {
                return (
                  <button
                    key={`ellipsis-${idx}`}
                    type="button"
                    onClick={() => setIsJumpModalOpen(true)}
                    className="w-5 h-6.5 sm:w-6 sm:h-7.5 rounded-lg flex items-center justify-center text-[11px] text-slate-400 hover:text-blue-600 hover:bg-blue-50 font-bold transition-colors cursor-pointer shrink-0"
                    title={lang === "en" ? "Jump to page" : "Lompat ke halaman"}
                  >
                    …
                  </button>
                );
              }

              const isActive = page === currentPage;
              return (
                <button
                  key={`page-${page}`}
                  type="button"
                  onClick={() => onPageChange(page)}
                  className={`w-6.5 h-6.5 sm:w-7.5 sm:h-7.5 rounded-lg text-[11px] font-bold transition-all duration-150 active:scale-95 flex items-center justify-center cursor-pointer shrink-0 ${
                    isActive
                      ? "bg-[#C91D2E] text-white shadow-xs"
                      : "bg-slate-100/90 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  {page}
                </button>
              );
            })}
          </div>

          {/* Next Button */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="w-6.5 h-6.5 sm:w-7.5 sm:h-7.5 rounded-lg border border-slate-200/90 bg-slate-50 hover:bg-slate-100 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed disabled:pointer-events-none transition-all flex items-center justify-center text-slate-700 shadow-2xs cursor-pointer shrink-0"
            aria-label="Next Page"
            title={lang === "en" ? "Next" : "Berikutnya"}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Modern Page Jump Modal (If user taps '...' on large datasets) */}
      <AnimatePresence>
        {isJumpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsJumpModalOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-xs bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 z-10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-slate-800 font-extrabold text-sm">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#C91D2E] flex items-center justify-center">
                    <Hash className="w-4 h-4" />
                  </div>
                  <span>{lang === "en" ? "Select Page" : "Pilih Halaman"}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsJumpModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-60 overflow-y-auto p-1 grid grid-cols-5 gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={`jump-${page}`}
                    type="button"
                    onClick={() => {
                      onPageChange(page);
                      setIsJumpModalOpen(false);
                    }}
                    className={`h-10 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer ${
                      page === currentPage
                        ? "bg-[#C91D2E] text-white shadow-sm ring-2 ring-[#C91D2E]/25"
                        : "bg-slate-50 hover:bg-rose-50 hover:text-[#C91D2E] border border-slate-200/70 text-slate-700"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
