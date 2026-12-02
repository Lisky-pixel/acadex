import { ArrowRight, Compass, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "About us",
  description: "Why we built Acadex, and what we are working towards.",
};

export default async function AboutPage() {
  const session = await getCurrentSession();

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />
      <SiteHeader role={session?.user.role} />

      <main className="page-enter mx-auto w-full max-w-4xl flex-1 space-y-14 px-5 py-12 sm:px-8 sm:py-16">
        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            About Acadex
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed text-pretty">
            Organising a research conference comes with a lot of moving parts. We want to simplify
            paper submission, peer review and author notification for the organisers who grapple
            with them.
          </p>
        </div>

        <section aria-labelledby="story" className="glass rounded-3xl p-6 sm:p-10">
          <h2 id="story" className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
            Our story
          </h2>
          <div className="mt-5 max-w-[65ch] space-y-4 leading-relaxed text-pretty">
            <p>
              The idea came in 2024, when our co-founder attended a research conference. From
              submission to acceptance and on to presentation, the process meant constant
              uncertainty about a paper’s status, follow-up emails, and calls to the organising
              committee.
            </p>
            <p>
              Bottlenecks like these discourage many researchers from submitting their work, and
              limit their chances to meet peers and learn about the latest developments in their
              fields. This is the friction in organising conferences that Acadex is built to fix.
            </p>
            <p>
              With our peer review management system, submitting a paper, running the review and
              tracking a decision take just a few clicks, for organisers and researchers alike.
            </p>
          </div>
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <section aria-labelledby="mission" data-glow className="glass rounded-3xl p-6 sm:p-8">
            <span className="bg-mark/10 text-mark flex size-10 items-center justify-center rounded-xl">
              <Target aria-hidden className="size-5" strokeWidth={1.75} />
            </span>
            <h2 id="mission" className="font-heading mt-5 text-xl font-medium">
              Our mission
            </h2>
            <p className="mt-2 leading-relaxed text-pretty">
              To empower research communities to organise seamless conferences and eliminate waste.
            </p>
          </section>
          <section aria-labelledby="vision" data-glow className="glass rounded-3xl p-6 sm:p-8">
            <span className="bg-mark/10 text-mark flex size-10 items-center justify-center rounded-xl">
              <Compass aria-hidden className="size-5" strokeWidth={1.75} />
            </span>
            <h2 id="vision" className="font-heading mt-5 text-xl font-medium">
              Our vision
            </h2>
            <p className="mt-2 leading-relaxed text-pretty">
              To stimulate knowledge creation that solves pressing global challenges.
            </p>
          </section>
        </div>

        <section className="bg-panel text-panel-foreground relative isolate flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl p-8 sm:flex-row sm:items-center sm:p-10">
          <span
            aria-hidden
            className="bg-panel-mark/30 absolute -top-24 -right-16 -z-10 size-72 rounded-full blur-3xl"
          />
          <div>
            <h2 className="font-heading text-2xl font-medium tracking-tight text-balance sm:text-3xl">
              Planning a conference?
            </h2>
            <p className="text-panel-muted mt-2 max-w-md leading-relaxed">
              We would love to hear about it. Book a call and we will walk you through Acadex.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="group bg-panel-foreground text-panel hover:bg-panel-foreground/90 dark:bg-primary dark:text-primary-foreground h-11 shrink-0 px-5 text-sm"
          >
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
