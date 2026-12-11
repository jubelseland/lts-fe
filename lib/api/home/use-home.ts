"use client";

import { useQuery } from "@tanstack/react-query";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { homeService } from "./home.service";
import type { AnnouncementListParams } from "./home.schemas";

export const homeQueryKeys = {
  all: ["home"] as const,
  profile: ["home", "ssb-profile"] as const,
  adminContacts: ["home", "admin-contacts"] as const,
  banners: ["home", "banners"] as const,
  bannerDetail: (id: string) => ["home", "banner", id] as const,
  announcements: (params: AnnouncementListParams = {}) =>
    ["home", "announcements", params] as const,
  announcementDetail: (id: string) => ["home", "announcement", id] as const,
};

function useHomeAuthEnabled() {
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  return isAuthenticated && Boolean(tokenStore.get());
}

export function useSsbProfile() {
  const enabled = useHomeAuthEnabled();

  return useQuery({
    queryKey: homeQueryKeys.profile,
    queryFn: async () => (await homeService.getSsbProfile()).data ?? null,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminContacts() {
  const enabled = useHomeAuthEnabled();

  return useQuery({
    queryKey: homeQueryKeys.adminContacts,
    queryFn: async () => (await homeService.getAdminContacts()).data ?? [],
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useHomeBanners() {
  const enabled = useHomeAuthEnabled();

  return useQuery({
    queryKey: homeQueryKeys.banners,
    queryFn: async () => (await homeService.listBanners()).data,
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useHomeBannerDetail(id?: string | null) {
  const enabled = useHomeAuthEnabled() && Boolean(id);

  return useQuery({
    queryKey: homeQueryKeys.bannerDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await homeService.getBannerDetail(id);
      return response.data ?? null;
    },
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useAnnouncements(params: AnnouncementListParams = {}) {
  const enabled = useHomeAuthEnabled();

  return useQuery({
    queryKey: homeQueryKeys.announcements(params),
    queryFn: () => homeService.listAnnouncements(params),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useAnnouncementDetail(id?: string | null) {
  const enabled = useHomeAuthEnabled() && Boolean(id);

  return useQuery({
    queryKey: homeQueryKeys.announcementDetail(id ?? ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await homeService.getAnnouncementDetail(id);
      return response.data ?? null;
    },
    enabled,
    staleTime: 60 * 1000,
  });
}
