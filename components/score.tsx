import { CircleCheck, CircleDot, CircleX } from "lucide-react";
import { SCORE_LABEL } from "@/lib/matching/select";
import { cn } from "@/lib/utils";

export { SCORE_DETAIL, SCORE_LABEL } from "@/lib/matching/select";

const STYLE: Record<number, { icon: typeof CircleCheck; className: string }> = {
  3: {
    icon: CircleCheck,
    className: "bg-[color-mix(in_srgb,var(--success)_10%,var(--card))] text-success",
  },
  2: {
    icon: CircleDot,
    className: "bg-[color-mix(in_srgb,var(--mark)_10%,var(--card))] text-mark",
  },
  1: { icon: CircleX, className: "bg-muted text-muted-foreground" },
};

/**
 * A reviewer's score on the 3-point scale, as a labelled badge: the number,
 * its meaning and an icon, so colour is never the only cue.
 */
export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const style = STYLE[score];
  if (!style) return null;
  const Icon = style.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        style.className,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {score} · {SCORE_LABEL[score]}
    </span>
  );
}
