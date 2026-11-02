import {
  CircleCheck,
  CircleDot,
  Download,
  FileStack,
  FileText,
  MessageSquareText,
  Presentation,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The pictures on the landing page.
 *
 * They are drawn in markup rather than shipped as image files: they stay
 * sharp at any size, follow the light and dark themes, and show the product
 * itself instead of a stock photograph of somebody typing.
 */

/** A conference's review in progress, as an organiser sees it. */
const SAMPLE_PROGRESS = [
  { label: "Papers received", value: 48, of: null },
  { label: "Reviews done", value: 71, of: 96 },
];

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
 * The organiser's dashboard in miniature. The top row is the platform's own
 * live figures, each shown only once it is large enough to mean something;
 * the card below is an illustration of one conference, labelled as such.
 */
export function MiniDashboardVisual({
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
  const total = SAMPLE_SCORES.reduce((sum, score) => sum + score.count, 0);

  return (
    <div className={cn("relative mx-auto w-full max-w-md space-y-4", className)}>
      {live.length > 0 && (
        <section aria-label="Acadex so far" className="glass rounded-2xl p-4 sm:p-5">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            On Acadex so far
          </p>
          <dl
            className={cn(
              "mt-3 grid gap-3",
              live.length === 1 ? "grid-cols-1" : live.length === 2 ? "grid-cols-2" : "grid-cols-3",
            )}
          >
            {live.map((figure) => (
              <div key={figure.label} className="min-w-0">
                <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <figure.icon aria-hidden className="text-mark size-3.5 shrink-0" />
                  <span className="truncate">{figure.label}</span>
                </dt>
                <dd className="font-heading mt-1 text-2xl font-medium tabular-nums">
                  {numberFormat.format(figure.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div
        role="img"
        aria-label="An example conference dashboard: 48 papers received, 71 of 96 reviews done, and the reviewers' scores so far — 29 fully accept, 31 partially accept and 11 reject."
        className="relative"
      >
        <div
          aria-hidden
          className="border-border bg-card absolute inset-x-6 -top-3 bottom-6 rotate-2 rounded-2xl border opacity-60"
        />
        <div
          aria-hidden
          className="border-border bg-card relative rounded-2xl border p-6 shadow-xl shadow-black/5 sm:p-7 dark:shadow-black/40"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                Example conference
              </p>
              <p className="font-heading mt-1 truncate text-lg font-medium">
                Health Systems Research Summit
              </p>
            </div>
            <span className="bg-mark/10 text-mark shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold">
              In review
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {SAMPLE_PROGRESS.map((item) => (
              <div key={item.label} className="bg-muted rounded-xl px-4 py-3">
                <p className="text-muted-foreground text-xs">{item.label}</p>
                <p className="font-heading mt-1 text-2xl font-medium tabular-nums">
                  {item.value}
                  {item.of !== null && (
                    <span className="text-muted-foreground text-base"> / {item.of}</span>
                  )}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Review progress</span>
              <span className="text-muted-foreground tabular-nums">74%</span>
            </div>
            <div className="bg-border mt-2 h-1.5 overflow-hidden rounded-full">
              <div className="bg-mark h-full w-[74%] rounded-full" />
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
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
      className={cn("mx-auto w-full max-w-md", className)}
    >
      <div
        aria-hidden
        className="border-border bg-card rounded-2xl border p-6 shadow-xl shadow-black/5 sm:p-8 dark:shadow-black/40"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg font-medium">Your reviews</p>
          <span className="bg-success/10 text-success rounded-full px-2.5 py-1 text-[11px] font-semibold">
            Accepted
          </span>
        </div>

        <dl className="mt-6 space-y-3.5">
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

        <p className="border-border text-muted-foreground mt-6 border-t pt-5 text-sm leading-relaxed">
          A clear and well-designed cohort study. Consider a sensitivity analysis excluding women
          who moved during pregnancy.
        </p>

        <div className="bg-muted mt-5 flex items-center justify-between gap-3 rounded-xl px-4 py-3">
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
