import type { Metadata } from "next";
import { Building2, ShieldCheck, Key, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Settings | ClauseWise",
  description: "Manage your manufacturing plant organization, team members, and search parameters.",
};

export default function SettingsPage() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <div className="border-b border-border pb-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Workspace configuration
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Plant &amp; Account Settings
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Configure your manufacturing organization details and search
            preferences.
          </p>
        </div>

        {/* Organization Settings */}
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center gap-2.5 border-b border-border bg-muted/40 px-5 py-3.5 text-sm font-semibold text-foreground sm:px-6">
            <Building2
              className="size-4 text-primary"
              aria-hidden="true"
            />
            Organization Profile
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Company / Factory Name
                </label>
                <Input
                  defaultValue="Apex Textiles Ltd."
                  className="h-9 rounded-md"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Industry Sector
                </label>
                <Input
                  defaultValue="Textile Manufacturing (Weaving & Dyeing)"
                  className="h-9 rounded-md"
                />
              </div>
            </div>
            <div className="flex justify-end border-t border-border pt-4">
              <Button
                size="sm"
                className="h-8 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </section>

        {/* Compliance Standard Preferences */}
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center gap-2.5 border-b border-border bg-muted/40 px-5 py-3.5 text-sm font-semibold text-foreground sm:px-6">
            <ShieldCheck
              className="size-4 text-primary"
              aria-hidden="true"
            />
            Compliance Standards
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <p className="text-sm text-muted-foreground">
              Active audit standards configured for automated clause
              referencing:
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="rounded-sm border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground/85"
              >
                ISO 9001:2015
              </Badge>
              <Badge
                variant="outline"
                className="rounded-sm border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground/85"
              >
                ISO 45001 (OH&amp;S)
              </Badge>
              <Badge
                variant="outline"
                className="rounded-sm border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground/85"
              >
                Factories Act, 1948
              </Badge>
              <Badge
                variant="outline"
                className="rounded-sm border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-foreground/85"
              >
                GOTS (Global Organic Textile)
              </Badge>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
