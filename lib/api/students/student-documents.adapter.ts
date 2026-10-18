import type { LanguageCode } from "@/lib/i18n/dictionaries";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import type { StudentDocument, StudentDocumentType } from "./student-documents.schemas";

export interface StudentDocumentTypeView {
  code: string;
  label: string;
  isUploaded: boolean;
  documentId: string | null;
  identifiers: string[];
}

export interface StudentDocumentView {
  id: string;
  typeCode: string | null;
  typeLabel: string | null;
}

export interface StudentDocumentDetailView {
  id: string;
  label: string;
  typeCode: string | null;
  filePath: string | null;
  originalName: string | null;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

const DOCUMENT_TYPE_CODE_ALIASES: Record<string, string> = {
  "kartu keluarga": "family_card",
  "family card": "family_card",
  kk: "family_card",
  "akta kelahiran": "birth_certificate",
  "birth certificate": "foreign_birth_certificate",
  passport: "passport",
};

function humanizeDocumentCode(code: string) {
  return code
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value?.trim())))];
}

export function toStudentDocumentTypeView(
  documentType: StudentDocumentType,
  lang: LanguageCode,
): StudentDocumentTypeView {
  const labels = documentType.document_type_labels;
  const label = (lang === "en" ? labels?.en : labels?.id)
    || documentType.document_type
    || humanizeDocumentCode(documentType.document_type_code);

  return {
    code: documentType.document_type_code,
    label,
    isUploaded: documentType.is_uploaded,
    documentId: documentType.document_id == null ? null : String(documentType.document_id),
    identifiers: uniqueNonEmpty([
      documentType.document_type_code,
      documentType.document_type,
      documentType.document_type_labels?.id,
      documentType.document_type_labels?.en,
    ]),
  };
}

export function toStudentDocumentTypeViews(
  documentTypes: StudentDocumentType[],
  lang: LanguageCode,
) {
  return documentTypes.map((documentType) => toStudentDocumentTypeView(documentType, lang));
}

export function toStudentDocumentViews(documents: StudentDocument[]): StudentDocumentView[] {
  return documents.map((document) => ({
    id: String(document.id),
    typeCode: document.document_type_code ?? inferDocumentTypeCode(document.document_type),
    typeLabel: document.document_type ?? null,
  }));
}

export function toStudentDocumentDetailView(
  document: StudentDocument,
  lang: LanguageCode,
): StudentDocumentDetailView {
  const labels = document.document_type_labels;
  const label = (lang === "en" ? labels?.en : labels?.id)
    || document.document_type
    || (document.document_type_code ? humanizeDocumentCode(document.document_type_code) : "Document");

  return {
    id: String(document.id),
    label,
    typeCode: document.document_type_code ?? inferDocumentTypeCode(document.document_type),
    filePath: toPwaMediaUrl(document.file_path) || null,
    originalName: document.original_name ?? null,
    mimeType: document.mime_type ?? null,
    fileSize: document.file_size ?? null,
    createdAt: document.created_at ?? null,
    updatedAt: document.updated_at ?? null,
  };
}

function normalizeIdentifier(value: string) {
  return value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

function inferDocumentTypeCode(value: string | null | undefined) {
  if (!value) return null;

  return DOCUMENT_TYPE_CODE_ALIASES[normalizeIdentifier(value)] ?? null;
}

function documentMatchesType(document: StudentDocumentView, documentType: StudentDocumentTypeView) {
  const documentIdentifiers = [document.typeCode, document.typeLabel]
    .filter((value): value is string => Boolean(value))
    .map(normalizeIdentifier);
  const typeIdentifiers = documentType.identifiers.map(normalizeIdentifier);

  return documentIdentifiers.some((documentIdentifier) => typeIdentifiers.includes(documentIdentifier));
}

export function mergeStudentDocumentTypeViews(
  documentTypes: StudentDocumentTypeView[],
  documents: StudentDocumentView[],
) {
  return documentTypes.map((documentType) => {
    const uploadedDocument = documents.find((document) => documentMatchesType(document, documentType));

    return {
      ...documentType,
      isUploaded: documentType.isUploaded || Boolean(uploadedDocument),
      documentId: documentType.documentId ?? uploadedDocument?.id ?? null,
    };
  });
}
