"use client";

import { useParams } from "next/navigation";
import { HomeBannerDetailView } from "@/components/features/home/home-banner-detail-view";

export default function CoachBannerDetailPage() {
  const params = useParams<{ id?: string }>();
  return <HomeBannerDetailView bannerId={params?.id} />;
}
