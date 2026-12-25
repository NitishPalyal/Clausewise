"use client";

import { FileSearch } from "lucide-react";

export function EmptyState() {
  return (
    <section
      className="flex h-full flex-col items-center justify-center px-6 py-16 text-center"
      aria-label="Get started"
    >
      <div
        className="mb-6 flex size-11 items-center justify-center rounded-lg border border-border bg-card text-primary"
        aria-hidden="true"
      >
        <FileSearch className="size-5" />
      </div>

      <p className="mb-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-brass">
        Compliance search
      </p>

      <h2 className="max-w-md text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[26px]">
        Ask about your compliance documents
      </h2>

      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        Search your SOPs, audit reports, compliance checklists, and vendor
        certificates. Get the exact clause — with the document, section, and
        page number.
      </p>

      <div className="mt-8 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px w-8 bg-border" aria-hidden="true" />
        <span>Every answer traces back to a verified source</span>
        <span className="h-px w-8 bg-border" aria-hidden="true" />
      </div>
    </section>
  );
}
