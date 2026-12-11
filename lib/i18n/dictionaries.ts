import { commonDict } from "./dictionaries/common";
import { authDict } from "./dictionaries/auth";
import { subscriptionDict } from "./dictionaries/subscription";

import { dashboardDict } from "./dictionaries/student/dashboard";
import { profileDict } from "./dictionaries/student/profile";
import { studentNotifikasiDict } from "./dictionaries/student/notifikasi";
import { studentTimDict } from "./dictionaries/student/tim";
import { studentMerchDict } from "./dictionaries/student/merchandise";
import { studentKelasDict } from "./dictionaries/student/kelas";
import { studentIzinDict } from "./dictionaries/student/izin";
import { studentCideraDict } from "./dictionaries/student/cidera";
import { studentSppDict } from "./dictionaries/student/pembayaran";
import { studentRaportDict } from "./dictionaries/student/raport";
import { studentJadwalDict } from "./dictionaries/student/jadwal";
import { studentTurnamenDict } from "./dictionaries/student/turnamen";
import { studentAbsensiDict } from "./dictionaries/student/absensi";

import { coachDashboardDict } from "./dictionaries/coach/dashboard";
import { coachProfileDict } from "./dictionaries/coach/profile";
import { coachCederaDict } from "./dictionaries/coach/cedera";
import { coachAbsensiDict } from "./dictionaries/coach/absensi";
import { coachKelasDict } from "./dictionaries/coach/kelas";
import { coachIzinDict } from "./dictionaries/coach/izin";
import { coachJadwalDict } from "./dictionaries/coach/jadwal";
import { coachNotifikasiDict } from "./dictionaries/coach/notifikasi";

export const dictionaries = {
  id: {
    ...commonDict.id,
    ...authDict.id,
    ...subscriptionDict.id,
    
    ...dashboardDict.id,
    ...profileDict.id,
    ...studentNotifikasiDict.id,
    ...studentTimDict.id,
    ...studentMerchDict.id,
    ...studentKelasDict.id,
    ...studentIzinDict.id,
    ...studentCideraDict.id,
    ...studentSppDict.id,
    ...studentRaportDict.id,
    ...studentJadwalDict.id,
    ...studentTurnamenDict.id,
    ...studentAbsensiDict.id,
    
    ...coachDashboardDict.id,
    ...coachProfileDict.id,
    ...coachCederaDict.id,
    ...coachAbsensiDict.id,
    ...coachKelasDict.id,
    ...coachIzinDict.id,
    ...coachJadwalDict.id,
    ...coachNotifikasiDict.id,
  },
  en: {
    ...commonDict.en,
    ...authDict.en,
    ...subscriptionDict.en,
    
    ...dashboardDict.en,
    ...profileDict.en,
    ...studentNotifikasiDict.en,
    ...studentTimDict.en,
    ...studentMerchDict.en,
    ...studentKelasDict.en,
    ...studentIzinDict.en,
    ...studentCideraDict.en,
    ...studentSppDict.en,
    ...studentRaportDict.en,
    ...studentJadwalDict.en,
    ...studentTurnamenDict.en,
    ...studentAbsensiDict.en,
    
    ...coachDashboardDict.en,
    ...coachProfileDict.en,
    ...coachCederaDict.en,
    ...coachAbsensiDict.en,
    ...coachKelasDict.en,
    ...coachIzinDict.en,
    ...coachJadwalDict.en,
    ...coachNotifikasiDict.en,
  }
};

export type LanguageCode = 'id' | 'en';
export type DictionaryKey = keyof typeof dictionaries['id'];

// force reload

// force reload 2

// force reload 3
