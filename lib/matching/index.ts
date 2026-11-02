import { db } from "@/lib/db";
import { kickEmailDispatch } from "@/lib/email/outbox";
import { formatDate } from "@/lib/format";
import type { Prisma, SubmissionStatus } from "@/lib/generated/prisma/client";
import {
  type Candidate,
  dueDateFor,
  eligibleReviewers,
  pickReviewers,
} from "@/lib/matching/select";
import { findOrganiserIds, type Notice, queueNotices } from "@/lib/notifications";
import { type SubmissionRef, toOrganiser, toReviewer } from "@/lib/notifications/messages";
import { type Actor, transition } from "@/lib/workflow/state-machine";

/**
 * Giving papers to reviewers, telling them, and noticing when a paper's
 * reviews are done.
 *
 * Reviewers are the conference's participants who submitted a paper: peer
 * review among the people taking part. Every function that assigns holds a
 * per-conference lock for the length of its transaction, so two matching runs
 * — or a run and a reviewer declining at the same moment — cannot both count
 * a participant as having room.
 *
 * Matching is silent. Reviewers are emailed when an organiser presses
 * "Notify reviewers" (`notifyReviewers`); after that, anyone newly assigned
 * (a replacement for a decline, say) is emailed straight away.
 *
 * The rules for who may be chosen are in lib/matching/select.ts.
 */

/** Assignments that still count: offered, being worked on, or done. */
export const LIVE_ASSIGNMENT = ["PENDING", "ACCEPTED", "COMPLETED"] as const;

/** Papers whose authors are reviewers: submitted and not withdrawn. */
const IN_PLAY = { notIn: ["DRAFT", "WITHDRAWN"] as SubmissionStatus[] };

class RollBack extends Error {}

