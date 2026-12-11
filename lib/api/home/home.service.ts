import { fetchApi } from "@/lib/api/core/api";
import {
  adminContactsResponseSchema,
  announcementDetailResponseSchema,
  announcementListParamsSchema,
  announcementListResponseSchema,
  homeBannerDetailResponseSchema,
  homeBannerResponseSchema,
  ssbProfileResponseSchema,
  type AnnouncementListParams,
} from "./home.schemas";

function announcementListPath(params: AnnouncementListParams = {}) {
  const parsed = announcementListParamsSchema.parse(params);
  const search = new URLSearchParams();

  search.set("per_page", String(parsed.per_page ?? 15));
  if (parsed.page !== undefined) {
    search.set("page", String(parsed.page));
  }

  return `/pwa/announcements?${search.toString()}`;
}

export const homeService = {
  getSsbProfile: async () => {
    const raw = await fetchApi<unknown>("/pwa/ssb-profile", {
      method: "GET",
      requireAuth: true,
    });

    return ssbProfileResponseSchema.parse(raw);
  },

  getAdminContacts: async () => {
    const raw = await fetchApi<unknown>("/pwa/admin-contacts", {
      method: "GET",
      requireAuth: true,
    });

    return adminContactsResponseSchema.parse(raw);
  },

  listBanners: async () => {
    const raw = await fetchApi<unknown>("/pwa/home/banners", {
      method: "GET",
      requireAuth: true,
    });

    return homeBannerResponseSchema.parse(raw);
  },

  getBannerDetail: async (bannerId: string) => {
    const raw = await fetchApi<unknown>(
      `/pwa/home/banners/${encodeURIComponent(bannerId)}`,
      {
        method: "GET",
        requireAuth: true,
      },
    );

    return homeBannerDetailResponseSchema.parse(raw);
  },

  listAnnouncements: async (params: AnnouncementListParams = {}) => {
    const raw = await fetchApi<unknown>(announcementListPath(params), {
      method: "GET",
      requireAuth: true,
    });

    return announcementListResponseSchema.parse(raw);
  },

  getAnnouncementDetail: async (announcementId: string) => {
    const raw = await fetchApi<unknown>(
      `/pwa/announcements/${encodeURIComponent(announcementId)}`,
      {
        method: "GET",
        requireAuth: true,
      },
    );

    return announcementDetailResponseSchema.parse(raw);
  },
};
