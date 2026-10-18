"use client";

import React from "react";
import { EditCoachProfileModal } from "@/components/features/coach/edit-coach-profile-modal";
import { AccountHeader } from "./_components/account-header";
import { CareerCard } from "./_components/career-card";
import { BiodataCard } from "./_components/biodata-card";
import { ContactCard } from "./_components/contact-card";
import { AccountSettings } from "./_components/account-settings";
import { useAccountData } from "./_utils/use-account-data";

export default function TeacherAccountPage() {
  const {
    router,
    isStaff,
    coachData,
    avatarSrc,
    userInitial,
    isUploadingPhoto,
    isEditModalOpen,
    setIsEditModalOpen,
    initialFormData,
    handlePhotoChange,
    handleSaveProfile,
    handleLogout,
    toggleLanguage,
  } = useAccountData();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* 1. HEADER PROFIL GRADIENT */}
      <AccountHeader
        isStaff={isStaff}
        fullName={coachData.fullName}
        ssbName={coachData.ssbName}
        userInitial={userInitial}
        avatarSrc={avatarSrc}
        isUploadingPhoto={isUploadingPhoto}
        onBack={() => router.push("/pelatih/dashboard")}
        onPhotoChange={handlePhotoChange}
      />

      {/* 2. KONTEN MODULAR KARTU */}
      <div className="p-5 max-w-md mx-auto w-full space-y-5">
        {/* KARTU 1: DATA KARIR (PELATIH ONLY) */}
        {!isStaff && <CareerCard coachData={coachData} />}

        {/* KARTU 2: BIODATA DAN DATA DIRI */}
        <BiodataCard
          coachData={coachData}
          onEdit={() => setIsEditModalOpen(true)}
        />

        {/* KARTU 3: KONTAK DAN ALAMAT */}
        <ContactCard
          isStaff={isStaff}
          coachData={coachData}
          onEdit={() => setIsEditModalOpen(true)}
        />

        {/* 3. PENGATURAN & KELUAR */}
        <AccountSettings
          onToggleLanguage={toggleLanguage}
          onLogout={handleLogout}
        />
      </div>

      {/* 4. MODAL EDIT PROFIL */}
      <EditCoachProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialData={initialFormData}
        onSave={handleSaveProfile}
        isStaff={isStaff}
      />
    </div>
  );
}
