"use client";

import { CreateOrganization, OrganizationList } from "@clerk/nextjs";
import { Building2, SearchCode, UsersRound } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export function OrgGateScreen() {
  const clerkAppearance = useClerkAppearance();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-8 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <SearchCode className="size-4" aria-hidden="true" />
        </span>
        <span className="text-base font-semibold tracking-[-0.015em] text-foreground">
          ClauseWise
        </span>
      </div>

      <Card className="w-full max-w-lg rounded-lg border border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border pb-5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-brass">
            One last step
          </p>
          <CardTitle className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-foreground">
            Set up your organization
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            ClauseWise keeps each company&apos;s documents and answers strictly
            isolated.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <Tabs defaultValue="join">
            <TabsList className="grid w-full grid-cols-2 rounded-md bg-muted p-1">
              <TabsTrigger value="join" className="gap-1.5 rounded-sm text-xs font-medium">
                <UsersRound className="size-3.5" aria-hidden="true" /> Join an
                organization
              </TabsTrigger>
              <TabsTrigger value="create" className="gap-1.5 rounded-sm text-xs font-medium">
                <Building2 className="size-3.5" aria-hidden="true" /> Create one
              </TabsTrigger>
            </TabsList>
            <TabsContent value="join" className="pt-5">
              <OrganizationList
                hidePersonal
                afterSelectOrganizationUrl="/dashboard"
                appearance={{
                  ...clerkAppearance,
                  elements: {
                    card: "w-full shadow-none border-0",
                    headerTitle: "text-foreground",
                    headerSubtitle: "text-muted-foreground",
                  },
                }}
              />
            </TabsContent>
            <TabsContent value="create" className="pt-5">
              <CreateOrganization
                afterCreateOrganizationUrl="/dashboard"
                appearance={{
                  ...clerkAppearance,
                  elements: {
                    card: "w-full shadow-none border-0",
                    headerTitle: "text-foreground",
                    headerSubtitle: "text-muted-foreground",
                  },
                }}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
