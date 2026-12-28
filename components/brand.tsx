import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The wordmark: "Acadex", with "Academic Peer Review" to its right after a
 * short upright rule in the accent blue (`onPanel` switches it to the blue
 * that reads on ink). On a phone there is no room beside it, so the subtitle
 * drops beneath, after the same rule laid flat.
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
      className={cn(
        "inline-flex shrink-0 flex-col leading-none whitespace-nowrap sm:flex-row sm:items-center sm:gap-3",
        className,
      )}
    >
      <span className="font-heading text-lg font-semibold tracking-tight sm:text-xl">Acadex</span>
      <span
        className={cn(
          "mt-1 flex items-center gap-1.5 text-[9px] font-medium tracking-[0.14em] uppercase sm:mt-0 sm:gap-2.5",
          onPanel ? "text-panel-muted" : "text-muted-foreground",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "h-0.5 w-3 rounded-full sm:h-3.5 sm:w-0.5",
            onPanel ? "bg-panel-mark" : "bg-mark",
          )}
        />
        Academic Peer Review
      </span>
    </Link>
  );
}
