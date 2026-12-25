import Link from "next/link";
import { SearchCode, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="ClauseWise home"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <SearchCode className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
            ClauseWise
          </span>
        </Link>
        <nav
          className="hidden items-center gap-8 text-sm text-muted-foreground md:flex"
          aria-label="Main navigation"
        >
          <a href="#how-it-works" className="transition-colors hover:text-ink">
            How it works
          </a>
          <a href="#who-its-for" className="transition-colors hover:text-ink">
            Who it&apos;s for
          </a>
          <a href="#pricing" className="transition-colors hover:text-ink">
            Pricing
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Button
            render={<Link href="/sign-in" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="hidden h-9 rounded-md px-3 text-sm text-ink/80 hover:text-ink sm:inline-flex"
          >
            Sign in
          </Button>
          <Button
            render={<Link href="/sign-up" />}
            nativeButton={false}
            size="sm"
            className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Start free <ArrowUpRight className="ml-1 size-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
