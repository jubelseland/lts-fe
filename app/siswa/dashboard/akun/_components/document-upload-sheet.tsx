"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck2,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { StudentDocumentTypeView } from "@/lib/api/students/student-documents.adapter";
import type { StudentDocumentUploadInput } from "@/lib/api/students/student-documents.service";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTranslation } from "@/store/i18n-store";
import {
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_SIZE,
  filterDocumentTypesByRegion,
  isSupportedDocument,
  type StudentDocumentRegion,
} from "../_utils/documents";
import { DocumentRegionOption } from "./document-region-option";
import { DocumentTypeIcon } from "./document-type-icon";

type UploadStep = "region" | "type" | "file";

interface DocumentUploadSheetProps {
  documentTypes: StudentDocumentTypeView[];
  initialRegion: StudentDocumentRegion | null;
  isLoadingTypes: boolean;
  typesError: string | null;
  isUploading: boolean;
  onClose: () => void;
  onRegionChange: (region: StudentDocumentRegion) => void;
  onRetryTypes: () => void;
  onUpload: (input: StudentDocumentUploadInput) => Promise<void>;
}

export function DocumentUploadSheet({
  documentTypes,
  initialRegion,
  isLoadingTypes,
  typesError,
  isUploading,
  onClose,
  onRegionChange,
  onRetryTypes,
  onUpload,
}: DocumentUploadSheetProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<UploadStep>(initialRegion ? "type" : "region");
  const [selectedRegion, setSelectedRegion] = useState<StudentDocumentRegion | null>(initialRegion);
  const [selectedTypeCode, setSelectedTypeCode] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const isRegionLocked = Boolean(initialRegion);

  const regionTypes = useMemo(
    () => (selectedRegion ? filterDocumentTypesByRegion(documentTypes, selectedRegion) : []),
    [documentTypes, selectedRegion],
  );
  const selectedType = regionTypes.find((documentType) => documentType.code === selectedTypeCode) ?? null;
  const availableTypes = useMemo(
    () => regionTypes.filter((documentType) => !documentType.isUploaded),
    [regionTypes],
  );
  const allTypesUploaded = regionTypes.length > 0 && availableTypes.length === 0;
  const isCompleteTypeStep = step === "type" && !isLoadingTypes && !typesError && allTypesUploaded;
  const stepNumber = step === "region" ? 1 : step === "type" ? 2 : 3;
  const stepLabel = step === "region"
    ? t("profile_documents_step_region")
    : step === "type"
      ? t("profile_documents_step_type")
      : t("profile_documents_step_file");

  const handleRegionSelect = (region: StudentDocumentRegion) => {
    setSelectedRegion(region);
    setSelectedTypeCode(null);
    setSelectedFile(null);
    setError("");
    onRegionChange(region);
    setStep("type");
  };

  const handleTypeSelect = (documentType: StudentDocumentTypeView) => {
    if (documentType.isUploaded) return;

    setSelectedTypeCode(documentType.code);
    setSelectedFile(null);
    setError("");
    setStep("file");
  };

  const handleFileChange = (file: File | undefined) => {
    setError("");
    if (!file) return;

    if (!isSupportedDocument(file)) {
      setSelectedFile(null);
      setError(t("profile_documents_error_type"));
      return;
    }

    if (file.size > DOCUMENT_MAX_SIZE) {
      setSelectedFile(null);
      setError(t("profile_documents_error_size"));
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async () => {
    if (isUploading) return;

    if (!selectedType) {
      setStep("type");
      setError(t("profile_documents_select_type_required"));
      return;
    }

    if (!selectedFile) {
      setError(t("profile_documents_error_required"));
      return;
    }

    try {
      await onUpload({ documentType: selectedType.code, file: selectedFile });
    } catch (uploadError: unknown) {
      setError(uploadError instanceof Error ? uploadError.message : t("profile_documents_upload_error"));
    }
  };

  const handleBackToRegion = () => {
    if (isRegionLocked) return;

    setSelectedTypeCode(null);
    setSelectedFile(null);
    setError("");
    setStep("region");
  };

  const handleBackToTypes = () => {
    setSelectedFile(null);
    setError("");
    setStep("type");
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      labelledBy="document-upload-title"
      className="rounded-t-[28px]"
    >
      <div className="relative">
        <div className="pr-10">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
            {t("profile_documents_kicker")}
          </p>
          <h2 id="document-upload-title" className="mt-1 text-xl font-black tracking-tight text-slate-950">
            {isCompleteTypeStep
              ? t("profile_documents_all_uploaded")
              : step === "region"
              ? t("profile_documents_region_title")
              : step === "type"
                ? t("profile_documents_type_title")
                : t("profile_documents_file_title")}
          </h2>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            {isCompleteTypeStep
              ? t("profile_documents_all_uploaded_desc")
              : step === "region"
              ? t("profile_documents_region_desc")
              : step === "type"
                ? t("profile_documents_type_desc")
                : t("profile_documents_file_desc")}
          </p>
        </div>

        {!isCompleteTypeStep && (
          <div
            className="mt-4 flex items-center gap-2"
            aria-label={`${t("profile_documents_step")} ${stepNumber} ${t("profile_documents_step_of")} 3`}
          >
            {[1, 2, 3].map((item) => (
              <span
                key={item}
                className={`h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none ${item <= stepNumber ? "bg-emerald-500" : "bg-slate-100"}`}
              />
            ))}
            <span className="ml-1 shrink-0 text-[10px] font-bold text-slate-400">
              {stepNumber}/3 · {stepLabel}
            </span>
          </div>
        )}

        {step === "region" ? (
          <div className="mt-5">
            <p className="mb-3 text-xs font-extrabold text-slate-700">{t("profile_documents_region_label")}</p>
            <div className="grid gap-2.5">
              <DocumentRegionOption
                region="indonesia"
                selectedRegion={selectedRegion}
                label={t("profile_documents_region_indonesia")}
                description={t("profile_documents_region_indonesia_desc")}
                onSelect={handleRegionSelect}
              />
              <DocumentRegionOption
                region="international"
                selectedRegion={selectedRegion}
                label={t("profile_documents_region_international")}
                description={t("profile_documents_region_international_desc")}
                onSelect={handleRegionSelect}
              />
            </div>
            {error && <InlineError message={error} />}
          </div>
        ) : step === "type" ? (
          <div className="mt-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              {isRegionLocked ? (
                <span className="text-[11px] font-bold text-slate-400">{t("profile_documents_region_label")}</span>
              ) : (
                <button
                  type="button"
                  onClick={handleBackToRegion}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/25"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  {t("profile_documents_back")}
                </button>
              )}
              <span className="text-[11px] font-bold text-slate-400">
                {selectedRegion === "indonesia" ? t("profile_documents_region_indonesia") : t("profile_documents_region_international")}
              </span>
            </div>

            <p className="mb-3 text-xs font-extrabold text-slate-700">{t("profile_documents_type_label")}</p>

            {isLoadingTypes ? (
              <DocumentTypeSkeleton label={t("profile_documents_loading")} />
            ) : typesError ? (
              <DocumentTypesError error={typesError} onRetry={onRetryTypes} />
            ) : allTypesUploaded ? (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-6 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                  <Check className="size-5" strokeWidth={3} aria-hidden="true" />
                </span>
                <strong className="mt-3 block text-sm font-extrabold text-emerald-900">{t("profile_documents_all_uploaded")}</strong>
                <p className="mt-1 text-xs leading-relaxed text-emerald-700">{t("profile_documents_all_uploaded_desc")}</p>
              </div>
            ) : regionTypes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
                <p className="text-sm font-extrabold text-slate-700">{t("profile_documents_region_empty_title")}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{t("profile_documents_region_empty_desc")}</p>
              </div>
            ) : (
              <div className="space-y-2.5" role="radiogroup" aria-label={t("profile_documents_type_label")}>
                {regionTypes.map((documentType) => (
                  <button
                    key={documentType.code}
                    type="button"
                    role="radio"
                    aria-checked={selectedTypeCode === documentType.code}
                    disabled={documentType.isUploaded}
                    onClick={() => handleTypeSelect(documentType)}
                    className={`flex min-h-[68px] w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/20 motion-reduce:transition-none ${documentType.isUploaded ? "cursor-not-allowed border-emerald-100 bg-emerald-50/40 opacity-75" : "cursor-pointer border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30 active:scale-[0.99] motion-reduce:active:scale-100"}`}
                  >
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${documentType.isUploaded ? "bg-white text-emerald-600" : "bg-slate-50 text-slate-400"}`}>
                      <DocumentTypeIcon code={documentType.code} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-sm font-extrabold text-slate-800">{documentType.label}</strong>
                      <span className={`mt-1 block text-[11px] font-semibold ${documentType.isUploaded ? "text-emerald-700" : "text-slate-400"}`}>
                        {documentType.isUploaded ? t("profile_documents_uploaded") : t("profile_documents_select_type_hint")}
                      </span>
                    </span>
                    {documentType.isUploaded ? (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : (
                      <ArrowRight className="size-4 shrink-0 text-slate-300" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {error && <InlineError message={error} />}
          </div>
        ) : (
          <div className="mt-5">
            <button
              type="button"
              onClick={handleBackToTypes}
              className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/25"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t("profile_documents_back")}
            </button>

            {selectedType && (
              <div className="mb-4 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                  <DocumentTypeIcon code={selectedType.code} className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">{t("profile_documents_selected_type")}</span>
                  <strong className="mt-0.5 block truncate text-sm font-extrabold text-slate-900">{selectedType.label}</strong>
                </span>
                <Check className="size-4 shrink-0 text-emerald-600" strokeWidth={3} aria-hidden="true" />
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-extrabold text-slate-700">{t("profile_documents_file")}</span>
              <label
                htmlFor="student-document-upload"
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3.5 transition-colors focus-within:ring-3 focus-within:ring-emerald-500/20 ${selectedFile ? "border-emerald-300 bg-emerald-50/50" : "border-slate-300 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/40"}`}
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ${selectedFile ? "text-emerald-600" : "text-slate-400"}`}>
                  {selectedFile ? <FileCheck2 className="size-5" aria-hidden="true" /> : <FileUp className="size-5" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-xs font-extrabold text-slate-700">
                    {selectedFile?.name || t("profile_documents_choose")}
                  </strong>
                  <span className="mt-0.5 block text-[10px] font-medium text-slate-400">
                    {selectedFile ? formatFileSize(selectedFile.size) : t("profile_documents_file_help")}
                  </span>
                </span>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-black text-emerald-700 shadow-sm">
                  {t("profile_documents_browse")}
                </span>
                <input
                  id="student-document-upload"
                  type="file"
                  accept={DOCUMENT_ACCEPT}
                  onChange={(event) => handleFileChange(event.target.files?.[0])}
                  className="sr-only"
                />
              </label>
            </div>

            {error && <InlineError message={error} />}

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isUploading}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-[0_8px_18px_rgba(5,150,105,0.2)] transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/30 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {isUploading ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
              {isUploading ? t("profile_documents_uploading") : t("profile_documents_upload")}
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

function DocumentTypeSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-2.5" aria-label={label}>
      {[1, 2].map((item) => (
        <div key={item} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
          <span className="size-10 shrink-0 animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none" />
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-3 w-2/5 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
            <span className="block h-2.5 w-3/5 animate-pulse rounded-full bg-slate-100 motion-reduce:animate-none" />
          </span>
        </div>
      ))}
    </div>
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

function InlineError({ message }: { message: string }) {
  return (
    <div role="alert" className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
