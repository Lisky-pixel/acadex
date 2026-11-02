import { randomBytes } from "node:crypto";
import type { SessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { isOpenForPapers } from "@/lib/submissions";

/**
 * A conference's participants, and the private link they join through.
 *
 * Only organisers sign up from the home page. Authors join one conference at
 * a time through its private link (/join/<token>); once joined, they can
 * submit papers to it, and after the call closes they review other
 * participants' papers. One account can join several conferences, and sees
 * only the conferences it has joined.
 */

/** A new link secret: 24 random bytes, URL-safe. */
export function newJoinToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Gives a conference a link if it has none. Called on approval and creation. */
export async function ensureJoinToken(
  tx: Prisma.TransactionClient,
  conferenceId: string,
): Promise<void> {
  await tx.conference.updateMany({
    where: { id: conferenceId, joinToken: null },
    data: { joinToken: newJoinToken() },
  });
}

/**
 * Replaces a conference's link, for when it has been shared too widely. The
 * old link stops working at once; people who already joined stay joined.
 */
export async function replaceJoinToken(actor: SessionUser, conferenceId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.conference.update({
      where: { id: conferenceId },
      data: { joinToken: newJoinToken() },
    });
    await tx.activityLog.create({
      data: {
        action: "conference.link_replaced",
        entityType: "Conference",
        entityId: conferenceId,
        actorId: actor.id,
        actorRole: actor.role,
      },
    });
  });
}

const PUBLIC_SELECT = {
  id: true,
  name: true,
  description: true,
  venue: true,
  startsOn: true,
  endsOn: true,
  submissionsOpenAt: true,
  submissionsCloseAt: true,
  status: true,
} satisfies Prisma.ConferenceSelect;

export type JoinableConference = {
  id: string;
  name: string;
  description: string | null;
  venue: string | null;
  startsOn: string | null;
  endsOn: string | null;
  opensAt: string;
  closesAt: string;
  /** Live and before its closing date: people can join. */
  open: boolean;
  /** Not yet open for papers, but people can already join. */
  upcoming: boolean;
};

/** The conference behind a link, or null if the link is unknown or replaced. */
export async function findConferenceByToken(token: string): Promise<JoinableConference | null> {
  if (!token || token.length > 100) return null;
  const conference = await db.conference.findUnique({
    where: { joinToken: token },
    select: PUBLIC_SELECT,
  });
  if (!conference || conference.status !== "ACTIVE") return null;
  const now = new Date();
  return {
    id: conference.id,
    name: conference.name,
    description: conference.description,
    venue: conference.venue,
    startsOn: conference.startsOn?.toISOString() ?? null,
    endsOn: conference.endsOn?.toISOString() ?? null,
    opensAt: conference.submissionsOpenAt.toISOString(),
    closesAt: conference.submissionsCloseAt.toISOString(),
    open: now < conference.submissionsCloseAt,
    upcoming: now < conference.submissionsOpenAt,
  };
}

export type JoinResult =
  { ok: true; conferenceId: string } | { ok: false; reason: "invalid_link" | "closed" };

/**
 * Adds someone to a conference through its link, inside the caller's
 * transaction if one is given. Joining twice changes nothing.
 */
export async function joinByToken(
  userId: string,
  token: string,
  tx: Prisma.TransactionClient = db,
): Promise<JoinResult> {
  const conference = await tx.conference.findUnique({
    where: { joinToken: token },
    select: { id: true, status: true, submissionsCloseAt: true },
  });
  if (!conference || conference.status !== "ACTIVE") return { ok: false, reason: "invalid_link" };
  if (new Date() >= conference.submissionsCloseAt) return { ok: false, reason: "closed" };

  await tx.conferenceParticipant.upsert({
    where: { conferenceId_userId: { conferenceId: conference.id, userId } },
    create: { conferenceId: conference.id, userId },
    update: {},
  });
  return { ok: true, conferenceId: conference.id };
}

export async function isParticipant(userId: string, conferenceId: string): Promise<boolean> {
  return (await db.conferenceParticipant.count({ where: { userId, conferenceId } })) > 0;
}

/** The conferences this person has joined, open or not, newest first. */
export async function findJoinedConferences(userId: string, now: Date = new Date()) {
  const rows = await db.conferenceParticipant.findMany({
    where: { userId, conference: { status: "ACTIVE" } },
    orderBy: { joinedAt: "desc" },
    select: {
      conference: {
        select: {
          id: true,
          name: true,
          description: true,
          venue: true,
          submissionsOpenAt: true,
          submissionsCloseAt: true,
          reviewDeadline: true,
          status: true,
        },
      },
    },
  });
  return rows.map(({ conference }) => ({
    id: conference.id,
    name: conference.name,
    description: conference.description,
    venue: conference.venue,
    opensAt: conference.submissionsOpenAt.toISOString(),
    closesAt: conference.submissionsCloseAt.toISOString(),
    reviewDeadline: conference.reviewDeadline.toISOString(),
    acceptingPapers: isOpenForPapers(conference, now),
    upcoming: now < conference.submissionsOpenAt,
  }));
}

export type JoinedConference = Awaited<ReturnType<typeof findJoinedConferences>>[number];

/** Each participant of a conference, with their papers and their reviewing. */
export async function findParticipants(conferenceId: string) {
  const [participants, assignments] = await Promise.all([
    db.conferenceParticipant.findMany({
      where: { conferenceId },
      orderBy: { joinedAt: "asc" },
      select: {
        joinedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            institution: true,
            status: true,
            submissions: {
              where: { conferenceId, status: { notIn: ["DRAFT", "WITHDRAWN"] } },
              select: { id: true },
            },
          },
        },
      },
    }),
    db.assignment.groupBy({
      by: ["reviewerId", "status"],
      where: { submission: { conferenceId } },
      _count: { _all: true },
    }),
  ]);

  const counts = new Map<string, { assigned: number; done: number }>();
  for (const row of assignments) {
    const entry = counts.get(row.reviewerId) ?? { assigned: 0, done: 0 };
    if (["PENDING", "ACCEPTED", "COMPLETED"].includes(row.status)) {
      entry.assigned += row._count._all;
    }
    if (row.status === "COMPLETED") entry.done += row._count._all;
    counts.set(row.reviewerId, entry);
  }

  return participants.map(({ joinedAt, user }) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    institution: user.institution,
    confirmed: user.status === "ACTIVE",
    joinedAt: joinedAt.toISOString(),
    papers: user.submissions.length,
    reviewsAssigned: counts.get(user.id)?.assigned ?? 0,
    reviewsDone: counts.get(user.id)?.done ?? 0,
  }));
}

export type ParticipantDTO = Awaited<ReturnType<typeof findParticipants>>[number];
