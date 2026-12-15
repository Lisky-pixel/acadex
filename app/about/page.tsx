import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import aboutMeeting from "@/assets/photos/about-meeting.jpg";
import aboutNetworking from "@/assets/photos/about-networking.jpg";
import { Backdrop } from "@/components/backdrop";
import { Photo } from "@/components/photo";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "About us",
  description: "Why we built Acadex, and what we are working towards.",
};

const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const ROW = "grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-10 lg:grid-cols-2";
const PHOTO_SIZES = "(min-width: 1152px) 512px, (min-width: 1024px) 46vw, 92vw";

export default async function AboutPage() {
  const session = await getCurrentSession();

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />
      <SiteHeader role={session?.user.role} />

      <main className="page-enter flex-1">
        <div className={`${CONTAINER} space-y-4 pt-14 pb-12 sm:pt-20 sm:pb-14`}>
          <h1 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-6xl">
            About Acadex
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed text-pretty">
            Organising a research conference comes with a lot of moving parts. We want to simplify
            paper submission, peer review and author notification for the organisers who grapple
            with them.
          </p>
        </div>

        <div className={`${CONTAINER} ${ROW} pb-16 sm:pb-24`}>
          <Photo
            src={aboutMeeting}
            alt="A large group talking around a long table in a bright meeting room, laptops open."
            sizes={PHOTO_SIZES}
            eager
            className="aspect-[4/3]"
            imageClassName="object-[45%_100%]"
          />
          <div className="space-y-10">
            <section aria-labelledby="mission">
              <h2
                id="mission"
                className="font-heading text-3xl font-medium tracking-tight sm:text-4xl"
              >
                Our mission
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-pretty">
                To empower research communities to organise seamless conferences and eliminate
                waste.
              </p>
            </section>
            <section aria-labelledby="vision">
              <h2
                id="vision"
                className="font-heading text-3xl font-medium tracking-tight sm:text-4xl"
              >
                Our vision
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-pretty">
                To stimulate knowledge creation that solves pressing global challenges.
              </p>
            </section>
          </div>
        </div>

        <section aria-labelledby="story" className="border-border bg-card border-y">
          <div className={`${CONTAINER} ${ROW} py-16 sm:py-24`}>
            <div>
              <h2
                id="story"
                className="font-heading text-3xl font-medium tracking-tight sm:text-4xl"
              >
                Our story
              </h2>
              <div className="mt-5 space-y-4 leading-relaxed text-pretty">
                <p>
                  The idea came in 2024, when our co-founder attended a research conference. From
                  submission to acceptance and on to presentation, the process meant constant
                  uncertainty about a paper’s status, follow-up emails, and calls to the organising
                  committee.
                </p>
                <p>
                  Bottlenecks like these discourage many researchers from submitting their work, and
                  limit their chances to meet peers and learn about the latest developments in their
                  fields. This is the friction in organising conferences that Acadex is built to
                  fix.
                </p>
                <p>
                  With our peer review management system, submitting a paper, running the review and
                  tracking a decision take just a few clicks, for organisers and researchers alike.
                </p>
              </div>
            </div>
            <Photo
              src={aboutNetworking}
              alt="Four men in conversation around a table at an evening reception, with small Rwandan flags on it."
              sizes={PHOTO_SIZES}
              className="aspect-[4/3]"
              imageClassName="object-[50%_20%]"
            />
          </div>
        </section>

        <section className={`${CONTAINER} py-16 sm:py-24`}>
          <div className="bg-panel text-panel-foreground flex flex-col items-start justify-between gap-6 rounded-3xl p-8 sm:flex-row sm:items-center sm:p-10">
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
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
