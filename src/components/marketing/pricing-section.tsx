import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const PLANS: {
  name: string;
  price: string;
  note: string;
  features: string[];
  featured?: boolean;
}[] = [
  {
    name: "Starter",
    price: "₹4,999",
    note: "For one factory getting organized",
    features: [
      "1 factory",
      "Up to 500 documents",
      "Up to 5 team members",
      "Email support",
    ],
  },
  {
    name: "Growth",
    price: "₹14,999",
    note: "Most chosen by growing manufacturers",
    features: [
      "Up to 3 factories",
      "Unlimited documents",
      "Up to 25 team members",
      "Certificate expiry alerts",
      "Priority support (<4h)",
    ],
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Talk to us",
    note: "For multi-site quality operations",
    features: [
      "Unlimited factories",
      "Unlimited documents",
      "Unlimited team members",
      "Certificate expiry alerts",
      "Dedicated support + SLA",
      "SSO",
    ],
  },
] as const;

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28"
    >
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-steel">
          Pricing
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-ink sm:text-4xl">
          Start with one factory. Grow when your process does.
        </h2>
      </div>
      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={
              plan.featured
                ? "flex flex-col rounded-lg border-2 border-primary bg-card p-7 shadow-sm"
                : "flex flex-col rounded-lg border border-border bg-card p-7"
            }
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold tracking-[-0.015em] text-ink">
                {plan.name}
              </h3>
              {plan.featured && (
                <span className="rounded-sm border border-citation-border bg-citation-bg px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-brass">
                  Recommended
                </span>
              )}
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-[-0.025em] text-ink">
              {plan.price}
              {plan.name !== "Enterprise" && (
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / month
                </span>
              )}
            </p>
            <p className="mt-2 min-h-10 text-sm text-muted-foreground">
              {plan.note}
            </p>
            <Button
              render={
                <Link
                  href={
                    plan.name === "Enterprise"
                      ? "mailto:hello@clausewise.in"
                      : "/sign-up"
                  }
                />
              }
              nativeButton={false}
              className={
                plan.featured
                  ? "mt-6 h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  : "mt-6 h-10 w-full rounded-md border-border text-sm font-medium text-ink"
              }
              variant={plan.featured ? "default" : "outline"}
            >
              {plan.name === "Enterprise" ? "Talk to us" : "Start free"}
              <ArrowUpRight className="ml-2 size-4" />
            </Button>
            <div className="mt-7 space-y-3 border-t border-border pt-6">
              {plan.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-start gap-2.5 text-sm text-foreground/80"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-verified"
                    aria-hidden="true"
                  />
                  {feature}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-xs text-muted-foreground">
        All plans are billed in INR.
      </p>
    </section>
  );
}
