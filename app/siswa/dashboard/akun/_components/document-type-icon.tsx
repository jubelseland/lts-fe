import { Cake, FileText, Globe2, IdCard, UsersRound } from "lucide-react";

interface DocumentTypeIconProps {
  code: string;
  className?: string;
}

export function DocumentTypeIcon({ code, className = "size-5" }: DocumentTypeIconProps) {
  if (code === "family_card") return <UsersRound className={className} aria-hidden="true" />;
  if (code === "birth_certificate" || code === "foreign_birth_certificate") {
    return <Cake className={className} aria-hidden="true" />;
  }
  if (code === "passport") return <Globe2 className={className} aria-hidden="true" />;
  if (code.includes("identity") || code.includes("national_id")) {
    return <IdCard className={className} aria-hidden="true" />;
  }
  return <FileText className={className} aria-hidden="true" />;
}
