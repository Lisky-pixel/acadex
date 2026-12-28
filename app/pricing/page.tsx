import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";
import { CURRENCY, PLANS, type Plan, planAmount } from "@/lib/billing/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Yearly plans for running your conference's peer review on Acadex, from free.",
};

/**
 * What each plan promises. Only what Acadex does today: every plan runs the
 * whole review workflow, so plans differ by submissions and support.
 */
const DETAILS: Record<Plan["id"], { summary: string; points: string[] }> = {
  starter: {
    summary: "Try Acadex on a small workshop or symposium.",
    points: [
      "1 conference a year",
      "Up to 15 abstract submissions",
      "The full peer review workflow",
      "Help centre and email enquiries",
    ],
  },
  essentials: {
    summary: "For a departmental or regional conference.",
    points: [
      "1 conference a year",
      "Up to 50 abstract submissions",
      "The full peer review workflow",
      "Email support",
    ],
  },
  advanced: {
    summary: "For a national or international conference.",
    points: [
      "1 conference a year",
      "Up to 150 abstract submissions",
      "The full peer review workflow",
      "Priority email support",
      "A setup call with our team",
    ],
  },
  pro: {
    summary: "For associations and institutions running several conferences.",
    points: [
      "A custom number of conferences a year",
      "A custom number of abstract submissions",
      "The full peer review workflow",
      "A dedicated account manager",
    ],
  },
};

const INCLUDED = [
  "A private signup link for your conference",
  "Full papers or abstracts, in PDF or Word",
  "Author names removed from file details",
  "Automatic matching: never the author, workloads kept even",
  "One to three reviewers per paper",
  "Double-blind or single-blind review",
  "Scores of 3, 2 or 1, with feedback and a justification",
  "Marked-up copies from reviewers",
  "Reminders 7, 3 and 1 days before reviews are due",
  "An email to you as each review comes in",
  "Every review sent to the author, reviewers kept anonymous",
  "Live progress, and Excel or CSV export",
];

export default async function PricingPage() {
  const session = await getCurrentSession();
  const isOrganiser = session?.user.role === "ORGANISER";
  const startHref = (plan: Plan) =>
    isOrganiser ? `/organiser/conferences/new?plan=${plan.id}` : "/register";

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />
      <SiteHeader role={session?.user.role} />

      <main className="page-enter mx-auto w-full max-w-6xl flex-1 space-y-16 px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-2xl space-y-4">
          <h1 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            Pricing
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed text-pretty">
            One plan per conference, paid yearly. Start free, and move up as your call for papers
            grows.
          </p>
        </div>

        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => {
            const details = DETAILS[plan.id];
            const custom = plan.priceMinor === null;
            return (
              <li
                key={plan.id}
                data-glow
                className={cn(
                  "glass flex flex-col rounded-3xl p-6",
                  plan.id === "advanced" && "ring-mark/40 ring-2",
                )}
              >
                <h2 className="font-heading text-2xl font-medium">{plan.name}</h2>
                <p className="text-muted-foreground mt-1.5 min-h-[2.75rem] text-sm leading-snug">
                  {details.summary}
                </p>
                {/* The currency sits above the figure, so the price stays on one line. */}
                <p className="text-muted-foreground mt-6 h-4 text-xs font-medium tracking-wide">
                  {!custom && CURRENCY}
                </p>
                <p className="mt-1 flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className="font-heading text-4xl font-medium tracking-tight tabular-nums">
                    {custom ? "Custom" : planAmount(plan)}
                  </span>
                  {!custom && <span className="text-muted-foreground text-sm">/ year</span>}
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {details.points.map((point) => (
                    <li key={point} className="flex gap-2.5">
                      <Check aria-hidden className="text-mark mt-0.5 size-4 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  size="lg"
                  variant={custom ? "outline" : "default"}
                  className="mt-8 h-11 w-full text-sm"
                >
                  <Link href={custom ? "/contact?topic=call" : startHref(plan)}>
                    {custom ? "Book a call with us" : "Get started"}
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>

        <p className="text-muted-foreground -mt-8 text-sm leading-relaxed">
          Prices are in Rwandan francs (RWF). You pay the equivalent in your local currency,
          converted at the time of payment.
        </p>

        <section aria-labelledby="included" className="glass rounded-3xl p-6 sm:p-10">
          <h2
            id="included"
            className="font-heading text-2xl font-medium tracking-tight sm:text-3xl"
          >
            Every plan includes
          </h2>
          <p className="text-muted-foreground mt-2 max-w-2xl leading-relaxed">
            The whole review process, from the call for papers to the decision.
          </p>
          <ul className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check aria-hidden className="text-mark mt-0.5 size-4 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-2xl font-medium tracking-tight">
              Not sure which plan fits?
            </h2>
            <p className="text-muted-foreground mt-1.5 leading-relaxed">
              Tell us about your conference and we will help you choose.
            </p>
          </div>
          <Button asChild size="lg" variant="outline" className="group h-11 shrink-0 px-5 text-sm">
            <Link href="/contact?topic=call">
              Book a call with us
              <ArrowRight
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </Button>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
