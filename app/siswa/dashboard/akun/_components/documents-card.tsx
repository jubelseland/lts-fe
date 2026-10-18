"use client";

import { AlertCircle, ArrowRight, Check, ChevronRight, Eye, FileCheck2, FileText, Plus, RefreshCw } from "lucide-react";
import type { StudentDocumentTypeView } from "@/lib/api/students/student-documents.adapter";
import { useTranslation } from "@/store/i18n-store";
import type { StudentDocumentRegion } from "../_utils/documents";
import { AccountCard, CardHeading, CardIcon } from "./account-card";
import { DocumentTypeIcon } from "./document-type-icon";

interface DocumentsCardProps {
  documentTypes: StudentDocumentTypeView[];
  isLoading: boolean;
  error: string | null;
  region: StudentDocumentRegion | null;
  onAdd: () => void;
  onViewDocument: (documentId: string) => void;
  onRetry: () => void;
}

export function DocumentsCard({
  documentTypes,
  isLoading,
  error,
  region,
  onAdd,
  onViewDocument,
  onRetry,
}: DocumentsCardProps) {
  const { t } = useTranslation();
  const isComplete = Boolean(region)
    && !isLoading
    && !error
    && documentTypes.length > 0
    && documentTypes.every((documentType) => documentType.isUploaded);

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon tone="emerald"><FileCheck2 className="size-5" /></CardIcon>}
        title={t("profile_documents_title")}
        description={t("profile_documents_desc")}
        action={isComplete ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
            <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
            {t("profile_documents_ready")}
          </span>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {t("profile_documents_add")}
          </button>
        )}
      />

      {region ? (
        isLoading ? (
          <div className="space-y-2.5" aria-label={t("profile_documents_loading")}>
            {[1, 2].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                <span className="size-10 shrink-0 animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none" />
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block h-3 w-2/5 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
                  <span className="block h-2.5 w-3/5 animate-pulse rounded-full bg-slate-100 motion-reduce:animate-none" />
                </span>
              </div>
            ))}
          </div>
        ) : error ? (
          <DocumentTypesError error={error} onRetry={onRetry} />
        ) : documentTypes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
              <FileText className="account-document-empty-icon size-5" aria-hidden="true" />
            </span>
            <strong className="mt-3 block text-sm font-extrabold text-slate-700">{t("profile_documents_empty_title")}</strong>
            <span className="mt-1 block text-[11px] text-slate-400">{t("profile_documents_empty_desc")}</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documentTypes.map((documentType) => {
              const documentId = documentType.documentId;
              const canView = documentType.isUploaded && Boolean(documentId);
              const content = (
                <>
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${documentType.isUploaded ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-400"}`}>
                    <DocumentTypeIcon code={documentType.code} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-left text-sm font-extrabold text-slate-800">{documentType.label}</strong>
                    <span className={`mt-1 block text-left text-[11px] font-semibold ${documentType.isUploaded ? "text-emerald-700" : "text-slate-400"}`}>
                      {documentType.isUploaded ? t("profile_documents_uploaded") : t("profile_documents_not_uploaded")}
                    </span>
                  </span>
                  {canView ? (
                    <span className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-slate-50 px-2.5 text-[10px] font-bold text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700">
                      <Eye className="size-3.5" aria-hidden="true" />
                      {t("profile_documents_view")}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${documentType.isUploaded ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {documentType.isUploaded ? t("profile_documents_ready") : t("profile_documents_required")}
                    </span>
                  )}
                </>
              );

              if (canView) {
                return (
                  <button
                    key={documentType.code}
                    type="button"
                    onClick={() => documentId && onViewDocument(documentId)}
                    className="group flex min-h-[60px] w-full cursor-pointer items-center gap-3 py-3 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25 first:pt-0 last:pb-0"
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div key={documentType.code} className="flex min-h-[60px] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  {content}
                </div>
              );
            })}
          </div>
        )
      ) : isLoading ? (
        <div className="space-y-2.5" aria-label={t("profile_documents_loading")}>
          <div className="h-[82px] animate-pulse rounded-2xl border border-slate-100 bg-slate-50 motion-reduce:animate-none" />
        </div>
      ) : error ? (
        <DocumentTypesError error={error} onRetry={onRetry} />
      ) : (
        <button
          type="button"
          onClick={onAdd}
          aria-label={t("profile_documents_empty_action")}
          className="account-document-empty-state group mt-4 w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/35 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25"
        >
          <span className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white text-emerald-600 shadow-[0_2px_8px_rgba(15,23,42,0.06)] ring-1 ring-slate-100 transition-colors group-hover:bg-emerald-50">
              <FileText className="account-document-empty-icon size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-black uppercase tracking-[0.14em] text-amber-600">{t("profile_documents_empty_status")}</span>
              <strong className="mt-1 block text-sm font-extrabold text-slate-800">{t("profile_documents_empty_title")}</strong>
              <span className="mt-0.5 block text-[11px] font-medium leading-relaxed text-slate-400">{t("profile_documents_empty_desc")}</span>
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition-all group-hover:translate-x-0.5 group-hover:text-emerald-600 motion-reduce:transition-none">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </span>
        </button>
      )}
    </AccountCard>
  );
}

function DocumentTypesError({ error, onRetry }: { error: string; onRetry: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4" role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <strong className="block text-sm font-extrabold text-rose-900">{t("profile_documents_types_error_title")}</strong>
          <p className="mt-1 text-xs leading-relaxed text-rose-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-rose-500/25"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {t("profile_documents_retry")}
          </button>
        </div>
      </div>
    </div>
  );
}
