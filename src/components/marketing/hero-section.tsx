"use client";

import {
  ArrowRight,
  Check,
  FileCheck2,
  FileText,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section
      className="border-b border-border bg-paper"
      aria-labelledby="hero-heading"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 lg:grid-cols-[1fr_1.05fr] lg:px-8 lg:py-24">
        <div className="max-w-xl">
          <p className="mb-5 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
            <span className="size-1.5 rounded-full bg-verified" />
            Document search for manufacturing quality teams
          </p>
          <h1
            id="hero-heading"
            className="max-w-lg text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[54px]"
          >
            Ask your SOPs a question. Get the exact clause.
          </h1>
          <p className="mt-6 max-w-lg text-[17px] leading-7 text-muted-foreground">
            ClauseWise searches your SOPs, audit reports, compliance checklists,
            and vendor certificates, then shows you exactly where the answer
            came from.
          </p>
          <div className="mt-8">
            <Button
              render={<Link href="/sign-up" />}
              nativeButton={false}
              size="lg"
              className="h-11 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Start free <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            No credit card. Start with the documents you already use.
          </p>
        </div>

        <div
          className="relative mx-auto w-full max-w-[38rem] lg:ml-auto"
          role="img"
          aria-label="ClauseWise document search preview showing an answer with its verified source"
        >
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
                  <FileCheck2 className="size-3.5" />
                </span>
                <span className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">
                  ClauseWise
                </span>
              </div>
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-verified">
                <ShieldCheck className="size-3.5" />
                Workspace isolated
              </span>
            </div>

            <div className="grid sm:grid-cols-[0.8fr_1.2fr]">
              <div className="border-b border-border bg-sidebar/60 p-4 sm:border-r sm:border-b-0">
                <p className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  Documents
                </p>
                <div className="space-y-3">
                  {[
                    ["SOP-014", "Equipment cleaning"],
                    ["WI-008", "Line inspection"],
                    ["QA-021", "Audit checklist"],
                  ].map(([code, name]) => (
                    <div key={code} className="flex items-start gap-2.5">
                      <FileText className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium text-foreground">
                          {code}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {name}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2">
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-xs text-foreground/80">
                    How often should the equipment be cleaned?
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-verified">
                    <Check className="size-3.5" />
                    Source verified
                  </div>
                  <p className="text-[13px] leading-6 text-foreground">
                    Clean equipment after each production run and before
                    switching product lines.
                    <sup className="ml-1 inline-flex rounded border border-citation-border bg-citation-bg px-1 py-px align-super font-mono text-[9px] font-semibold leading-none text-brass">
                      [1]
                    </sup>
                  </p>
                  <div className="rounded-r-md border border-border border-l-2 border-l-brand-amber bg-citation-bg/60 px-3 py-2">
                    <p className="text-[11px] font-medium text-foreground">
                      SOP-014 · Section 4.2
                    </p>
                    <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                      Equipment cleaning procedure · Page 6
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
