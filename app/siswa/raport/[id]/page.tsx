import { ReportDetailView } from "./report-detail-view";

export default async function StudentReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReportDetailView reportId={id} />;
}
