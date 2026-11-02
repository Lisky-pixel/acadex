import { db } from "@/lib/db";

/** Below this, a figure is too small to be worth showing to visitors. */
export const PUBLIC_STAT_MINIMUM = 10;

/**
 * The figures on the home page: conferences run on the platform and reviews
 * written. Each is null until it reaches PUBLIC_STAT_MINIMUM, so a new
 * platform never advertises "2 conferences".
 */
export async function findPublicStats(): Promise<{
  conferences: number | null;
  reviews: number | null;
  papers: number | null;
}> {
  const [conferences, reviews, papers] = await Promise.all([
    db.conference.count({ where: { status: "ACTIVE" } }),
    db.review.count({ where: { status: "SUBMITTED" } }),
    db.submission.count({ where: { status: { notIn: ["DRAFT", "WITHDRAWN"] } } }),
  ]);
  const shown = (value: number) => (value >= PUBLIC_STAT_MINIMUM ? value : null);
  return { conferences: shown(conferences), reviews: shown(reviews), papers: shown(papers) };
}
