import { create } from "zustand";

interface HomeUiState {
  activeBannerIndex: number;
  activeAnnouncementIndex: number;
  setActiveBannerIndex: (index: number) => void;
  setActiveAnnouncementIndex: (index: number) => void;
  nextBanner: (total: number) => void;
  previousBanner: (total: number) => void;
  nextAnnouncement: (total: number) => void;
  previousAnnouncement: (total: number) => void;
  resetBanner: () => void;
  resetAnnouncement: () => void;
}

export const useHomeUiStore = create<HomeUiState>((set) => ({
  activeBannerIndex: 0,
  activeAnnouncementIndex: 0,
  setActiveBannerIndex: (index) => set({ activeBannerIndex: Math.max(0, index) }),
  setActiveAnnouncementIndex: (index) =>
    set({ activeAnnouncementIndex: Math.max(0, index) }),
  nextBanner: (total) =>
    set((state) => ({
      activeBannerIndex: total > 0 ? (state.activeBannerIndex + 1) % total : 0,
    })),
  previousBanner: (total) =>
    set((state) => ({
      activeBannerIndex:
        total > 0 ? (state.activeBannerIndex - 1 + total) % total : 0,
    })),
  nextAnnouncement: (total) =>
    set((state) => ({
      activeAnnouncementIndex:
        total > 0 ? (state.activeAnnouncementIndex + 1) % total : 0,
    })),
  previousAnnouncement: (total) =>
    set((state) => ({
      activeAnnouncementIndex:
        total > 0 ? (state.activeAnnouncementIndex - 1 + total) % total : 0,
    })),
  resetBanner: () => set({ activeBannerIndex: 0 }),
  resetAnnouncement: () => set({ activeAnnouncementIndex: 0 }),
}));
