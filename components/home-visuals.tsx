import {
  CircleCheck,
  CircleDot,
  Download,
  EyeOff,
  FileStack,
  FileText,
  MessageSquareText,
  Presentation,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The product on the landing page, drawn in markup rather than shipped as
 * screenshots: it stays sharp at any size and follows the light and dark
 * themes.
 */

const SAMPLE_SCORES = [
  { label: "Fully accept", count: 29, tone: "bg-success" },
  { label: "Partially accept", count: 31, tone: "bg-mark" },
  { label: "Reject", count: 11, tone: "bg-muted-foreground/60" },
];

export type PlatformFigures = {
  conferences: number | null;
  reviews: number | null;
  papers: number | null;
};

const numberFormat = new Intl.NumberFormat("en-GB");

/**
 * The platform's own live figures, each shown only once it is large enough to
 * mean something (lib/stats.ts). Nothing at all on a new platform.
 */
export function LiveFigures({
  figures,
  className,
}: {
  figures: PlatformFigures;
  className?: string;
}) {
  const live = [
    { label: "Conferences hosted", value: figures.conferences, icon: Presentation },
    { label: "Reviews done", value: figures.reviews, icon: MessageSquareText },
    { label: "Papers submitted", value: figures.papers, icon: FileStack },
  ].filter((figure): figure is typeof figure & { value: number } => figure.value !== null);
  if (live.length === 0) return null;

  return (
    <section aria-label="Acadex so far" className={className}>
      <dl className="flex flex-wrap gap-x-10 gap-y-4">
        {live.map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse">
            <dt className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <figure.icon aria-hidden className="text-mark size-3.5 shrink-0" />
              {figure.label}
            </dt>
            <dd className="font-heading text-3xl font-medium tabular-nums">
              {numberFormat.format(figure.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** One conference's review as its organiser sees it. An example, and labelled as one. */
export function ExampleConferenceCard({ className }: { className?: string }) {
  const total = SAMPLE_SCORES.reduce((sum, score) => sum + score.count, 0);

  return (
    <div
      role="img"
      aria-label="An example conference dashboard: 71 of 96 reviews done, and the reviewers' scores so far — 29 fully accept, 31 partially accept and 11 reject."
      className={className}
    >
      <div
        aria-hidden
        className="border-border bg-card rounded-2xl border p-5 shadow-xl shadow-black/10 sm:p-6 dark:shadow-black/40"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs">Example conference</p>
            <p className="font-heading mt-0.5 truncate text-lg font-medium">
              Health Research Summit
            </p>
          </div>
          <span className="bg-mark/10 text-mark shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold">
            In review
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Reviews done</span>
            <span className="text-muted-foreground tabular-nums">71 of 96</span>
          </div>
          <div className="bg-border mt-2 h-1.5 overflow-hidden rounded-full">
            <div className="bg-mark h-full w-[74%] rounded-full" />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium">Scores so far</p>
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {SAMPLE_SCORES.map((score) => (
              <span
                key={score.label}
                className={cn("h-full first:rounded-l-full last:rounded-r-full", score.tone)}
                style={{ width: `${(score.count / total) * 100}%` }}
              />
            ))}
          </div>
          <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {SAMPLE_SCORES.map((score) => (
              <li key={score.label} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", score.tone)} />
                {score.label} <span className="text-foreground tabular-nums">{score.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const NOTES = [
  {
    reviewer: "Reviewer 1",
    icon: CircleCheck,
    score: "Fully accept",
    tone: "text-success",
    note: "Clear design, and the finding matters for policy.",
  },
  {
    reviewer: "Reviewer 2",
    icon: CircleDot,
    score: "Partially accept",
    tone: "text-mark",
    note: "Add a sensitivity analysis for women who moved away.",
  },
];

/**
 * The home page's centrepiece: one paper, its authors hidden, as two
 * anonymous reviewers mark it. The highlights are drawn across the text and
 * the notes arrive beside them once, as the page opens (`manuscript` in
 * globals.css).
 */
export function ManuscriptVisual({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="An example paper with its authors hidden. Reviewer 1 fully accepts it, Reviewer 2 partially accepts it and asks for one more analysis, and the organiser's decision is accepted."
      className={className}
    >
      <div aria-hidden className="manuscript relative">
        <div className="border-border bg-card rounded-md border px-6 pt-7 pb-16 shadow-2xl shadow-black/15 sm:mr-14 sm:py-9 sm:pr-44 sm:pl-9 dark:shadow-black/60">
          <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <EyeOff className="size-3.5 shrink-0" strokeWidth={1.75} />
            Example paper, authors hidden
          </p>
          <p className="font-heading mt-5 text-2xl leading-[1.15] font-medium tracking-tight">
            Community health workers and antenatal attendance: a cohort study
          </p>
          <p className="mt-6 text-xs font-medium">Abstract</p>
          <p className="font-heading text-foreground/85 mt-2 text-[15px] leading-relaxed">
            Missed antenatal visits remain common in rural districts. We followed 1,284 women across
            two districts for twelve months.{" "}
            <mark className="manuscript-mark">
              Home visits by trained health workers raised attendance at four or more visits,
            </mark>{" "}
            with the largest gains among first-time mothers.{" "}
            <mark className="manuscript-mark [animation-delay:1500ms]">
              Women who moved during pregnancy were retained in the analysis.
            </mark>
          </p>
          <p className="border-border mt-7 hidden items-center gap-3 border-t pt-5 text-sm sm:flex">
            Decision
            <span className="bg-success/10 text-success rounded-full px-3 py-1 text-xs font-semibold">
              Accepted
            </span>
          </p>
        </div>

        <ul className="relative -mt-10 ml-6 space-y-3 sm:absolute sm:top-52 sm:right-0 sm:mt-0 sm:ml-0 sm:w-56 sm:space-y-5">
          {NOTES.map((note, index) => (
            <li
              key={note.reviewer}
              className="manuscript-note border-border bg-card rounded-xl border p-4 shadow-xl shadow-black/10 dark:shadow-black/50"
              style={{ animationDelay: `${900 + index * 900}ms` }}
            >
              <p className="text-muted-foreground text-xs">{note.reviewer}</p>
              <p className={cn("mt-1 flex items-center gap-1.5 text-sm font-medium", note.tone)}>
                <note.icon className="size-4 shrink-0" />
                {note.score}
              </p>
              <p className="mt-2 text-sm leading-snug">{note.note}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const RATINGS = [
  { label: "Reviewer 1", icon: CircleCheck, text: "Fully accept", tone: "text-success" },
  { label: "Reviewer 2", icon: CircleDot, text: "Partially accept", tone: "text-mark" },
];

/** The review an author gets back: scores, feedback, and the marked-up file. */
export function ReviewSummaryVisual({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="An accepted paper showing two anonymous reviewers' scores, their feedback, and a marked-up copy ready to download."
      className={className}
    >
      <div
        aria-hidden
        className="border-border bg-card rounded-2xl border p-5 shadow-xl shadow-black/10 sm:p-6 dark:shadow-black/40"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg font-medium">Your reviews</p>
          <span className="bg-success/10 text-success rounded-full px-2.5 py-1 text-[11px] font-semibold">
            Accepted
          </span>
        </div>

        <dl className="mt-4 space-y-2.5">
          {RATINGS.map((rating) => (
            <div key={rating.label} className="flex items-center justify-between gap-4">
              <dt className="text-sm">{rating.label}</dt>
              <dd className={cn("flex items-center gap-1.5 text-sm font-medium", rating.tone)}>
                <rating.icon className="size-4" />
                {rating.text}
              </dd>
            </div>
          ))}
        </dl>

        <p className="border-border text-muted-foreground mt-4 border-t pt-4 text-sm leading-relaxed">
          A clear and well-designed cohort study. Consider a sensitivity analysis excluding women
          who moved during pregnancy.
        </p>

        <div className="bg-muted mt-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3">
          <span className="flex min-w-0 items-center gap-2.5 text-sm">
            <FileText className="text-muted-foreground size-4 shrink-0" />
            <span className="truncate font-medium">APR-2026-0147-reviewed.pdf</span>
          </span>
          <Download className="text-mark size-4 shrink-0" />
        </div>
      </div>
    </div>
  );
}
