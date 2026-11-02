// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SessionUser } from "@/lib/auth/session";
import { decide } from "@/lib/conferences";
import { db } from "@/lib/db";
import { toUserReviewDTOs } from "@/lib/dto/submission";
import type { Role } from "@/lib/generated/prisma/client";
import { notifyReviewers, runMatching } from "@/lib/matching";
import { findParticipants, joinByToken, newJoinToken, replaceJoinToken } from "@/lib/participants";
import { declineAssignment, saveReview, submitReview } from "@/lib/reviews";
import { createDraft, findOwnReviews, submitPaper, updatePaper } from "@/lib/submissions";
import { cleanUpTestUsers, dbAvailable, testEmail } from "@/lib/test/db";
import { SYSTEM_ACTOR } from "@/lib/workflow/state-machine";

/**
 * The whole conference flow against the real database: participants join by
 * the private link and submit, papers are matched among them (never to their
 * own author), the organiser emails the reviewers, a reviewer declines with a
 * conflict, reviews come in on the 3-point scale, the organiser decides, and
 * the author reads anonymous reviews. Every step goes through the same
 * functions the pages call.
 */

const TAG = randomUUID().slice(0, 8);

async function person(role: Role, institution: string): Promise<SessionUser> {
  return db.user.create({
    data: {
      email: testEmail(role.toLowerCase()),
      name: `${role} ${TAG} ${randomUUID().slice(0, 4)}`,
      role,
      status: "ACTIVE",
      institution,
    },
    select: { id: true, email: true, name: true, role: true, status: true },
  });
}

