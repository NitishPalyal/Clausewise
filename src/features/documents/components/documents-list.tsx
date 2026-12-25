"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FileText, Search, Upload } from "lucide-react";
import type { DocumentType } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDocumentUpload } from "@/features/documents/hooks/use-document-upload";

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  VENDOR_CERTIFICATE: "Vendor certificate",
  AUDIT_REPORT: "Audit report",
  COMPLIANCE_CHECKLIST: "Compliance checklist",
};

type DocumentListItem = {
  id: string;
  title: string;
  type: DocumentType;
  uploadedAt: string | null;
  versionCount: number;
};

function formatDate(date: string | null) {
  if (!date) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(date));
}

export function DocumentsList({
  tenantId,
  documents,
  storageCleanupWarning,
}: {
  tenantId: string;
  documents: DocumentListItem[];
  storageCleanupWarning: boolean;
}) {
  const openDocumentUpload = useDocumentUpload();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<DocumentType | "ALL">("ALL");
  const [showStorageCleanupWarning, setShowStorageCleanupWarning] = useState(
    storageCleanupWarning,
  );
  const [isStorageCleanupWarningVisible, setIsStorageCleanupWarningVisible] =
    useState(storageCleanupWarning);
  const filteredDocuments = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return documents.filter((document) => {
      const matchesSearch =
        !normalizedSearch ||
        document.title.toLocaleLowerCase().includes(normalizedSearch);
      return (
        matchesSearch && (typeFilter === "ALL" || document.type === typeFilter)
      );
    });
  }, [documents, search, typeFilter]);

  useEffect(() => {
    if (!showStorageCleanupWarning) return;

    window.history.replaceState(window.history.state, "", "/documents");
    const fadeTimeout = window.setTimeout(
      () => setIsStorageCleanupWarningVisible(false),
      6000,
    );
    const removeTimeout = window.setTimeout(
      () => setShowStorageCleanupWarning(false),
      6500,
    );

    return () => {
      window.clearTimeout(fadeTimeout);
      window.clearTimeout(removeTimeout);
    };
  }, [showStorageCleanupWarning]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <section className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Workspace library
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Documents
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Find, review, and maintain the compliance documents shared with your
            organization.
          </p>
        </div>
        <Button
          type="button"
          className="h-9 shrink-0 gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-none hover:bg-primary/90"
          onClick={() => openDocumentUpload({ tenantId })}
        >
          <Upload className="size-4" aria-hidden="true" />
          Upload document
        </Button>
      </section>

      {showStorageCleanupWarning && (
        <p
          role="alert"
          className={`rounded-r-md border border-citation-border border-l-2 border-l-brand-amber bg-citation-bg px-4 py-3 text-sm text-foreground transition-opacity duration-500 ${
            isStorageCleanupWarningVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          The document was deleted, but one or more stored files could not be
          removed. Check the server logs or contact your administrator.
        </p>
      )}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search documents by name"
              aria-label="Search documents by name"
              className="h-9 rounded-md border-input bg-card pl-9 text-sm shadow-none focus-visible:border-primary"
            />
          </div>
          <select
            aria-label="Filter by document type"
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as DocumentType | "ALL")
            }
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="ALL">All document types</option>
            {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            All documents
          </h2>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {filteredDocuments.length}{" "}
            {filteredDocuments.length === 1 ? "document" : "documents"}
          </span>
        </div>

        {filteredDocuments.length ? (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div
              className="hidden grid-cols-[minmax(0,1fr)_180px_140px_90px_48px] items-center gap-4 border-b border-border bg-muted/45 px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground md:grid"
              aria-hidden="true"
            >
              <span>Name</span>
              <span>Type</span>
              <span>Last uploaded</span>
              <span className="text-right">Versions</span>
              <span />
            </div>
            <ul className="divide-y divide-border">
              {filteredDocuments.map((document) => (
                <li key={document.id}>
                  <Link
                    href={`/documents/${document.id}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 md:grid-cols-[minmax(0,1fr)_180px_140px_90px_48px]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary">
                          {document.title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground md:hidden">
                          <span>{DOCUMENT_TYPE_LABELS[document.type]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(document.uploadedAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {document.versionCount}{" "}
                            {document.versionCount === 1
                              ? "version"
                              : "versions"}
                          </span>
                        </span>
                      </span>
                    </span>

                    <span className="hidden md:block">
                      <Badge
                        variant="outline"
                        className="rounded-sm border-border bg-background px-2 py-0.5 text-[11px] font-normal text-foreground/80"
                      >
                        {DOCUMENT_TYPE_LABELS[document.type]}
                      </Badge>
                    </span>

                    <span className="hidden text-xs tabular-nums text-muted-foreground md:block">
                      {formatDate(document.uploadedAt)}
                    </span>

                    <span className="hidden text-right font-mono text-xs tabular-nums text-muted-foreground md:block">
                      {document.versionCount}
                    </span>

                    <span className="flex items-center justify-end text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground">
                      <ChevronRight className="size-4" aria-hidden="true" />
                      <span className="sr-only">View</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="mx-auto flex size-10 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
              <FileText className="size-4" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-foreground">
              {documents.length ? "No matching documents" : "No documents yet"}
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {documents.length
                ? "Try changing your search or document type filter."
                : "Upload a document to make it available to everyone in your organization."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
