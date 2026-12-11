"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { EditBiodataModal, type StudentBiodataFormData } from "@/components/features/student/edit-biodata-modal";
import { EditGuardianModal } from "@/components/features/student/edit-guardian-modal";
import { useMe, useLogout } from "@/lib/auth/use-me";
import {
  useStudentGuardians,
  useStudentProfile,
  useUpdateStudentGuardian,
  useUpdateStudentPhoto,
  useUpdateStudentProfile,
} from "@/lib/api/students/use-students";
import {
  mergeStudentDocumentTypeViews,
  toStudentDocumentDetailView,
  toStudentDocumentTypeViews,
  toStudentDocumentViews,
} from "@/lib/api/students/student-documents.adapter";
import {
  useDownloadStudentDocument,
  useStudentDocumentDetail,
  useStudentDocuments,
  useStudentDocumentTypes,
  useUploadStudentDocument,
} from "@/lib/api/students/use-student-documents";
import type { StudentDocumentUploadInput } from "@/lib/api/students/student-documents.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getSwipeX, useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { useTranslation } from "@/store/i18n-store";
import { AccountHeader } from "./_components/account-header";
import { AccountSettings } from "./_components/account-settings";
import { ContactCard } from "./_components/contact-card";
import { DocumentDetailSheet } from "./_components/document-detail-sheet";
import { DocumentUploadSheet } from "./_components/document-upload-sheet";
import { DocumentsCard } from "./_components/documents-card";
import { GuardianCard } from "./_components/guardian-card";
import { PersonalDataCard } from "./_components/personal-data-card";
import { StatsCard } from "./_components/stats-card";
import { useSubscription } from "@/lib/subscription/use-subscription";
import {
  filterDocumentTypesByRegion,
  inferDocumentRegionFromNationality,
  inferDocumentRegionFromDocuments,
  inferDocumentRegionFromUploadedTypes,
  type StudentDocumentRegion,
} from "./_utils/documents";
import { normalizeStudentAccount, type StudentAccountEdits } from "./_utils/student-account-view";

const STUDENT_ACCOUNT_TAB_VALUES = ["pribadi", "orangTua"] as const;
type StudentAccountTab = (typeof STUDENT_ACCOUNT_TAB_VALUES)[number];
const STUDENT_ACCOUNT_TAB_COUNT = STUDENT_ACCOUNT_TAB_VALUES.length;
const STUDENT_ACCOUNT_PANEL_WIDTH = 100 / STUDENT_ACCOUNT_TAB_COUNT;

