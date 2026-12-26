"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DocumentType } from "@/generated/prisma/enums";
import {
  fetchApiResponse,
  getUserFacingErrorMessage,
} from "@/lib/api-response";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: "VENDOR_CERTIFICATE", label: "Vendor certificate" },
  { value: "AUDIT_REPORT", label: "Audit report" },
  { value: "COMPLIANCE_CHECKLIST", label: "Compliance checklist" },
];

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

export function DocumentUploadDialog({
  tenantId,
  documentId,
  mode,
  open,
  onClose,
}: {
  tenantId: string;
  documentId?: string;
  mode: "new" | "version";
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isNewDocument = mode === "new";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      setErrorMessage("Choose a PDF or DOCX file to continue.");
      return;
    }
    if (isNewDocument && !String(formData.get("title") ?? "").trim()) {
      setErrorMessage("Enter a name for this document.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage("The selected file must be 50 MB or smaller.");
      return;
    }

    formData.set("tenantId", tenantId);
    if (isNewDocument) {
      formData.set("title", String(formData.get("title") ?? "").trim());
      formData.set("type", String(formData.get("type") ?? ""));
    } else if (documentId) {
      formData.set("documentId", documentId);
    } else {
      setErrorMessage("Document details are missing. Reload and try again.");
      return;
    }

    setIsUploading(true);
    try {
      await fetchApiResponse(
        isNewDocument
          ? "/api/documents/uploadNew"
          : "/api/documents/uploadNewVersion",
        { method: "POST", body: formData },
        "We couldn't upload this document.",
      );

      form.reset();
      onClose();
      router.refresh();
    } catch (error) {
      setErrorMessage(
        getUserFacingErrorMessage(
          error,
          "We couldn't upload this document. Please try again.",
        ),
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isUploading) {
          if (nextOpen) setErrorMessage("");
          else onClose();
        }
      }}
    >
      <DialogContent className="rounded-lg sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold tracking-[-0.015em]">
            {isNewDocument ? "Upload a document" : "Upload a new version"}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            Upload a PDF or DOCX file up to 50 MB. ClauseWise will process it
            after upload.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 pt-1" onSubmit={handleSubmit}>
          {isNewDocument && (
            <>
              <label className="block space-y-1.5 text-xs font-medium text-foreground">
                Document name
                <Input
                  name="title"
                  placeholder="e.g. Annual safety audit"
                  maxLength={200}
                  required
                  className="h-9 rounded-md"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-foreground">
                Document type
                <select
                  name="type"
                  defaultValue="AUDIT_REPORT"
                  required
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label className="block space-y-1.5 text-xs font-medium text-foreground">
            File
            <Input
              name="file"
              type="file"
              accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              required
              className="h-10 rounded-md pt-1.5 text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground"
            />
            <span className="block text-xs font-normal text-muted-foreground">
              PDF or DOCX, maximum 50 MB.
            </span>
          </label>
          {errorMessage && (
            <p
              role="alert"
              className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={onClose}
              className="rounded-md"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isUploading}
              className="rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isUploading ? "Uploading..." : "Start upload"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
