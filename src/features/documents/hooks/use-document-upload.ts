"use client";

import { createContext, useContext } from "react";

export type UploadRequest = {
  tenantId: string;
  documentId?: string;
};

interface DocumentUploadContextValue {
  openDocumentUpload: (request: UploadRequest) => void;
}

export const DocumentUploadContext =
  createContext<DocumentUploadContextValue | null>(null);

export function useDocumentUpload() {
  const context = useContext(DocumentUploadContext);
  if (!context) {
    throw new Error(
      "useDocumentUpload must be used within a DocumentUploadProvider",
    );
  }
  return context.openDocumentUpload;
}