export default function StudentAccountPage() {
  const { t, lang } = useTranslation();
  const { goBack } = useSectionBack();
  const logout = useLogout();
  const { subscription } = useSubscription();
  const storedUser = usePwaUserStore((state) => state.user);
  const { data: me } = useMe();
  const user = me ?? storedUser;
  const { data: apiStudentProfile } = useStudentProfile();
  const { data: apiGuardians } = useStudentGuardians();
  const updateProfileMutation = useUpdateStudentProfile();
  const updateGuardianMutation = useUpdateStudentGuardian();
  const updatePhotoMutation = useUpdateStudentPhoto();
  const documentTypesQuery = useStudentDocumentTypes();
  const studentDocumentsQuery = useStudentDocuments();
  const uploadDocumentMutation = useUploadStudentDocument();
  const downloadDocumentMutation = useDownloadStudentDocument();

  const [activeTab, setActiveTab] = useState<StudentAccountTab>("pribadi");
  const panelRefs = useRef<Record<StudentAccountTab, HTMLDivElement | null>>({
    pribadi: null,
    orangTua: null,
  });
  const [panelHeights, setPanelHeights] = useState<Record<StudentAccountTab, number>>({
    pribadi: 0,
    orangTua: 0,
  });
  const reduceMotion = useReducedMotion();
  const handleTabChange = (nextTab: StudentAccountTab) => {
    const currentIndex = STUDENT_ACCOUNT_TAB_VALUES.indexOf(activeTab);
    const nextIndex = STUDENT_ACCOUNT_TAB_VALUES.indexOf(nextTab);

    if (nextIndex === currentIndex) return;
    setActiveTab(nextTab);
  };
  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeTabHandlers
  } = useSwipeTabs({
    value: activeTab,
    values: STUDENT_ACCOUNT_TAB_VALUES,
    onValueChange: handleTabChange,
  });

  useEffect(() => {
    const panels = STUDENT_ACCOUNT_TAB_VALUES
      .map((tab) => ({ tab, element: panelRefs.current[tab] }))
      .filter(
        (panel): panel is { tab: StudentAccountTab; element: HTMLDivElement } => panel.element !== null,
      );

    if (panels.length === 0) return;

    const updatePanelHeights = () => {
      setPanelHeights((current) => {
        let changed = false;
        const next = { ...current };

        for (const panel of panels) {
          const nextHeight = panel.element.offsetHeight;
          if (next[panel.tab] !== nextHeight) {
            next[panel.tab] = nextHeight;
            changed = true;
          }
        }

        return changed ? next : current;
      });
    };

    updatePanelHeights();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updatePanelHeights);
    panels.forEach((panel) => observer.observe(panel.element));
    return () => observer.disconnect();
  }, []);
  const [isEditBiodataOpen, setIsEditBiodataOpen] = useState(false);
  const [isEditGuardianOpen, setIsEditGuardianOpen] = useState(false);
  const [isDocumentUploadOpen, setIsDocumentUploadOpen] = useState(false);
  const [editedBiodata, setEditedBiodata] = useState<Partial<StudentAccountEdits> | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [documentRegion, setDocumentRegion] = useState<StudentDocumentRegion | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const selectedDocumentQuery = useStudentDocumentDetail(selectedDocumentId);

  const account = useMemo(
    () => normalizeStudentAccount(user, apiStudentProfile, apiGuardians, editedBiodata),
    [apiGuardians, apiStudentProfile, editedBiodata, user],
  );
  const accountWithPreview = useMemo(
    () => (photoPreview ? { ...account, avatarSrc: photoPreview } : account),
    [account, photoPreview],
  );
  const studentDocumentViews = useMemo(
    () => toStudentDocumentViews(studentDocumentsQuery.data ?? []),
    [studentDocumentsQuery.data],
  );
  const documentTypes = useMemo(
    () => mergeStudentDocumentTypeViews(
      toStudentDocumentTypeViews(documentTypesQuery.data ?? [], lang),
      studentDocumentViews,
    ),
    [documentTypesQuery.data, lang, studentDocumentViews],
  );
  const inferredDocumentRegion = useMemo(
    () => inferDocumentRegionFromUploadedTypes(documentTypes)
      ?? inferDocumentRegionFromDocuments(studentDocumentViews),
    [documentTypes, studentDocumentViews],
  );
  const nationalityDocumentRegion = useMemo(
    () => inferDocumentRegionFromNationality(account.nationalityCode),
    [account.nationalityCode],
  );
  const resolvedDocumentRegion = nationalityDocumentRegion ?? documentRegion ?? inferredDocumentRegion;
  const visibleDocumentTypes = useMemo(
    () => (resolvedDocumentRegion ? filterDocumentTypesByRegion(documentTypes, resolvedDocumentRegion) : []),
    [documentTypes, resolvedDocumentRegion],
  );
  const selectedDocumentDetail = useMemo(
    () => selectedDocumentQuery.data ? toStudentDocumentDetailView(selectedDocumentQuery.data, lang) : null,
    [lang, selectedDocumentQuery.data],
  );

  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handlePhotoSelected = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("profile_photo_error_size"));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setIsUploadingPhoto(true);
    const toastId = toast.loading(t("profile_photo_uploading"));

    try {
      await updatePhotoMutation.mutateAsync(file);
      toast.success(t("profile_photo_success"), { id: toastId, duration: 3500 });
    } catch (error: unknown) {
      console.error("Gagal mengunggah foto profil:", error);
      setPhotoPreview(null);
      const message = error instanceof Error ? error.message : t("profile_photo_error");
      toast.error(message, { id: toastId, duration: 4000 });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveBiodata = async (formData: StudentBiodataFormData) => {
    const toastId = toast.loading(t("profile_edit_saving"));
    try {
      await updateProfileMutation.mutateAsync({
        name: formData.fullName,
        email: formData.email || "",
        nationality: (formData.nationality || "wni").toLowerCase(),
        address: formData.address || "",
        religion: formData.religion || "",
        birth_date: formData.birthDate,
        birth_place: formData.birthPlace,
        phone: formData.phone || "",
      });
      setEditedBiodata({
        fullName: formData.fullName,
        email: formData.email || "",
        nationality: (formData.nationality || "wni").toLowerCase(),
        address: formData.address || "",
        religion: formData.religion || "",
        birthDate: formData.birthDate,
        birthPlace: formData.birthPlace,
        phone: formData.phone || "",
      });
      setIsEditBiodataOpen(false);
      toast.success(t("profile_edit_success"), { id: toastId, duration: 3500 });
    } catch (error: unknown) {
      console.error("Update profil siswa gagal:", error);
      const message = error instanceof Error ? error.message : t("profile_edit_error");
      toast.error(message, { id: toastId, duration: 4000 });
    }
  };

  const handleSaveGuardian = async (
    guardianId: string | number,
    data: { occupation: string; address: string; name?: string; phone?: string },
  ) => {
    const toastId = toast.loading(t("profile_guardian_saving"));
    try {
      const isNamedGuardian = ["father", "mother"].includes(String(guardianId));
      if (!isNamedGuardian && !Number.isNaN(Number(guardianId))) {
        await updateGuardianMutation.mutateAsync({ guardianId, payload: data });
      } else {
        const profilePayload: Record<string, unknown> = {};
        if (String(guardianId) === "father") {
          if (data.name !== undefined) profilePayload.father_name = data.name;
          if (data.occupation !== undefined) profilePayload.father_occupation = data.occupation;
        } else if (String(guardianId) === "mother") {
          if (data.name !== undefined) profilePayload.mother_name = data.name;
          if (data.occupation !== undefined) profilePayload.mother_occupation = data.occupation;
        }
        if (data.phone !== undefined) profilePayload.emergency_phone = data.phone;
        if (data.address !== undefined) profilePayload.address = data.address;

        try {
          await updateGuardianMutation.mutateAsync({ guardianId, payload: data });
        } catch {
          if (isNamedGuardian && Object.keys(profilePayload).length > 0) {
            await updateProfileMutation.mutateAsync(profilePayload);
          } else {
            throw new Error("Guardian endpoint tidak tersedia untuk data wali ini.");
          }
        }
      }
      setIsEditGuardianOpen(false);
      toast.success(t("profile_guardian_success"), { id: toastId, duration: 3500 });
    } catch (error: unknown) {
      console.error("Update data wali gagal:", error);
      const message = error instanceof Error ? error.message : t("profile_guardian_error");
      toast.error(message, { id: toastId, duration: 4000 });
    }
  };

  const handleUploadDocument = async (input: StudentDocumentUploadInput) => {
    const toastId = toast.loading(t("profile_documents_uploading"));

    try {
      await uploadDocumentMutation.mutateAsync(input);
      setIsDocumentUploadOpen(false);
      toast.success(t("profile_documents_upload_success"), { id: toastId, duration: 3500 });
    } catch (error: unknown) {
      console.error("Gagal mengunggah dokumen siswa:", error);
      const message = error instanceof Error ? error.message : t("profile_documents_upload_error");
      toast.error(message, { id: toastId, duration: 4000 });
      throw error;
    }
  };

  const documentTypesError = documentTypesQuery.error instanceof Error
    ? documentTypesQuery.error.message
    : documentTypesQuery.error
      ? t("profile_documents_types_error")
      : studentDocumentsQuery.error instanceof Error
        ? studentDocumentsQuery.error.message
        : studentDocumentsQuery.error
          ? t("profile_documents_types_error")
          : null;
  const selectedDocumentError = selectedDocumentQuery.error instanceof Error
    ? selectedDocumentQuery.error.message
    : selectedDocumentQuery.error
      ? t("profile_documents_detail_error")
      : null;

  const handleRetryDocumentTypes = () => {
    void Promise.all([documentTypesQuery.refetch(), studentDocumentsQuery.refetch()]);
  };

  const handleOpenDocumentUpload = () => {
    if (
      resolvedDocumentRegion
      && visibleDocumentTypes.length > 0
      && visibleDocumentTypes.every((documentType) => documentType.isUploaded)
    ) {
      toast.success(t("profile_documents_all_uploaded"));
      return;
    }

    setIsDocumentUploadOpen(true);
  };

  const handleViewDocument = (documentId: string) => {
    setSelectedDocumentId(documentId);
  };

  const handleDownloadDocument = async () => {
    if (!selectedDocumentId || !selectedDocumentDetail) return;

    const toastId = toast.loading(t("profile_documents_downloading"));

    try {
      const downloaded = await downloadDocumentMutation.mutateAsync({
        documentId: selectedDocumentId,
        originalName: selectedDocumentDetail.originalName,
        mimeType: selectedDocumentDetail.mimeType,
      });
      const objectUrl = URL.createObjectURL(downloaded.blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = downloaded.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast.success(t("profile_documents_download_success"), { id: toastId, duration: 3500 });
    } catch (error: unknown) {
      console.error("Gagal mengunduh dokumen siswa:", error);
      const message = error instanceof Error ? error.message : t("profile_documents_download_error");
      toast.error(message, { id: toastId, duration: 4000 });
    }
  };

  const handleDocumentRegionChange = (region: StudentDocumentRegion) => {
    setDocumentRegion(region);
  };

  const handleLogout = async () => {
    toast.success(t("profile_logout_success"), { duration: 1200 });
    await logout();
  };

  const editBiodataInitialData = {
    fullName: account.fullName !== "-" ? account.fullName : "",
    email: account.email !== "-" ? account.email : "",
    nationality: account.nationalityCode || "wni",
    birthPlace: account.birthPlace !== "-" ? account.birthPlace : "",
    birthDate: account.birthDateInput,
    religion: account.religion !== "-" ? account.religion : "Islam",
    phone: account.phone !== "-" ? account.phone : "",
    address: account.address !== "-" ? account.address : "",
  };

  const activeTabIndex = STUDENT_ACCOUNT_TAB_VALUES.indexOf(activeTab);
  const adjacentTab = isSwiping
    ? swipeOffsetX < 0
      ? STUDENT_ACCOUNT_TAB_VALUES[activeTabIndex + 1]
      : STUDENT_ACCOUNT_TAB_VALUES[activeTabIndex - 1]
    : undefined;
  const activePanelHeight = panelHeights[activeTab];
  const swipePanelHeight = isSwiping && adjacentTab
    ? Math.max(activePanelHeight, panelHeights[adjacentTab])
    : activePanelHeight;

  return (
    <div className="min-h-dvh select-none bg-[#EEF2F7] pb-8 font-sans text-slate-800">
      <AccountHeader
        account={accountWithPreview}
        activeTab={activeTab}
        isUploadingPhoto={isUploadingPhoto}
        onBack={goBack}
        onPhotoSelected={handlePhotoSelected}
        onTabChange={handleTabChange}
      />

      <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-5">
        <div
          {...swipeTabHandlers}
          className="touch-pan-y overflow-hidden"
          style={swipePanelHeight > 0 ? { height: swipePanelHeight } : undefined}
        >
          <div
            className="flex items-start"
            style={{
              width: `${STUDENT_ACCOUNT_TAB_COUNT * 100}%`,
              transform: containerWidth > 0
                ? `translate3d(${getSwipeX(activeTabIndex, swipeOffsetX, containerWidth)}px, 0, 0)`
                : `translate3d(-${activeTabIndex * STUDENT_ACCOUNT_PANEL_WIDTH}%, 0, 0)`,
              transition: reduceMotion || isSwiping
                ? "none"
                : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
              willChange: isSwiping ? "transform" : "auto",
            }}
          >
            <div
              ref={(element) => {
                panelRefs.current.pribadi = element;
              }}
              style={{ width: `${STUDENT_ACCOUNT_PANEL_WIDTH}%` }}
              className="flex shrink-0 flex-col gap-5 px-1"
              aria-hidden={activeTab !== "pribadi"}
              inert={activeTab !== "pribadi"}
            >
              <StatsCard account={account} />
              <PersonalDataCard account={account} onEdit={() => setIsEditBiodataOpen(true)} />
              <ContactCard account={account} />
              {!subscription?.locked && (
                <DocumentsCard
                  documentTypes={visibleDocumentTypes}
                  isLoading={documentTypesQuery.isPending || studentDocumentsQuery.isPending}
                  error={documentTypesError}
                  region={resolvedDocumentRegion}
                  onAdd={handleOpenDocumentUpload}
                  onViewDocument={handleViewDocument}
                  onRetry={handleRetryDocumentTypes}
                />
              )}
            </div>

            <div
              ref={(element) => {
                panelRefs.current.orangTua = element;
              }}
              style={{ width: `${STUDENT_ACCOUNT_PANEL_WIDTH}%` }}
              className="flex shrink-0 flex-col gap-5 px-1"
              aria-hidden={activeTab !== "orangTua"}
              inert={activeTab !== "orangTua"}
            >
              <GuardianCard account={account} onEdit={() => setIsEditGuardianOpen(true)} />
            </div>
          </div>
        </div>
        <AccountSettings onLogout={handleLogout} />
      </main>

      {isDocumentUploadOpen && (
        <DocumentUploadSheet
          documentTypes={documentTypes}
          initialRegion={resolvedDocumentRegion}
          isLoadingTypes={documentTypesQuery.isPending || studentDocumentsQuery.isPending}
          typesError={documentTypesError}
          isUploading={uploadDocumentMutation.isPending}
          onClose={() => setIsDocumentUploadOpen(false)}
          onRegionChange={handleDocumentRegionChange}
          onRetryTypes={handleRetryDocumentTypes}
          onUpload={handleUploadDocument}
        />
      )}

      {selectedDocumentId && (
        <DocumentDetailSheet
          detail={selectedDocumentDetail}
          isLoading={selectedDocumentQuery.isPending}
          error={selectedDocumentError}
          isDownloading={downloadDocumentMutation.isPending}
          onClose={() => setSelectedDocumentId(null)}
          onRetry={() => void selectedDocumentQuery.refetch()}
          onDownload={() => void handleDownloadDocument()}
        />
      )}

      <EditBiodataModal
        isOpen={isEditBiodataOpen}
        onClose={() => setIsEditBiodataOpen(false)}
        initialData={editBiodataInitialData}
        onSave={handleSaveBiodata}
      />
      <EditGuardianModal
        isOpen={isEditGuardianOpen}
        onClose={() => setIsEditGuardianOpen(false)}
        guardians={account.guardians}
        onSave={handleSaveGuardian}
      />
      <MobileDock />
    </div>
  );
}