async function lockConference(tx: Prisma.TransactionClient, conferenceId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${conferenceId}))`;
}

const PAPER_SELECT = {
  id: true,
  reference: true,
  title: true,
  status: true,
  authorId: true,
  institution: true,
  disciplineId: true,
  conferenceId: true,
  author: { select: { institution: true } },
  conference: {
    select: {
      name: true,
      reviewersPerPaper: true,
      maxPapersPerReviewer: true,
      reviewDeadline: true,
      reviewersNotifiedAt: true,
    },
  },
  assignments: { select: { reviewerId: true, status: true } },
} satisfies Prisma.SubmissionSelect;

type PaperForMatching = Prisma.SubmissionGetPayload<{ select: typeof PAPER_SELECT }>;

function refOf(paper: PaperForMatching): SubmissionRef {
  return {
    id: paper.id,
    reference: paper.reference,
    title: paper.title,
    conferenceId: paper.conferenceId,
  };
}

/**
 * The conference's reviewers: participants with a paper in play, with the
 * disciplines of their own papers, how many papers they already hold, and
 * how many of their own papers (other than `forPaperId`) are still short of
 * reviewers.
 */
async function loadCandidates(
  tx: Prisma.TransactionClient,
  conferenceId: string,
  reviewersPerPaper: number,
  forPaperId: string,
): Promise<Candidate[]> {
  // One after the other: a transaction is a single connection.
  const participants = await tx.conferenceParticipant.findMany({
    where: {
      conferenceId,
      user: {
        status: "ACTIVE",
        submissions: { some: { conferenceId, status: IN_PLAY } },
      },
    },
    select: {
      user: {
        select: {
          id: true,
          institution: true,
          submissions: {
            where: { conferenceId, status: IN_PLAY },
            select: {
              id: true,
              disciplineId: true,
              institution: true,
              _count: {
                select: { assignments: { where: { status: { in: [...LIVE_ASSIGNMENT] } } } },
              },
            },
          },
        },
      },
    },
  });
  const loads = await tx.assignment.groupBy({
    by: ["reviewerId"],
    where: { status: { in: [...LIVE_ASSIGNMENT] }, submission: { conferenceId } },
    _count: { _all: true },
  });
  const loadOf = new Map(loads.map((row) => [row.reviewerId, row._count._all]));

  return participants.map(({ user }) => ({
    id: user.id,
    institution: user.institution ?? user.submissions[0]?.institution ?? null,
    disciplineIds: user.submissions
      .map((submission) => submission.disciplineId)
      .filter((id): id is string => id !== null),
    load: loadOf.get(user.id) ?? 0,
    waiting: user.submissions.filter(
      (submission) =>
        submission.id !== forPaperId && submission._count.assignments < reviewersPerPaper,
    ).length,
  }));
}

export type FillResult = { assigned: string[]; missing: number };

/**
 * Fills a paper's open reviewer places from the participants, inside the
 * caller's transaction. Tells the organisers when places could not be filled.
 */
export async function fillReviewerPlaces(
  tx: Prisma.TransactionClient,
  submissionId: string,
  actor: Actor,
  options: { now?: Date } = {},
): Promise<FillResult> {
  const paper = await tx.submission.findUniqueOrThrow({
    where: { id: submissionId },
    select: PAPER_SELECT,
  });
  await lockConference(tx, paper.conferenceId);

  const live = paper.assignments.filter((assignment) =>
    (LIVE_ASSIGNMENT as readonly string[]).includes(assignment.status),
  );
  const needed = paper.conference.reviewersPerPaper - live.length;
  if (needed <= 0) return { assigned: [], missing: 0 };

  const eligible = eligibleReviewers({
    candidates: await loadCandidates(
      tx,
      paper.conferenceId,
      paper.conference.reviewersPerPaper,
      paper.id,
    ),
    excludedIds: [paper.authorId, ...paper.assignments.map((assignment) => assignment.reviewerId)],
    maxLoad: paper.conference.maxPapersPerReviewer,
  });
  const chosen = pickReviewers(eligible, needed, {
    disciplineId: paper.disciplineId,
    institutions: [paper.institution, paper.author.institution],
  });

  const now = options.now ?? new Date();
  const dueAt = dueDateFor(paper.conference.reviewDeadline, now);
  const ref = refOf(paper);
  // Once the organiser has notified reviewers, newcomers are told at once.
  const notifyNow = paper.conference.reviewersNotifiedAt !== null;
  const notices: Notice[] = [];

  for (const reviewerId of chosen) {
    const assignment = await tx.assignment.create({
      data: {
        submissionId: paper.id,
        reviewerId,
        assignedById: actor.id,
        dueAt,
        notifiedAt: notifyNow ? now : null,
      },
      select: { id: true },
    });
    await tx.activityLog.create({
      data: {
        action: "assignment.created",
        entityType: "Submission",
        entityId: paper.id,
        actorId: actor.id,
        actorRole: actor.role === "SYSTEM" ? null : actor.role,
        metadata: { assignmentId: assignment.id, reviewerId, automatic: true },
      },
    });
    if (notifyNow) {
      notices.push({
        userId: reviewerId,
        submissionId: paper.id,
        message: toReviewer.assignmentReceived(ref, formatDate(dueAt)),
      });
    }
  }

  const missing = needed - chosen.length;
  if (missing > 0) {
    for (const userId of await findOrganiserIds(tx, paper.conferenceId)) {
      notices.push({
        userId,
        submissionId: paper.id,
        message: toOrganiser.needsReviewers(ref, missing),
      });
    }
  }

  await queueNotices(tx, notices);
  return { assigned: chosen, missing };
}

/**
 * Matches reviewers to one paper. A paper still waiting for its first
 * reviewers moves to "under review" in the same transaction; if nobody at all
 * could be found it stays where it is.
 */
export async function assignReviewers(submissionId: string, actor: Actor): Promise<FillResult> {
  let result: FillResult = { assigned: [], missing: 0 };
  try {
    await db.$transaction(async (tx) => {
      result = await fillReviewerPlaces(tx, submissionId, actor);
      if (result.assigned.length === 0) return;

      const paper = await tx.submission.findUniqueOrThrow({
        where: { id: submissionId },
        select: { status: true },
      });
      if (paper.status === "SUBMITTED") {
        const moved = await transition({ submissionId, event: "start_review", actor, tx });
        if (!moved.ok) throw new RollBack(moved.reason);
      } else if (paper.status === "REVIEWS_COMPLETE") {
        const moved = await transition({ submissionId, event: "reopen_reviews", actor, tx });
        if (!moved.ok) throw new RollBack(moved.reason);
      }
    });
  } catch (error) {
    if (error instanceof RollBack) return { assigned: [], missing: 0 };
    throw error;
  }
  kickEmailDispatch();
  return result;
}

export type MatchingSummary = { papers: number; assigned: number; stillShort: number };

/**
 * Matches every paper in a conference that is waiting for reviewers or short
 * of them. Run by the daily job once the call closes, or by an organiser.
 * Reviewers are not emailed here; the organisers are told matching is done
 * and can then notify them.
 */
export async function runMatching(conferenceId: string, actor: Actor): Promise<MatchingSummary> {
  const papers = await db.submission.findMany({
    where: { conferenceId, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    orderBy: { submittedAt: "asc" },
    select: { id: true },
  });

  const summary: MatchingSummary = { papers: papers.length, assigned: 0, stillShort: 0 };
  for (const paper of papers) {
    const result = await assignReviewers(paper.id, actor);
    summary.assigned += result.assigned.length;
    if (result.missing > 0) summary.stillShort += 1;
  }

  await db.$transaction(async (tx) => {
    const conference = await tx.conference.update({
      where: { id: conferenceId },
      data: { matchedAt: new Date() },
      select: { name: true, reviewersNotifiedAt: true },
    });
    await tx.activityLog.create({
      data: {
        action: "conference.matching_run",
        entityType: "Conference",
        entityId: conferenceId,
        actorId: actor.id,
        actorRole: actor.role === "SYSTEM" ? null : actor.role,
        metadata: summary,
      },
    });
    // Tell the organisers, unless an organiser ran it themselves just now.
    if (summary.assigned > 0 && actor.id === null) {
      const message = toOrganiser.reviewersMatched({
        conferenceId,
        conferenceName: conference.name,
        papers: summary.papers,
        alreadyNotified: conference.reviewersNotifiedAt !== null,
      });
      await queueNotices(
        tx,
        (await findOrganiserIds(tx, conferenceId)).map((userId) => ({ userId, message })),
      );
    }
  });
  kickEmailDispatch();
  return summary;
}

/**
 * Emails every reviewer who has papers waiting in this conference, once each,
 * with how many and when they are due. Pressing it again sends a reminder to
 * those who still have reviews open.
 */
export async function notifyReviewers(
  conferenceId: string,
  actor: Actor,
): Promise<{ reviewers: number; papers: number }> {
  const result = await db.$transaction(async (tx) => {
    const conference = await tx.conference.findUniqueOrThrow({
      where: { id: conferenceId },
      select: { name: true, reviewersNotifiedAt: true },
    });
    const open = await tx.assignment.findMany({
      where: {
        status: { in: ["PENDING", "ACCEPTED"] },
        submission: { conferenceId, status: "UNDER_REVIEW" },
      },
      select: { id: true, reviewerId: true, dueAt: true },
    });

    const byReviewer = new Map<string, { count: number; dueAt: Date }>();
    for (const assignment of open) {
      const entry = byReviewer.get(assignment.reviewerId);
      byReviewer.set(assignment.reviewerId, {
        count: (entry?.count ?? 0) + 1,
        dueAt: entry && entry.dueAt < assignment.dueAt ? entry.dueAt : assignment.dueAt,
      });
    }

    const reminder = conference.reviewersNotifiedAt !== null;
    await queueNotices(
      tx,
      [...byReviewer.entries()].map(([userId, { count, dueAt }]) => ({
        userId,
        message: toReviewer.papersWaiting({
          conferenceName: conference.name,
          count,
          dueOn: formatDate(dueAt),
          reminder,
        }),
      })),
    );

    const now = new Date();
    await tx.assignment.updateMany({
      where: { id: { in: open.map((assignment) => assignment.id) }, notifiedAt: null },
      data: { notifiedAt: now },
    });
    await tx.conference.update({
      where: { id: conferenceId },
      data: { reviewersNotifiedAt: now },
    });
    await tx.activityLog.create({
      data: {
        action: reminder ? "conference.reviewers_reminded" : "conference.reviewers_notified",
        entityType: "Conference",
        entityId: conferenceId,
        actorId: actor.id,
        actorRole: actor.role === "SYSTEM" ? null : actor.role,
        metadata: { reviewers: byReviewer.size, papers: open.length },
      },
    });
    return { reviewers: byReviewer.size, papers: open.length };
  });
  kickEmailDispatch();
  return result;
}

/**
 * Decides what happens after a paper's reviews change — a review submitted,
 * a reviewer declining or being removed. Called inside that change's
 * transaction.
 *
 *   - Someone still has it to review, or it is short of reviewers: wait.
 *   - Otherwise the reviews are complete, and the organisers are told it is
 *     ready for a decision.
 *
 * Returns whether the reviews are now complete.
 */
export async function settleReviews(
  tx: Prisma.TransactionClient,
  submissionId: string,
  actor: Actor,
): Promise<boolean> {
  const paper = await tx.submission.findUniqueOrThrow({
    where: { id: submissionId },
    select: {
      status: true,
      conference: { select: { reviewersPerPaper: true } },
      assignments: {
        select: { status: true, review: { select: { status: true } } },
      },
    },
  });
  if (paper.status !== "UNDER_REVIEW") return false;

  const open = paper.assignments.filter(
    (assignment) => assignment.status === "PENDING" || assignment.status === "ACCEPTED",
  );
  if (open.length > 0) return false;

  const finished = paper.assignments.filter(
    (assignment) => assignment.status === "COMPLETED" && assignment.review?.status === "SUBMITTED",
  ).length;
  // Short of reviewers because someone declined and nobody could replace
  // them: wait for the organiser to assign one, rather than deciding on less.
  if (finished === 0 || finished < paper.conference.reviewersPerPaper) return false;

  const moved = await transition({ submissionId, event: "complete_reviews", actor, tx });
  if (!moved.ok) throw new RollBack(moved.reason);
  return true;
}
