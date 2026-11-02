/**
 * Choosing reviewers for a paper, as pure functions.
 *
 * Reviewers are the conference's own participants: everyone who submitted a
 * paper reviews others'. The rules, in order:
 *
 *   1. Never the paper's own author, and never someone already asked to
 *      review it (including anyone who declined it). These are absolute.
 *   2. Never someone already holding as many papers in this conference as the
 *      conference allows.
 *   3. Among the rest, the least busy first, so every participant reviews
 *      about the same number of papers.
 *   4. At equal workload, prefer someone whose own paper is still waiting
 *      for reviewers. They cannot take that paper when its turn comes, so
 *      giving them work now stops them ending a review short while somebody
 *      else takes an extra one.
 *   5. Then prefer someone in the paper's discipline, then someone from a
 *      different institution; ties broken at random.
 *
 * Discipline and institution are preferences, not rules: in a small
 * conference it is better to have a paper reviewed by a colleague from
 * another field than not reviewed at all.
 *
 * The database work — loading participants, holding the lock, writing the
 * assignments — is in lib/matching/index.ts.
 */

export type Candidate = {
  id: string;
  institution: string | null;
  /** The disciplines of the papers this participant submitted. */
  disciplineIds: string[];
  /** Papers this reviewer already holds or has reviewed in this conference. */
  load: number;
  /** Their own papers in this conference still short of reviewers. */
  waiting?: number;
};

/**
 * Institution names as typed by people vary in case, spacing and
 * punctuation. This folds those differences so "University of Lagos" and
 * "university of lagos." count as the same place.
 */
export function normaliseInstitution(name: string | null | undefined): string | null {
  if (!name) return null;
  const folded = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return folded || null;
}

export function sharesInstitution(
  candidate: string | null,
  excluded: Array<string | null | undefined>,
): boolean {
  const mine = normaliseInstitution(candidate);
  if (!mine) return false;
  return excluded.some((other) => normaliseInstitution(other) === mine);
}

/** Who may review a paper at all: rules 1 and 2. */
export function eligibleReviewers(input: {
  candidates: Candidate[];
  /** Everyone who must not be picked: the author and anyone already asked. */
  excludedIds: string[];
  maxLoad: number;
}): Candidate[] {
  const excluded = new Set(input.excludedIds);
  return input.candidates.filter(
    (candidate) => !excluded.has(candidate.id) && candidate.load < input.maxLoad,
  );
}

/** Picks up to `needed` reviewers in order of preference: rules 3 to 5. */
export function pickReviewers(
  eligible: Candidate[],
  needed: number,
  paper: { disciplineId: string | null; institutions: Array<string | null | undefined> },
  random: () => number = Math.random,
): string[] {
  if (needed <= 0) return [];
  return eligible
    .map((candidate) => ({
      candidate,
      sameDiscipline:
        paper.disciplineId !== null && candidate.disciplineIds.includes(paper.disciplineId),
      sameInstitution: sharesInstitution(candidate.institution, paper.institutions),
      tiebreak: random(),
    }))
    .sort(
      (a, b) =>
        a.candidate.load - b.candidate.load ||
        (b.candidate.waiting ?? 0) - (a.candidate.waiting ?? 0) ||
        Number(b.sameDiscipline) - Number(a.sameDiscipline) ||
        Number(a.sameInstitution) - Number(b.sameInstitution) ||
        a.tiebreak - b.tiebreak,
    )
    .slice(0, needed)
    .map(({ candidate }) => candidate.id);
}

/**
 * The due date for a new assignment: the conference's review deadline, or a
 * week from now if the paper reaches someone late (after a decline, say), so
 * nobody is ever handed a review that is already overdue.
 */
export function dueDateFor(reviewDeadline: Date, now: Date = new Date()): Date {
  const aWeekFromNow = new Date(now.getTime() + 7 * 86_400_000);
  return reviewDeadline.getTime() > aWeekFromNow.getTime() ? reviewDeadline : aWeekFromNow;
}

/** The 3-point scale reviewers score on. */
export const SCORE_LABEL: Record<number, string> = {
  3: "Fully accept",
  2: "Partially accept",
  1: "Reject",
};

export const SCORE_DETAIL: Record<number, string> = {
  3: "Accept the paper for the conference as it is.",
  2: "Accept with changes, or for a shorter slot such as a poster.",
  1: "Do not accept the paper for the conference.",
};
