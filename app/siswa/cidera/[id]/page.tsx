import { StudentInjuryDetailView } from "./student-injury-detail-view";

export default async function StudentInjuryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <StudentInjuryDetailView injuryId={id} />;
}
