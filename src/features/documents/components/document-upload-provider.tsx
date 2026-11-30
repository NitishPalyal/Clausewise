"use client";

import { useState, type ReactNode } from "react";
import { DocumentUploadDialog } from "@/features/documents/components/document-upload-dialog";
import {
  DocumentUploadContext,
  type UploadRequest,
} from "@/features/documents/hooks/use-document-upload";

export function DocumentUploadProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<UploadRequest | null>(null);

  return (
    <DocumentUploadContext.Provider value={{ openDocumentUpload: setRequest }}>
      {children}
      {request && (
        <DocumentUploadDialog
          key={request.documentId ?? "new"}
          tenantId={request.tenantId}
          {...(request.documentId ? { documentId: request.documentId } : {})}
          mode={request.documentId ? "version" : "new"}
          open
          onClose={() => setRequest(null)}
        />
      )}
    </DocumentUploadContext.Provider>
  );
}
