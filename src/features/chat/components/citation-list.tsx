import { BookOpen } from "lucide-react";
import type { Citation } from "@/types/chat-types";

interface CitationListProps {
  citations: Citation[];
}

function getPageLabel(citation: Citation) {
  const { pageStart, pageEnd } = citation;
  if (pageStart === null && pageEnd === null) return "Page not specified";
  if (pageStart === null) return `Through page ${pageEnd}`;
  if (pageEnd === null || pageStart === pageEnd) return `Page ${pageStart}`;
  return `Pages ${pageStart}–${pageEnd}`;
}

export function CitationList({ citations }: CitationListProps) {
  if (citations.length === 0) return null;

  return (
    <section
      className="mt-6 w-full border-t border-border pt-4"
      aria-label="Citations"
    >
      <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        <BookOpen className="size-3 text-brass" aria-hidden="true" />
        Sources ({citations.length})
      </h3>
      <ol className="mt-3 space-y-2">
        {citations.map((citation) => (
          <li
            key={`${citation.marker}-${citation.documentTitle}-${citation.versionNumber}-${citation.sectionPath}`}
            className="flex items-start gap-3 rounded-r-md border border-border/80 border-l-2 border-l-brand-amber bg-card px-3.5 py-2.5"
          >
            <span className="mt-0.5 shrink-0 rounded border border-citation-border bg-citation-bg px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-brass">
              {citation.marker}
            </span>
            <div className="min-w-0 flex-1 space-y-1 text-xs leading-5 text-muted-foreground">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className="text-[13px] font-medium text-foreground">
                  {citation.documentTitle}
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">
                  v{citation.versionNumber}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11.5px]">
                <p>
                  <span className="font-medium text-foreground/75">
                    Section:
                  </span>{" "}
                  {citation.sectionPath || "Not specified"}
                </p>
                <p>
                  <span className="font-medium text-foreground/75">
                    Location:
                  </span>{" "}
                  {getPageLabel(citation)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
