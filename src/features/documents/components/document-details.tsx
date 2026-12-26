"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileText, Plus, Trash2 } from "lucide-react";

import type { DocumentType } from "@/generated/prisma/enums";
import {
  fetchApiResponse,
  getUserFacingErrorMessage,
} from "@/lib/api-response";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDocumentUpload } from "@/features/documents/hooks/use-document-upload";
import { useSocket } from "@/features/socket/hooks/use-socket";

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  VENDOR_CERTIFICATE: "Vendor certificate",
  AUDIT_REPORT: "Audit report",
  COMPLIANCE_CHECKLIST: "Compliance checklist",
};

type DocumentVersionStatus =
  "pending" | "uploading" | "uploaded" | "failed" | "delayed";

type DocumentVersion = {
  id: string;
  versionNumber: number;
  uploadedAt: string;
  isCurrent: boolean;
  status: DocumentVersionStatus;
};

type DocumentDetailData = {
  id: string;
  title: string;
  type: DocumentType;
  versions: DocumentVersion[];
};

type DocumentJobEvent = {
  documentVersionId: string;
};

type IngestionStage =
  | "downloading"
  | "extracting"
  | "structuring"
  | "chunking"
  | "embedding"
  | "saving";

type IngestionProgress = {
  stage: IngestionStage;
  percentage: number;
  message: string;
};

type DocumentProgressEvent = DocumentJobEvent & {
  progress: unknown;
};

function isIngestionProgress(value: unknown): value is IngestionProgress {
  if (typeof value !== "object" || value === null) return false;

  const progress = value as Record<string, unknown>;

  return (
    [
      "downloading",
      "extracting",
      "structuring",
      "chunking",
      "embedding",
      "saving",
    ].includes(progress.stage as string) &&
    typeof progress.percentage === "number" &&
    Number.isFinite(progress.percentage) &&
    progress.percentage >= 0 &&
    progress.percentage <= 100 &&
    typeof progress.message === "string"
  );
}

const DOCUMENT_STATUS_LABELS: Record<DocumentVersionStatus, string> = {
  pending: "Queued",
  uploading: "Processing",
  uploaded: "Ready",
  failed: "Failed",
  delayed: "Delayed",
};

const DOCUMENT_STATUS_STYLES: Record<
  DocumentVersionStatus,
  { badge: string; dot: string }
