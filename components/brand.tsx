import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The wordmark: "Acadex", with "Academic Peer Review" beneath it. The short
 * stroke before the subtitle is a proofreader's underline in the accent blue;
 * `onPanel` switches it to the blue that reads on ink.
 */
export function Brand({
  href = "/",
  onPanel = false,
  className,
}: {
  href?: string;
  onPanel?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex shrink-0 flex-col leading-none whitespace-nowrap", className)}
    >
      <span className="font-heading text-lg font-semibold tracking-tight sm:text-xl">Acadex</span>
      <span
        className={cn(
          "mt-1 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] uppercase",
          onPanel ? "text-panel-muted" : "text-muted-foreground",
        )}
      >
        <span
          aria-hidden
          className={cn("h-0.5 w-3.5 rounded-full", onPanel ? "bg-panel-mark" : "bg-mark")}
        />
        Academic Peer Review
      </span>
    </Link>
  );
}
