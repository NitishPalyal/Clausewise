"use client";

import { useEffect, useState } from "react";
import { Download, Eye, FileText, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  getDocumentDownloadUrl,
  getDocumentPreviewUrl,
  getDocxPreviewText,
} from "@/features/documents/api/document-view.api";
import { getUserFacingErrorMessage } from "@/lib/api-response";
import type { DocumentPreviewVersion } from "@/types/document-types";

export function DocumentPreview({
  documentId,
  documentTitle,
  versions,
}: {
  documentId: string;
  documentTitle: string;
  versions: DocumentPreviewVersion[];
}) {
  const initialVersion =
    versions.find((version) => version.isCurrent) ?? versions[0] ?? null;
  const [selectedVersionId, setSelectedVersionId] = useState(
    initialVersion?.id ?? "",
  );
  const [previewText, setPreviewText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const selectedVersion =
    versions.find((version) => version.id === selectedVersionId) ??
    initialVersion;

  useEffect(() => {
    if (!selectedVersion || selectedVersion.fileType !== "docx") {
      return;
    }

    const controller = new AbortController();
    const versionId = selectedVersion.id;

    async function loadPreview() {
      setPreviewText("");
      setErrorMessage("");
      setIsLoading(true);

      try {
        const text = await getDocxPreviewText(
          documentId,
          versionId,
          controller.signal,
        );
        setPreviewText(text);
      } catch (error: unknown) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          getUserFacingErrorMessage(
            error,
            "We couldn't load this document preview. Please try again.",
          ),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadPreview();

    return () => {
      controller.abort();
      setPreviewText("");
      setErrorMessage("");
      setIsLoading(false);
    };
  }, [documentId, selectedVersion?.fileType, selectedVersion?.id, retryCount]);

  if (!selectedVersion) {
    return (
      <section className="rounded-lg border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
        No document version is available to preview.
      </section>
    );
  }

  const previewUrl = getDocumentPreviewUrl(documentId, selectedVersion.id);
  const downloadUrl = getDocumentDownloadUrl(documentId, selectedVersion.id);

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
            <Eye className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
              Document preview
            </h2>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {documentTitle} · v{selectedVersion.versionNumber}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {versions.length > 1 && (
            <label className="sr-only" htmlFor="document-preview-version">
              Choose a version to preview
            </label>
          )}
          {versions.length > 1 && (
            <select
              id="document-preview-version"
              value={selectedVersion.id}
              onChange={(event) => setSelectedVersionId(event.target.value)}
              className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  Version {version.versionNumber}
                  {version.isCurrent ? " (current)" : ""}
                </option>
              ))}
            </select>
          )}
          {selectedVersion.fileType && (
            <a
              href={downloadUrl}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "h-8 gap-1.5 rounded-md bg-card text-xs",
              })}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download
            </a>
          )}
        </div>
      </div>

      {selectedVersion.fileType === "pdf" ? (
        <iframe
          key={selectedVersion.id}
          title={`${documentTitle}, version ${selectedVersion.versionNumber}`}
          src={previewUrl}
          className="h-[70vh] min-h-[28rem] w-full bg-muted/25"
        />
      ) : selectedVersion.fileType === "docx" ? (
        <div className="min-h-[28rem] bg-muted/20 p-4 sm:p-8">
          {isLoading ? (
            <p
              role="status"
              className="mx-auto max-w-3xl text-sm text-muted-foreground"
            >
              Loading document text…
            </p>
          ) : errorMessage ? (
            <div className="mx-auto flex max-w-3xl flex-col items-start gap-3">
              <p
                role="alert"
                className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {errorMessage}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 rounded-md"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : previewText.trim() ? (
            <div className="mx-auto max-w-3xl rounded-md border border-border bg-card px-6 py-8 sm:px-10">
              <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words font-sans text-sm leading-[1.75] text-foreground">
                {previewText}
              </pre>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl items-center gap-2.5 text-sm text-muted-foreground">
              <FileText className="size-4" aria-hidden="true" />
              This document does not contain readable text.
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-[24rem] flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">
              Preview is unavailable
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Download this file to view it on your device.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
