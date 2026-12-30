import { ArrowRight, BarChart3, EyeOff, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import {
  ExampleConferenceCard,
  LiveFigures,
  ManuscriptVisual,
  ReviewSummaryVisual,
} from "@/components/home-visuals";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";
import { findPublicStats } from "@/lib/stats";

export const metadata: Metadata = { title: "Home" };

const STEPS = [
  {
    title: "Request your conference",
    detail: "Give your dates and choose a plan. Pay the invoice and we approve it.",
  },
  {
    title: "Share your private link",
    detail: "Authors join through it and submit their papers before your deadline.",
  },
  {
    title: "Papers are matched",
    detail: "When the call closes, each paper goes to two participants, never its own author.",
  },
  {
    title: "They review it",
    detail:
      "They provide feedback on the paper, score it and recommend it for the conference with justifications.",
  },
  {
    title: "You decide",
    detail: "Scores side by side. Authors then read every review, with reviewers kept anonymous.",
  },
];

const PROMISES = [
  {
    icon: EyeOff,
    title: "Blind review",
    detail: "Double-blind by default: authors and reviewers never learn who the other is.",
  },
  {
    icon: UsersRound,
    title: "Fair, automatic matching",
    detail: "Every paper is reviewed by other participants, with workloads kept even.",
  },
  {
    icon: BarChart3,
    title: "Everything in one place",
    detail: "Live progress, an email per finished review, and Excel or CSV exports.",
  },
];

const DISCIPLINES = [
  "Public Health",
  "Economics",
  "Education",
  "Engineering",
  "Agriculture and Food Science",
  "Computer Science",
  "Law",
  "Environmental Science",
  "Business and Management",
  "Nursing and Midwifery",
  "Tourism, Hospitality and Events",
  "and more",
];

const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export default async function HomePage() {
  const [session, figures] = await Promise.all([getCurrentSession(), findPublicStats()]);

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />
      <SiteHeader role={session?.user.role} />

      <main className="flex-1">
        <section
          className={`${CONTAINER} page-enter grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-14 pt-14 pb-20 sm:pt-20 sm:pb-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}
        >
          <div>
            <h1 className="font-heading text-[2.9rem] leading-[1] font-medium tracking-[-0.03em] text-balance sm:text-7xl">
              Peer review for academic conferences.
            </h1>
            <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed text-pretty">
              Put up call for conference submissions and manage review process all in one place.
              Built for a seamless academic conferences paper management.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="group h-11 px-5 text-sm">
                <Link href="/register">
                  Organise a conference
                  <ArrowRight
                    aria-hidden
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 px-5 text-sm">
                <Link href="/contact">Contact us</Link>
              </Button>
            </div>
            <p className="text-muted-foreground mt-5 text-sm">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-mark font-medium underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
            <LiveFigures figures={figures} className="border-border mt-10 border-t pt-6" />
          </div>

          <ManuscriptVisual />
        </section>

        <section className="border-border bg-card border-t">
          <ul
            className={`${CONTAINER} divide-border grid grid-cols-[minmax(0,1fr)] divide-y py-4 md:grid-cols-3 md:divide-x md:divide-y-0 md:py-12`}
          >
            {PROMISES.map((promise) => (
              <li
                key={promise.title}
                className="flex gap-4 py-6 md:px-8 md:py-0 md:first:pl-0 md:last:pr-0"
              >
                <promise.icon
                  aria-hidden
                  className="text-mark mt-0.5 size-6 shrink-0"
                  strokeWidth={1.75}
                />
                <div>
                  <p className="font-medium">{promise.title}</p>
                  <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                    {promise.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="demo"
          aria-labelledby="demo-heading"
          className="bg-panel text-panel-foreground border-border dark:border-t"
        >
          <div
            className={`${CONTAINER} grid grid-cols-[minmax(0,1fr)] items-end gap-x-14 gap-y-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,9fr)_minmax(0,4fr)]`}
          >
            <div className="min-w-0">
              <h2
                id="demo-heading"
                className="font-heading text-3xl font-medium tracking-tight sm:text-5xl"
              >
                Demo Video
              </h2>
              <p className="text-panel-muted mt-4 text-lg leading-relaxed">
                A conference on Acadex, from request to decision, in under a minute and a half.
              </p>
              {/* Nothing loads until play is pressed, which matters on mobile data. */}
              <video
                controls
                playsInline
                preload="none"
                poster="/demo/acadex-demo-poster.jpg"
                className="mt-8 aspect-video w-full rounded-2xl bg-black shadow-2xl ring-1 shadow-black/40 ring-white/15"
              >
                <source src="/demo/acadex-demo.mp4" type="video/mp4" />
                <track
                  kind="captions"
                  src="/demo/acadex-demo.en.vtt"
                  srcLang="en"
                  label="English"
                />
              </video>
            </div>
            <div className="border-t border-white/15 pt-8">
              <h2 className="font-heading text-3xl leading-tight font-medium tracking-tight text-balance">
                Book a call with us today
              </h2>
              <p className="text-panel-muted mt-3 leading-relaxed text-pretty">
                Talk your conference through with our team. We will show you Acadex, answer your
                questions and help you choose a plan.
              </p>
              <Button
                asChild
                size="lg"
                className="group bg-panel-foreground text-panel hover:bg-panel-foreground/90 dark:bg-primary dark:text-primary-foreground mt-6 h-11 px-5 text-sm"
              >
                <Link href="/contact?topic=call">
                  Book a call
                  <ArrowRight
                    aria-hidden
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section
          className={`${CONTAINER} reveal grid grid-cols-[minmax(0,1fr)] items-start gap-x-20 gap-y-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}
        >
          <div className="lg:sticky lg:top-28">
            <h2 className="font-heading text-3xl font-medium tracking-tight sm:text-5xl">
              How it works
            </h2>
            <ExampleConferenceCard className="mt-10 max-w-md" />
          </div>
          <ol className="divide-border border-border divide-y border-y">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-6 py-7 sm:gap-10">
                <span
                  aria-hidden
                  className="font-heading text-mark w-6 shrink-0 text-4xl leading-none font-medium tabular-nums"
                >
                  {index + 1}
                </span>
                <div>
                  <p className="font-heading text-xl font-medium">{step.title}</p>
                  <p className="text-muted-foreground mt-1.5 leading-relaxed text-pretty">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-border bg-card border-y">
          <div
            className={`${CONTAINER} reveal grid grid-cols-[minmax(0,1fr)] items-center gap-x-20 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}
          >
            <div>
              <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-5xl">
                Reviews authors can act on
              </h2>
              <p className="text-muted-foreground mt-6 max-w-lg text-lg leading-relaxed text-pretty">
                Every author hears back with your decision, each reviewer’s score, feedback and
                justification, and their own paper marked up, whether it was accepted or not.
              </p>
              <p className="text-muted-foreground mt-4 max-w-lg leading-relaxed text-pretty">
                Reviewers stay anonymous, so they can say what they think.
              </p>
            </div>
            <ReviewSummaryVisual className="w-full max-w-md lg:ml-auto" />
          </div>
        </section>

        <section className={`${CONTAINER} reveal py-20 sm:py-28`}>
          <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-5xl">
            Every discipline, one platform
          </h2>
          <p className="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed text-pretty">
            Acadex runs the review for conferences in any field, from public health to tourism and
            events.
          </p>
          <ul className="border-border mt-10 grid border-t sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {DISCIPLINES.map((name) => (
              <li
                key={name}
                className="border-border font-heading border-b py-4 text-lg sm:text-xl"
              >
                {name}
              </li>
            ))}
          </ul>
        </section>

        <section className={`${CONTAINER} reveal pb-20 sm:pb-28`}>
          <div className="bg-panel text-panel-foreground flex flex-col items-start justify-between gap-x-12 gap-y-8 rounded-3xl p-8 sm:p-14 lg:flex-row lg:items-end lg:p-16">
            <div>
              <h2 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-6xl">
                Running a conference?
              </h2>
              <p className="text-panel-muted mt-5 max-w-lg text-lg leading-relaxed">
                Book a call with us today, and we will help you set up your call for papers.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="group bg-panel-foreground text-panel hover:bg-panel-foreground/90 dark:bg-primary dark:text-primary-foreground h-12 shrink-0 px-6 text-sm"
            >
              <Link href="/contact?topic=call">
                Book a call
                <ArrowRight
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