> = {
  pending: {
    badge: "border-border bg-muted/60 text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  uploading: {
    badge: "border-primary/30 bg-primary/8 text-primary",
    dot: "bg-primary animate-pulse",
  },
  uploaded: {
    badge: "border-verified/30 bg-verified/10 text-verified",
    dot: "bg-verified",
  },
  failed: {
    badge: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  delayed: {
    badge: "border-citation-border bg-citation-bg text-brass",
    dot: "bg-brass",
  },
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function DocumentDetails({
  tenantId,
  document,
  isManager,
}: {
  tenantId: string;
  document: DocumentDetailData;
  isManager: boolean;
}) {
  const router = useRouter();
  const { socket } = useSocket();
  const openDocumentUpload = useDocumentUpload();

  const [versionStatuses, setVersionStatuses] = useState<
    Partial<Record<string, DocumentVersionStatus>>
  >({});
  const [versionProgress, setVersionProgress] = useState<
    Partial<Record<string, IngestionProgress>>
  >({});

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const versions = document.versions.map((version) => ({
    ...version,
    status: versionStatuses[version.id] ?? version.status,
    progress: versionProgress[version.id],
  }));

  // Listen for document-processing events from the Socket.IO server.
  useEffect(() => {
    if (!socket) return;

    function updateVersionStatus(
      payload: DocumentJobEvent,
      status: DocumentVersionStatus,
    ) {
      if (typeof payload?.documentVersionId !== "string") return;

      setVersionStatuses((currentStatuses) => ({
        ...currentStatuses,
        [payload.documentVersionId]: status,
      }));
    }

    function clearVersionProgress(documentVersionId: string) {
      setVersionProgress((currentProgress) => {
        const updatedProgress = { ...currentProgress };
        delete updatedProgress[documentVersionId];
        return updatedProgress;
      });
    }

    const handleProcessing = (payload: DocumentJobEvent) => {
      if (typeof payload?.documentVersionId !== "string") return;

      clearVersionProgress(payload.documentVersionId);
      updateVersionStatus(payload, "uploading");
    };

    const handleProgress = (payload: DocumentProgressEvent) => {
      const documentVersionId = payload?.documentVersionId;
      const progress = payload?.progress;

      if (
        typeof documentVersionId !== "string" ||
        !isIngestionProgress(progress)
      ) {
        return;
      }

      setVersionStatuses((currentStatuses) => ({
        ...currentStatuses,
        [documentVersionId]: "uploading",
      }));

      setVersionProgress((currentProgress) => ({
        ...currentProgress,
        [documentVersionId]: progress,
      }));
    };

    const handleReady = (payload: DocumentJobEvent) => {
      if (typeof payload?.documentVersionId !== "string") return;

      clearVersionProgress(payload.documentVersionId);
      updateVersionStatus(payload, "uploaded");
    };

    const handleFailed = (payload: DocumentJobEvent) => {
      if (typeof payload?.documentVersionId !== "string") return;

      clearVersionProgress(payload.documentVersionId);
      updateVersionStatus(payload, "failed");
    };

    socket.on("document:processing", handleProcessing);
    socket.on("document:progress", handleProgress);
    socket.on("document:ready", handleReady);
    socket.on("document:failed", handleFailed);

    return () => {
      socket.off("document:processing", handleProcessing);
      socket.off("document:progress", handleProgress);
      socket.off("document:ready", handleReady);
      socket.off("document:failed", handleFailed);
    };
  }, [socket]);

  async function handleDelete() {
    setErrorMessage("");
    setIsDeleting(true);

    try {
      const result = await fetchApiResponse<{ documentId: string }>(
        "/api/documents/delete",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tenantId, documentId: document.id }),
        },
        "We couldn't delete this document.",
      );

      setIsDeleteDialogOpen(false);
      router.replace(
        result.warning
          ? "/documents?notice=storage-cleanup-failed"
          : "/documents",
      );
      router.refresh();
    } catch (error) {
      setErrorMessage(
        getUserFacingErrorMessage(
          error,
          "We couldn't delete this document. Please try again.",
        ),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <Link
        href="/documents"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to documents
      </Link>

      <section className="border-b border-border pb-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
              <FileText className="size-5" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="break-words text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl">
                  {document.title}
                </h1>

                <Badge
                  variant="outline"
                  className="rounded-sm border-border bg-card px-2 py-0.5 text-[11px] font-normal text-foreground/80"
                >
                  {DOCUMENT_TYPE_LABELS[document.type]}
                </Badge>
              </div>

              <p className="mt-1.5 text-xs text-muted-foreground">
                First uploaded{" "}
                {versions.length
                  ? formatDate(
                      versions.reduce((first, version) =>
                        version.versionNumber < first.versionNumber
                          ? version
                          : first,
                      ).uploadedAt,
                    )
                  : "Not available"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              className="h-9 gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-none hover:bg-primary/90"
              onClick={() =>
                openDocumentUpload({
                  tenantId,
                  documentId: document.id,
                })
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Upload new version
            </Button>

            {isManager && (
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-2 rounded-md border-destructive/30 px-3.5 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={isDeleting}
                onClick={() => {
                  setErrorMessage("");
                  setIsDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete document
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3.5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.015em] text-foreground">
              Version history
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Every uploaded version and its indexing status is recorded here.
            </p>
          </div>

          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {versions.length} {versions.length === 1 ? "version" : "versions"}
          </span>
        </div>

        {versions.length ? (
          <ol className="overflow-hidden rounded-lg border border-border bg-card">
            {versions.map((version) => {
              const statusStyle = DOCUMENT_STATUS_STYLES[version.status];

              return (
                <li
                  key={version.id}
                  className="flex flex-col gap-3 border-b border-border px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 flex h-7 min-w-9 shrink-0 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[11px] font-semibold text-foreground">
                      v{version.versionNumber}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          Version {version.versionNumber}
                        </p>
                        {version.isCurrent && (
                          <span className="rounded-sm border border-verified/35 bg-verified/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-verified">
                            Current
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Uploaded {formatDate(version.uploadedAt)}
                      </p>

                      {version.progress && (
                        <div className="mt-3 w-full max-w-sm space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                            <span>{version.progress.message}</span>
                            <span className="shrink-0 font-mono tabular-nums">
                              {version.progress.percentage}%
                            </span>
                          </div>

                          <div
                            role="progressbar"
                            aria-label={`Processing version ${version.versionNumber}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={version.progress.percentage}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
                          >
                            <div
                              className="h-full rounded-full bg-primary transition-[width] duration-300"
                              style={{
                                width: `${version.progress.percentage}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${statusStyle.badge}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${statusStyle.dot}`}
                        aria-hidden="true"
                      />
                      {DOCUMENT_STATUS_LABELS[version.status]}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
            No versions are available for this document yet.
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </p>
        )}
      </section>

      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeleting) {
            setIsDeleteDialogOpen(open);
            if (!open) setErrorMessage("");
          }
        }}
      >
        <DialogContent
          showCloseButton={!isDeleting}
          aria-describedby="delete-document-description"
          className="rounded-lg sm:max-w-md"
        >
          <DialogHeader>
            <span className="mb-1 flex size-9 items-center justify-center rounded-md border border-destructive/25 bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <DialogTitle className="text-base font-semibold tracking-[-0.015em]">
              Delete this document?
            </DialogTitle>
            <DialogDescription id="delete-document-description" className="text-sm leading-relaxed">
              <span className="font-medium text-foreground">
                {document.title}
              </span>{" "}
              and all {versions.length === 1 ? "its version" : "its versions"}{" "}
              will be permanently deleted. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {errorMessage && (
            <p
              role="alert"
              className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setIsDeleteDialogOpen(false)}
              className="rounded-md"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
              className="gap-2 rounded-md"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {isDeleting ? "Deleting document..." : "Delete permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
