import { CalendarPlus, Clock, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EnquiryForm } from "@/app/contact/enquiry-form";
import { Backdrop } from "@/components/backdrop";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentSession } from "@/lib/auth/guards";
import { ENQUIRY_TOPICS } from "@/lib/support";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Ask about running your conference's peer review on Acadex.",
};

const POINTS: Array<{
  icon: typeof Clock;
  title: string;
  detail: string;
  href?: string;
}> = [
  {
    icon: CalendarPlus,
    title: "Planning a conference?",
    detail: "Tell us your dates and how many papers you expect, and we will walk you through it.",
  },
  {
    icon: ReceiptText,
    title: "Pricing",
    href: "/pricing",
    detail: "Yearly plans, from free for up to 15 submissions.",
  },
  {
    icon: Clock,
    title: "A person reads every enquiry",
    detail: "The Acadex team answers each one by email.",
  },
];

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const [session, { topic }] = await Promise.all([getCurrentSession(), searchParams]);
  const chosen = typeof topic === "string" && topic in ENQUIRY_TOPICS ? topic : "";

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />
      <SiteHeader role={session?.user.role} />

      <main className="page-enter mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-8">
          <div className="space-y-4">
            <h1 className="font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
              {chosen === "call" ? "Book a call" : "Contact us"}
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed text-pretty">
              {chosen === "call"
                ? "Tell us about your conference and suggest a few times that suit you. We will call you to walk you through Acadex and answer your questions."
                : "Questions about running your conference’s peer review on Acadex, pricing, or a demonstration? Send us an enquiry, or book a call."}
            </p>
          </div>
          <ul className="space-y-5">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-4">
                <span className="bg-mark/10 text-mark flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <point.icon aria-hidden className="size-5" strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block font-medium">
                    {point.href ? (
                      <Link href={point.href} className="underline-offset-4 hover:underline">
                        {point.title}
                      </Link>
                    ) : (
                      point.title
                    )}
                  </span>
                  <span className="text-muted-foreground block text-sm leading-relaxed">
                    {point.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-sm">
            Looking for how something works?{" "}
            <Link href="/help" className="text-mark font-medium underline-offset-4 hover:underline">
              Read the help page
            </Link>
            .
          </p>
        </div>

        <section
          aria-labelledby="enquiry-heading"
          className="glass space-y-5 self-start rounded-3xl p-6 sm:p-8"
        >
          <h2 id="enquiry-heading" className="font-heading text-2xl font-medium">
            {chosen === "call" ? "Request a call" : "Send an enquiry"}
          </h2>
          <EnquiryForm
            name={session?.user.name ?? ""}
            email={session?.user.email ?? ""}
            topic={chosen}
            topics={Object.entries(ENQUIRY_TOPICS).map(([value, label]) => ({ value, label }))}
          />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
