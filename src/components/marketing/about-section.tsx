import {
  BadgeCheck,
  ClipboardCheck,
  Factory,
  FileCheck2,
  LockKeyhole,
  Search,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PEOPLE: [string, string, LucideIcon][] = [
  [
    "Quality Manager",
    "Pull the right clause into the room before the audit conversation moves on.",
    ClipboardCheck,
  ],
  [
    "Compliance Officer",
    "Track what each checklist and certificate actually requires, without a second spreadsheet.",
    BadgeCheck,
  ],
  [
    "Plant Manager",
    "Get a direct answer about a process without waiting for someone to find the binder.",
    Factory,
  ],
  [
    "Auditor",
    "Trace an answer back to the source document and section in one click.",
    Search,
  ],
] as const;
const COMPARISON: [string, string, string, string][] = [
  [
    "Finds the right clause",
    "Slow, easy to miss",
    "Confident-sounding, no source",
    "Cited to the exact section, every time",
  ],
  [
    "Knows your documents",
    "Only if you remember where",
    "No — paste them in each time",
    "Ingests all your SOPs and audits once",
  ],
  [
    "Tracks certificate expiry",
    "A separate spreadsheet",
    "No",
    "Built-in expiry flags",
  ],
  [
    "Data stays private",
    "Yes",
    "Sent to a third-party model",
    "Isolated per organization",
  ],
] as const;

const WORKFLOW: [LucideIcon, string, string][] = [
  [
    Upload,
    "Upload",
    "Bring in SOPs, audit reports, checklists, and vendor certificates.",
  ],
  [
    Search,
    "Ask",
    "Use plain language. Ask about a machine, a finding, or an expiry date.",
  ],
  [
    FileCheck2,
    "Get a cited answer",
    "See the answer alongside the exact document section it came from.",
  ],
];

const BENEFITS: [LucideIcon, string][] = [
  [
    LockKeyhole,
    "Your organization’s documents are never visible to another organization.",
  ],
  [BadgeCheck, "Every answer traces back to a real document and section."],
  [FileCheck2, "Never miss a vendor certificate expiry."],
  [
    ClipboardCheck,
    "Answer an auditor’s question on the spot, with the source open.",
  ],
];

export function AboutSection() {
  return (
    <>
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28"
      >
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
            The workflow
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink sm:text-4xl">
            Less searching. More certainty.
          </h2>
          <p className="mt-3.5 text-[17px] leading-7 text-muted-foreground">
            ClauseWise turns the documents your team already maintains into a
            dependable place to ask the next question.
          </p>
        </div>
        <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          {WORKFLOW.map(([Icon, title, text], index) => (
            <div key={title as string} className="bg-card p-7">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-medium text-brass">
                  0{index + 1}
                </span>
                <Icon className="size-4 text-primary" aria-hidden="true" />
              </div>
              <h3 className="mt-8 text-base font-semibold tracking-[-0.015em] text-ink">
                {title as string}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {text as string}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section id="who-its-for" className="border-y border-border bg-card">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
            Who it&apos;s for
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink">
            Made for the people who get asked first.
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PEOPLE.map(([title, text, Icon]) => (
              <Card
                key={title}
                className="rounded-lg border-border bg-background shadow-none"
              >
                <CardHeader className="pb-2">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  <CardTitle className="pt-3 text-sm font-semibold text-ink">
                    {title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-6 text-muted-foreground">
                  {text}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.7fr_1.3fr] lg:px-8">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
            Why teams keep it open
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink">
            The answer is only useful when you can prove it.
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {BENEFITS.map(([Icon, text]) => (
            <div
              key={text as string}
              className="flex gap-3 border-t border-border pt-4"
            >
              <Icon
                className="mt-0.5 size-4 shrink-0 text-verified"
                aria-hidden="true"
              />
              <p className="text-sm leading-6 text-foreground/80">
                {text as string}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-7xl overflow-x-auto px-5 py-20 lg:px-8">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
            The difference
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink">
            A better answer than Ctrl+F.
          </h2>
          <div className="mt-10 overflow-x-auto rounded-lg border border-border">
            <Table className="min-w-180 bg-background">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-[28%] font-mono text-[10px] uppercase tracking-[0.08em] text-foreground">
                    When you need to...
                  </TableHead>
                  <TableHead className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    Manual
                  </TableHead>
                  <TableHead className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                    Generic AI chatbot
                  </TableHead>
                  <TableHead className="bg-primary/8 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                    ClauseWise
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {COMPARISON.map((row) => (
                  <TableRow key={row[0]} className="border-border">
                    <TableCell className="font-medium text-foreground">
                      {row[0]}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row[1]}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row[2]}
                    </TableCell>
                    <TableCell className="bg-primary/5 font-medium text-primary">
                      {row[3]}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </section>
    </>
  );
}
