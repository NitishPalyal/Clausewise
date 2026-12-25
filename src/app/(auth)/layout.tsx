import { SearchCode } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[0.9fr_1.1fr]">
      <section className="relative hidden overflow-hidden border-r border-border/20 bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md bg-paper text-ink">
            <SearchCode className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-[-0.015em]">
            ClauseWise
          </span>
        </div>
        <div className="max-w-md">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-brass">
            The source matters
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.12] tracking-[-0.03em]">
            When the answer is important, show where it came from.
          </h1>
          <p className="mt-5 text-sm leading-6 text-paper/70">
            Ask questions about your organization&apos;s documents and review
            citations traced back to their exact source sections.
          </p>
        </div>
        <div className="flex items-center gap-3 border-t border-paper/10 pt-5 text-xs text-paper/50">
          <span>Built for manufacturing quality and compliance teams.</span>
        </div>
      </section>
      <section className="flex items-center justify-center bg-background px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <SearchCode className="size-4" aria-hidden="true" />
            </span>
            <span className="font-semibold tracking-[-0.015em] text-foreground">
              ClauseWise
            </span>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
