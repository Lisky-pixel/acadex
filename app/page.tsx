import {
  ArrowRight,
  BarChart3,
  CalendarPlus,
  Phone,
  EyeOff,
  Gavel,
  Link2,
  PenLine,
  Shuffle,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import { MiniDashboardVisual, ReviewSummaryVisual } from "@/components/home-visuals";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";
import { findPublicStats } from "@/lib/stats";

const STEPS = [
  {
    icon: CalendarPlus,
    title: "Request your conference",
    detail: "Give your dates and choose a plan. Pay the invoice and we approve it.",
  },
  {
    icon: Link2,
    title: "Share your private link",
    detail: "Authors join through it and submit their papers before your deadline.",
  },
  {
    icon: Shuffle,
    title: "Papers are matched",
    detail: "When the call closes, each paper goes to two participants, never its own author.",
  },
  {
    icon: PenLine,
    title: "They review it",
    detail:
      "They provide feedback on the paper, score it and recommend it for the conference with justifications.",
  },
  {
    icon: Gavel,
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
          className={`${CONTAINER} page-enter grid grid-cols-[minmax(0,1fr)] items-center gap-x-12 gap-y-20 pt-14 pb-24 sm:pt-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pb-32`}
        >
          <div>
            <h1 className="font-heading text-[2.6rem] leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl">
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
          </div>

          <MiniDashboardVisual figures={figures} className="float-slow lg:mr-6" />
        </section>

        <section className={`${CONTAINER} reveal pb-20 sm:pb-24`}>
          <ul className="grid gap-4 sm:grid-cols-3">
            {PROMISES.map((promise) => (
              <li key={promise.title} data-glow className="glass rounded-2xl p-6">
                <span className="bg-mark/10 text-mark flex size-10 items-center justify-center rounded-xl">
                  <promise.icon aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <p className="mt-5 font-medium">{promise.title}</p>
                <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                  {promise.detail}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="demo"
          aria-labelledby="demo-heading"
          className={`${CONTAINER} reveal grid grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-8 py-16 sm:py-20 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`}
        >
          <div className="min-w-0">
            <h2
              id="demo-heading"
              className="font-heading text-3xl font-medium tracking-tight sm:text-4xl"
            >
              Demo Video
            </h2>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              A conference on Acadex, from request to decision, in under a minute and a half.
            </p>
            {/* Nothing loads until play is pressed, which matters on mobile data. */}
            <video
              controls
              playsInline
              preload="none"
              poster="/demo/acadex-demo-poster.jpg"
              className="border-border mt-6 aspect-video w-full rounded-2xl border bg-black shadow-xl shadow-black/10"
            >
              <source src="/demo/acadex-demo.mp4" type="video/mp4" />
              <track kind="captions" src="/demo/acadex-demo.en.vtt" srcLang="en" label="English" />
            </video>
          </div>
          <aside data-glow className="glass rounded-3xl p-6 sm:p-8">
            <span className="bg-mark/10 text-mark flex size-11 items-center justify-center rounded-xl">
              <Phone aria-hidden className="size-5" strokeWidth={1.75} />
            </span>
            <h2 className="font-heading mt-5 text-2xl font-medium tracking-tight text-balance">
              Book a call with us today
            </h2>
            <p className="text-muted-foreground mt-2 leading-relaxed text-pretty">
              Talk your conference through with our team. We will show you Acadex, answer your
              questions and help you choose a plan.
            </p>
            <Button asChild size="lg" className="group mt-6 h-11 px-5 text-sm">
              <Link href="/contact?topic=call">
                Book a call
                <ArrowRight
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </Button>
          </aside>
        </section>

        <section className={`${CONTAINER} reveal py-16 sm:py-20`}>
          <h2 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            How it works
          </h2>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step) => (
              <li
                key={step.title}
                data-glow
                className="glass rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="bg-mark/10 text-mark flex size-11 items-center justify-center rounded-xl">
                  <step.icon aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <p className="mt-5 font-medium">{step.title}</p>
                <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          className={`${CONTAINER} reveal grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-12 py-16 sm:py-24 lg:grid-cols-2`}
        >
          <ReviewSummaryVisual className="order-last lg:order-first" />
          <div>
            <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-4xl">
              Reviews authors can act on
            </h2>
            <p className="text-muted-foreground mt-5 max-w-lg text-lg leading-relaxed text-pretty">
              Every author hears back with your decision, each reviewer’s score, feedback and
              justification, and their own paper marked up, whether it was accepted or not.
            </p>
            <p className="text-muted-foreground mt-4 max-w-lg leading-relaxed text-pretty">
              Reviewers stay anonymous, so they can say what they think.
            </p>
          </div>
        </section>

        <section className={`${CONTAINER} reveal py-16 sm:py-24`}>
          <div className="max-w-2xl">
            <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-4xl">
              Every discipline, one platform
            </h2>
            <p className="text-muted-foreground mt-5 text-lg leading-relaxed text-pretty">
              Papers are matched to reviewers in the same field wherever possible, from public
              health to tourism and events.
            </p>
          </div>
          <ul className="mt-10 flex flex-wrap gap-2.5">
            {DISCIPLINES.map((name) => (
              <li
                key={name}
                className="glass rounded-full px-4 py-2 text-sm transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {name}
              </li>
            ))}
          </ul>
        </section>

        <section className={`${CONTAINER} reveal pb-20 sm:pb-28`}>
          <div className="bg-panel text-panel-foreground relative isolate flex flex-col items-start justify-between gap-8 overflow-hidden rounded-3xl p-8 sm:p-12 lg:flex-row lg:items-center">
            {/* A glow inside the ink panel, so it belongs with the glass around it. */}
            <span
              aria-hidden
              className="bg-panel-mark/30 absolute -top-24 -right-16 -z-10 size-72 rounded-full blur-3xl"
            />
            <div>
              <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-4xl">
                Running a conference?
              </h2>
              <p className="text-panel-muted mt-3 max-w-md leading-relaxed">
                Book a call with us today, and we will help you set up your call for papers.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="group bg-panel-foreground text-panel hover:bg-panel-foreground/90 dark:bg-primary dark:text-primary-foreground h-11 shrink-0 px-5 text-sm"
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
