"use client";

import { useParams } from "next/navigation";
import { AnnouncementDetailView } from "@/components/features/announcements/announcement-detail-view";

export default function StudentAnnouncementDetailPage() {
  const params = useParams<{ id?: string }>();
  return <AnnouncementDetailView announcementId={params?.id} />;
}
