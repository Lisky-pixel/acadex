import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import { RoleArea } from "@/components/role-area";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentSession } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Help" };

const QUESTIONS: Array<{ group: string; items: Array<[string, string]> }> = [
  {
    group: "Running a conference",
    items: [
      [
        "How do I put my conference on Acadex?",
        "Create an organiser account from the home page, then request your conference with its dates and choose a plan. For a paid plan we email you an invoice at once; when it is paid we approve the conference. The free Starter plan has no invoice.",
      ],
      [
        "How do authors join?",
        "Once your conference is approved, its page shows a private signup link. Share it with your authors. Only people who join through it can submit papers to your conference. You can replace the link at any time; people who already joined stay joined.",
      ],
      [
        "Who reviews the papers?",
        "Your participants do. When the call closes, each paper is given to two people who submitted to the same conference, never to its own author, with workloads kept even. Same-discipline reviewers and other institutions are preferred where possible.",
      ],
      [
        "How do reviewers know they have papers to review?",
        "Press “Notify reviewers” on your conference page. Everyone with a review waiting gets an email; press it again later to send a reminder. Reviewers are also reminded automatically 7, 3 and 1 days before reviews are due.",
      ],
      [
        "Who decides which papers are accepted?",
        "You do. You are emailed as each review is finished. Each paper shows its scores, feedback and justifications side by side, and you accept or reject it. You can download everything as an Excel or CSV file.",
      ],
    ],
  },
  {
    group: "Submitting a paper",
    items: [
      [
        "How do I submit a paper?",
        "Open the signup link your conference organiser sent you and create an account (or sign in). The conference then appears on your papers page: fill in the details, attach your paper as a PDF or Word file, and submit.",
      ],
      [
        "Can I change my paper after submitting it?",
        "Yes, until it is sent to reviewers. That usually happens when the call for papers closes. After that it is locked so every reviewer reads the same version.",
      ],
      [
        "Should my name be in the file?",
        "No. Most conferences use double-blind review, so remove the authors’ names from the text before you upload. We also remove names from the file’s hidden properties automatically.",
      ],
      [
        "When will I hear back?",
        "We email you when the organisers decide. You can then read every reviewer’s score, feedback and justification, and download any marked-up copies. Reviewers stay anonymous.",
      ],
    ],
  },
  {
    group: "Reviewing",
    items: [
      [
        "Why have I been given papers to review?",
        "Everyone who submits to a conference also reviews for it. After the call closes you are given other participants’ papers, never your own.",
      ],
      [
        "How do I score a paper?",
        "Write your feedback for the authors, then choose a score: 3 to fully accept the paper for the conference, 2 to partially accept it, or 1 to reject it. Add a brief justification for the score. You can also upload a marked-up copy.",
      ],
      [
        "What if I cannot review a paper?",
        "Open it and choose “I cannot review this paper”. If you know the authors, tick the conflict of interest box. The paper goes to another participant straight away.",
      ],
      [
        "Can I change my review after sending it?",
        "No. Save it as a draft while you work, and send it only when it is finished.",
      ],
    ],
  },
];

export default async function HelpPage() {
  const session = await getCurrentSession();
  const body = (
    <>
      <div className="space-y-8">
        {QUESTIONS.map((group) => (
          <section key={group.group} className="space-y-3">
            <h2 className="font-heading text-2xl font-medium">{group.group}</h2>
            <div className="glass divide-border divide-y overflow-hidden rounded-2xl">
              {group.items.map(([question, answer]) => (
                <details key={question} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                    {question}
                    <span
                      aria-hidden
                      className="text-muted-foreground text-xl leading-none transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="text-muted-foreground mt-3 leading-relaxed">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="glass rounded-2xl p-6 leading-relaxed">
        Did not find your answer?{" "}
        <Link href="/contact" className="text-mark font-medium underline-offset-4 hover:underline">
          Contact us
        </Link>{" "}
        and we will reply by email.
      </p>
    </>
  );

  if (session) {
    return (
      <RoleArea
        user={session.user}
        title="Help"
        description="Answers to common questions."
        current="/help"
      >
        {body}
      </RoleArea>
    );
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <Backdrop />
      <SiteHeader width="max-w-4xl" />
      <main className="page-enter mx-auto w-full max-w-4xl flex-1 space-y-10 px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-2">
          <h1 className="font-heading text-4xl font-medium tracking-tight">Help</h1>
          <p className="text-muted-foreground text-lg">Answers to common questions.</p>
        </div>
        {body}
      </main>
      <SiteFooter width="max-w-4xl" />
    </div>
  );
}
