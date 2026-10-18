import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  studentDocumentsService,
  type StudentDocumentUploadInput,
} from "./student-documents.service";

export const studentDocumentQueryKeys = {
  all: ["student-documents"] as const,
  documents: ["student-documents", "documents"] as const,
  types: ["student-documents", "types"] as const,
  detail: (documentId: string) => ["student-documents", "detail", documentId] as const,
};

export function useStudentDocuments() {
  return useQuery({
    queryKey: studentDocumentQueryKeys.documents,
    queryFn: async () => {
      const response = await studentDocumentsService.list();
      return response.data;
    },
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useStudentDocumentTypes() {
  return useQuery({
    queryKey: studentDocumentQueryKeys.types,
    queryFn: async () => {
      const response = await studentDocumentsService.listTypes();
      return response.data;
    },
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useStudentDocumentDetail(documentId?: string | null) {
  return useQuery({
    queryKey: documentId
      ? studentDocumentQueryKeys.detail(documentId)
      : ["student-documents", "detail", "empty"],
    queryFn: async () => {
      if (!documentId) return null;
      const response = await studentDocumentsService.getById(documentId);
      return response.data;
    },
    enabled: Boolean(documentId),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useUploadStudentDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: StudentDocumentUploadInput) => studentDocumentsService.upload(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentDocumentQueryKeys.all });
    },
  });
}

export function useDownloadStudentDocument() {
  return useMutation({
    mutationFn: (input: {
      documentId: string;
      originalName?: string | null;
      mimeType?: string | null;
    }) => studentDocumentsService.download(input.documentId, input.originalName, input.mimeType),
  });
}