describe.skipIf(!dbAvailable)("a paper's journey through a conference", () => {
  let disciplineId: string;
  let conferenceId: string;
  let token: string;
  let author: SessionUser;
  let organiser: SessionUser;
  const others: SessionUser[] = [];
  let paperId: string;

  beforeAll(async () => {
    disciplineId = (
      await db.discipline.create({ data: { name: `Test discipline ${TAG}` }, select: { id: true } })
    ).id;

    author = await person("USER", "Test University of Lagos");
    organiser = await person("ORGANISER", "Organisers Ltd");
    for (let i = 0; i < 4; i++) others.push(await person("USER", `Elsewhere ${i} ${TAG}`));

    const day = 86_400_000;
    token = newJoinToken();
    conferenceId = (
      await db.conference.create({
        data: {
          name: `Test conference ${TAG}`,
          slug: `test-conference-${TAG}`,
          status: "ACTIVE",
          joinToken: token,
          submissionsOpenAt: new Date(Date.now() - day),
          submissionsCloseAt: new Date(Date.now() + 10 * day),
          reviewDeadline: new Date(Date.now() + 30 * day),
          reviewersPerPaper: 2,
          maxPapersPerReviewer: 3,
          doubleBlind: true,
          submissionFormat: "ABSTRACT_ONLY",
          topics: ["Testing"],
          organisers: { create: { userId: organiser.id } },
        },
        select: { id: true },
      })
    ).id;
  });

  afterAll(async () => {
    await cleanUpTestUsers();
    await db.conference.deleteMany({ where: { id: conferenceId } });
    await db.discipline.deleteMany({ where: { id: disciplineId } });
  });

  const details = (who: SessionUser, title = "A study of testing") => ({
    title,
    authorNames: "A. Author, B. Author",
    contactEmail: who.email,
    institution: "Test University",
    topic: "Testing",
    disciplineId,
    disciplineOther: null,
    paperType: "QUANTITATIVE" as const,
    abstract: "An abstract long enough to count as one, describing a study of testing.",
  });

  it("takes papers only from people who joined through the link", async () => {
    expect(await createDraft(author, conferenceId, details(author), false)).toEqual({
      ok: false,
      reason: "not_participant",
    });
    expect(await joinByToken(author.id, "not-the-token")).toMatchObject({
      ok: false,
      reason: "invalid_link",
    });

    for (const who of [author, ...others]) {
      expect(await joinByToken(who.id, token)).toEqual({ ok: true, conferenceId });
    }
    // Joining twice is harmless.
    expect(await joinByToken(author.id, token)).toEqual({ ok: true, conferenceId });
    expect(await findParticipants(conferenceId)).toHaveLength(5);
  });

  it("stops the old link working when it is replaced, and keeps everyone joined", async () => {
    await replaceJoinToken(organiser, conferenceId);
    const late = await person("USER", "Late University");
    expect(await joinByToken(late.id, token)).toMatchObject({ ok: false, reason: "invalid_link" });

    token = (await db.conference.findUniqueOrThrow({ where: { id: conferenceId } })).joinToken!;
    expect(await findParticipants(conferenceId)).toHaveLength(5);
  });

  it("is drafted and submitted, and the submitter is told", async () => {
    const draft = await createDraft(author, conferenceId, details(author), false);
    expect(draft.ok).toBe(true);
    paperId = (draft as { id: string }).id;

    expect(await submitPaper(author, paperId, false)).toEqual({
      ok: false,
      reason: "no_declaration",
    });
    expect(await submitPaper(author, paperId, true)).toEqual({ ok: true });

    const paper = await db.submission.findUniqueOrThrow({ where: { id: paperId } });
    expect(paper.status).toBe("SUBMITTED");
    expect(paper.reference).toMatch(/^APR-\d{4}-\d{4}$/);
    expect(
      await db.notification.count({ where: { userId: author.id, type: "SUBMISSION_RECEIVED" } }),
    ).toBe(1);

    // Still editable until reviewers have it.
    expect(await updatePaper(author, paperId, details(author, "Retitled"), false)).toEqual({
      ok: true,
    });

    // Everyone else submits a paper too: they are the reviewers.
    for (const [i, who] of others.entries()) {
      const theirs = await createDraft(who, conferenceId, details(who, `Paper ${i}`), false);
      expect(theirs.ok).toBe(true);
      expect(await submitPaper(who, (theirs as { id: string }).id, true)).toEqual({ ok: true });
    }
  });

  it("is matched to two participants, never its own author, with workloads even", async () => {
    const summary = await runMatching(conferenceId, SYSTEM_ACTOR);
    expect(summary).toMatchObject({ papers: 5, assigned: 10, stillShort: 0 });

    const assignments = await db.assignment.findMany({
      where: { submission: { conferenceId } },
      select: { reviewerId: true, notifiedAt: true, submission: { select: { authorId: true } } },
    });
    expect(assignments).toHaveLength(10);
    for (const assignment of assignments) {
      expect(assignment.reviewerId).not.toBe(assignment.submission.authorId);
      // Nobody is emailed until the organiser says so.
      expect(assignment.notifiedAt).toBeNull();
    }
    const loads = new Map<string, number>();
    for (const { reviewerId } of assignments) {
      loads.set(reviewerId, (loads.get(reviewerId) ?? 0) + 1);
    }
    expect([...loads.values()].sort()).toEqual([2, 2, 2, 2, 2]);

    const paper = await db.submission.findUniqueOrThrow({ where: { id: paperId } });
    expect(paper.status).toBe("UNDER_REVIEW");
    // Locked now.
    expect(await updatePaper(author, paperId, details(author), false)).toEqual({
      ok: false,
      reason: "not_editable",
    });
    // The organiser hears that matching ran.
    expect(
      await db.notification.count({ where: { userId: organiser.id, type: "REVIEWERS_MATCHED" } }),
    ).toBe(1);
  });

  it("emails the reviewers when the organiser presses the button, and again as a reminder", async () => {
    expect(await notifyReviewers(conferenceId, organiser)).toEqual({ reviewers: 5, papers: 10 });
    expect(
      await db.assignment.count({ where: { submission: { conferenceId }, notifiedAt: null } }),
    ).toBe(0);
    const conference = await db.conference.findUniqueOrThrow({ where: { id: conferenceId } });
    expect(conference.reviewersNotifiedAt).not.toBeNull();

    expect(await notifyReviewers(conferenceId, organiser)).toEqual({ reviewers: 5, papers: 10 });
    expect(
      await db.activityLog.count({
        where: { action: "conference.reviewers_reminded", entityId: conferenceId },
      }),
    ).toBe(1);
  });

  it("goes to someone else when a reviewer declares a conflict", async () => {
    const first = await db.assignment.findFirstOrThrow({ where: { submissionId: paperId } });
    const reviewer = others.find((r) => r.id === first.reviewerId)!;

    expect(await declineAssignment(reviewer, paperId, { reason: "", conflict: true })).toEqual({
      ok: true,
    });

    const live = await db.assignment.findMany({
      where: { submissionId: paperId, status: { in: ["PENDING", "ACCEPTED"] } },
    });
    expect(live).toHaveLength(2);
    expect(live.map((a) => a.reviewerId)).not.toContain(reviewer.id);
    expect(live.map((a) => a.reviewerId)).not.toContain(author.id);
    // Reviewers were already emailed, so the replacement is emailed at once.
    for (const assignment of live) expect(assignment.notifiedAt).not.toBeNull();
    expect(await db.assignment.findFirstOrThrow({ where: { id: first.id } })).toMatchObject({
      status: "DECLINED",
      conflictDeclared: true,
    });
  });

  it("is reviewed on the 3-point scale, and the organiser hears of each review", async () => {
    const live = await db.assignment.findMany({
      where: { submissionId: paperId, status: { in: ["PENDING", "ACCEPTED"] } },
      orderBy: { assignedAt: "asc" },
    });
    const [one, two] = live.map((a) => others.find((r) => r.id === a.reviewerId)!);

    // A score with no justification is not a review.
    await saveReview(one!, paperId, {
      score: 3,
      justification: "",
      comments: "Excellent work, clearly written and well argued.",
    });
    expect(await submitReview(one!, paperId)).toMatchObject({ ok: false, reason: "incomplete" });

    await saveReview(one!, paperId, {
      score: 3,
      justification: "Sound methods and a clear contribution.",
      comments: "Excellent work, clearly written and well argued.",
    });
    expect(await submitReview(one!, paperId)).toEqual({ ok: true });
    // Sent reviews cannot be changed.
    expect(
      await saveReview(one!, paperId, { score: 1, justification: "x", comments: "x" }),
    ).toEqual({ ok: false, reason: "not_editable" });
    expect(
      await db.notification.count({ where: { userId: organiser.id, type: "REVIEW_SUBMITTED" } }),
    ).toBe(1);

    // The reviews disagree; there is no tie-breaker, the organiser decides.
    await saveReview(two!, paperId, {
      score: 1,
      justification: "The sample is too small to support the claims.",
      comments: "Weak methods; the conclusions go beyond the data.",
    });
    expect(await submitReview(two!, paperId)).toEqual({ ok: true });

    expect(
      await db.assignment.count({ where: { submissionId: paperId, isTiebreaker: true } }),
    ).toBe(0);
    expect((await db.submission.findUniqueOrThrow({ where: { id: paperId } })).status).toBe(
      "REVIEWS_COMPLETE",
    );
    expect(
      await db.notification.count({ where: { userId: organiser.id, type: "REVIEWS_COMPLETE" } }),
    ).toBe(1);
  });

  it("is decided by the organiser, and the submitter reads anonymous reviews", async () => {
    expect(await findOwnReviews(author.id, paperId)).toHaveLength(0);

    expect(await decide(organiser, conferenceId, paperId, true, "Well done.")).toEqual({
      ok: true,
    });
    const paper = await db.submission.findUniqueOrThrow({ where: { id: paperId } });
    expect(paper).toMatchObject({ status: "ACCEPTED", decisionNote: "Well done." });

    const reviews = toUserReviewDTOs(await findOwnReviews(author.id, paperId));
    expect(reviews.map((r) => r.reviewer)).toEqual(["Reviewer 1", "Reviewer 2"]);
    expect(reviews.map((r) => r.score)).toEqual([3, 1]);
    expect(reviews[0]!.justification).toBe("Sound methods and a clear contribution.");
    const text = JSON.stringify(reviews);
    for (const reviewer of others) {
      expect(text).not.toContain(reviewer.name);
      expect(text).not.toContain(reviewer.email);
    }
    expect(
      await db.notification.count({ where: { userId: author.id, type: "DECISION_MADE" } }),
    ).toBe(1);
  });

  it("refuses a decision from an organiser of another conference", async () => {
    const outsider = await person("ORGANISER", "Elsewhere");
    expect(await decide(outsider, conferenceId, paperId, false, "")).toMatchObject({ ok: false });
  });
});
