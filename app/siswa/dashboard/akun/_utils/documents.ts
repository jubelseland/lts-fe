import type {
  StudentDocumentTypeView,
  StudentDocumentView,
} from "@/lib/api/students/student-documents.adapter";

export type StudentDocumentRegion = "indonesia" | "international";

const INDONESIAN_DOCUMENT_TYPE_CODES = ["family_card", "birth_certificate"];

export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
export const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;

export function filterDocumentTypesByRegion(
  documentTypes: StudentDocumentTypeView[],
  region: StudentDocumentRegion,
) {
  if (region === "indonesia") {
    return documentTypes.filter((documentType) => INDONESIAN_DOCUMENT_TYPE_CODES.includes(documentType.code));
  }

  // WNA types are server-driven. This keeps the UI compatible with types such as
  // passport, foreign birth certificate, KITAS, or future international documents.
  return documentTypes.filter((documentType) => !INDONESIAN_DOCUMENT_TYPE_CODES.includes(documentType.code));
}

export function inferDocumentRegionFromNationality(value: unknown): StudentDocumentRegion | null {
  const nationality = String(value ?? "").trim().toLowerCase();

  if (!nationality) return null;
  if (nationality === "wni" || nationality.includes("indonesia")) return "indonesia";
  if (nationality === "wna" || nationality.includes("foreign") || nationality.includes("international")) {
    return "international";
  }

  return null;
}

export function inferDocumentRegionFromUploadedTypes(
  documentTypes: StudentDocumentTypeView[],
): StudentDocumentRegion | null {
  const hasIndonesiaDocument = documentTypes.some(
    (documentType) => documentType.isUploaded && INDONESIAN_DOCUMENT_TYPE_CODES.includes(documentType.code),
  );
  const hasInternationalDocument = documentTypes.some(
    (documentType) => documentType.isUploaded && !INDONESIAN_DOCUMENT_TYPE_CODES.includes(documentType.code),
  );

  if (hasIndonesiaDocument === hasInternationalDocument) return null;

  return hasIndonesiaDocument ? "indonesia" : "international";
}

export function inferDocumentRegionFromDocuments(
  documents: StudentDocumentView[],
): StudentDocumentRegion | null {
  const hasIndonesiaDocument = documents.some((document) =>
    INDONESIAN_DOCUMENT_TYPE_CODES.includes(document.typeCode ?? ""),
  );
  const hasInternationalDocument = documents.some((document) => {
    const typeCode = document.typeCode ?? "";
    return Boolean(typeCode) && !INDONESIAN_DOCUMENT_TYPE_CODES.includes(typeCode);
  });

  if (hasIndonesiaDocument === hasInternationalDocument) return null;

  return hasIndonesiaDocument ? "indonesia" : "international";
}

export function isSupportedDocument(file: File) {
  const extension = file.name.toLowerCase().split(".").pop();

  return ["application/pdf", "image/jpeg", "image/png"].includes(file.type)
    || ["pdf", "jpg", "jpeg", "png"].includes(extension ?? "");
}
