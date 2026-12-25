import Link from "next/link";
import { SearchCode } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-paper">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-[-0.015em] text-ink"
        >
          <span className="flex size-6 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <SearchCode className="size-3.5" aria-hidden="true" />
          </span>
          ClauseWise
        </Link>
        <p>Built for quality teams who need to be right the first time.</p>
        <p className="font-mono text-xs tabular-nums">
          © {new Date().getFullYear()} ClauseWise
        </p>
      </div>
    </footer>
  );
}
