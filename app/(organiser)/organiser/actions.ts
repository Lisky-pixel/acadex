"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/guards";
import { getRequestMetadata } from "@/lib/auth/request";
import { type FormState, zodFieldErrors } from "@/lib/auth/schemas";
import { requestConference } from "@/lib/billing";
import { assignManually, decide, removeReviewer } from "@/lib/conferences";
import { requireOrganiserOf } from "@/lib/conferences/guard";
import { conferenceSchema } from "@/lib/conferences/schema";
import { isUuid } from "@/lib/format";
import { notifyReviewers, runMatching } from "@/lib/matching";
import { replaceJoinToken } from "@/lib/participants";

/**
 * Server actions for organisers. Every action about a conference starts with
 * `requireOrganiserOf`, so an organiser can act only on conferences they run.
 */

function conferencePath(id: string) {
  return `/organiser/conferences/${id}`;
}

function paperPath(conferenceId: string, paperId: string) {
  return `${conferencePath(conferenceId)}/papers/${paperId}`;
}

export async function runMatchingAction(_state: FormState, formData: FormData): Promise<FormState> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const user = await requireOrganiserOf(conferenceId);

  const summary = await runMatching(conferenceId, user);
  revalidatePath(conferencePath(conferenceId));

  if (summary.papers === 0)
    return { success: true, values: { message: "No papers are waiting for reviewers." } };
  const short =
    summary.stillShort > 0
      ? ` ${summary.stillShort} ${summary.stillShort === 1 ? "paper still needs" : "papers still need"} reviewers; nobody suitable was free.`
      : "";
  return {
    success: true,
    values: {
      message: `${summary.assigned} reviewer ${summary.assigned === 1 ? "place" : "places"} filled across ${summary.papers} ${summary.papers === 1 ? "paper" : "papers"}.${short}`,
    },
  };
}

export async function assignReviewerAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const paperId = String(formData.get("paperId") ?? "");
  const reviewerId = String(formData.get("reviewerId") ?? "");
  const user = await requireOrganiserOf(conferenceId);
  if (!isUuid(paperId) || !isUuid(reviewerId)) return { error: "Choose a reviewer." };

  const result = await assignManually(user, conferenceId, paperId, reviewerId);
  if (!result.ok) {
    const message = {
      not_found: "This paper could not be found.",
      not_assignable: "This paper has been decided, so it cannot be given to a reviewer.",
      already_asked: "That reviewer has already been asked to review this paper.",
      not_a_reviewer: "That person cannot review this paper.",
    }[result.reason];
    return { error: message };
  }
  revalidatePath(paperPath(conferenceId, paperId));
  return { success: true };
}

export async function removeReviewerAction(formData: FormData): Promise<void> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const paperId = String(formData.get("paperId") ?? "");
  const assignmentId = String(formData.get("assignmentId") ?? "");
  const user = await requireOrganiserOf(conferenceId);
  if (!isUuid(paperId) || !isUuid(assignmentId)) return;

  await removeReviewer(user, conferenceId, paperId, assignmentId);
  revalidatePath(paperPath(conferenceId, paperId));
}

export async function decideAction(_state: FormState, formData: FormData): Promise<FormState> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const paperId = String(formData.get("paperId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "");
  const user = await requireOrganiserOf(conferenceId);
  if (!isUuid(paperId)) return { error: "This paper could not be found." };
  if (decision !== "accept" && decision !== "reject") {
    return { fieldErrors: { decision: ["Choose accept or reject."] }, values: { note } };
  }

  const { ip } = await getRequestMetadata();
  const result = await decide(user, conferenceId, paperId, decision === "accept", note, ip);
  if (!result.ok) {
    return {
      error:
        result.reason === "changed_meanwhile"
          ? "Someone else changed this paper a moment ago. Reload the page to see it."
          : "A decision cannot be made on this paper now.",
      values: { note },
    };
  }
  revalidatePath(paperPath(conferenceId, paperId));
  revalidatePath(conferencePath(conferenceId));
  return { success: true };
}

// ── The private link and the reviewers ─────────────────────────────────────

/** Replaces the conference's signup link; the old one stops working. */
export async function replaceLinkAction(formData: FormData): Promise<void> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const user = await requireOrganiserOf(conferenceId);
  await replaceJoinToken(user, conferenceId);
  revalidatePath(conferencePath(conferenceId));
}

/** Emails every reviewer their papers; pressing it again sends a reminder. */
export async function notifyReviewersAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const conferenceId = String(formData.get("conferenceId") ?? "");
  const user = await requireOrganiserOf(conferenceId);
  const result = await notifyReviewers(conferenceId, user);
  revalidatePath(conferencePath(conferenceId));
  return {
    success: true,
    values: {
      message:
        result.reviewers === 0
          ? "No reviewer has a review waiting."
          : `Emailed ${result.reviewers} ${result.reviewers === 1 ? "reviewer" : "reviewers"} about ${result.papers} ${result.papers === 1 ? "review" : "reviews"}.`,
    },
  };
}

// ── Requesting a conference ────────────────────────────────────────────────

const CONFERENCE_FIELDS = [
  "name",
  "description",
  "venue",
  "startsOn",
  "endsOn",
  "submissionsOpenAt",
  "submissionsCloseAt",
  "reviewDeadline",
  "reviewersPerPaper",
  "maxPapersPerReviewer",
  "doubleBlind",
  "submissionFormat",
  "topics",
  "expectedPapers",
] as const;

export async function requestConferenceAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("ORGANISER");

  const values: Record<string, string> = Object.fromEntries(
    CONFERENCE_FIELDS.map((name) => [name, String(formData.get(name) ?? "")]),
  );
  // The package and its limit come from the expected papers, not the form.
  const parsed = conferenceSchema.safeParse({ ...values, packageName: "", submissionLimit: "" });
  const expected = Number(values.expectedPapers);
  const expectedValid = Number.isInteger(expected) && expected >= 1 && expected <= 100_000;

  if (!parsed.success || !expectedValid) {
    return {
      fieldErrors: {
        ...(parsed.success ? {} : zodFieldErrors(parsed.error)),
        ...(expectedValid
          ? {}
          : { expectedPapers: ["Enter roughly how many papers you expect, for example 40."] }),
      },
      values,
    };
  }

  const { invoiceId } = await requestConference(user, parsed.data, expected);
  revalidatePath("/organiser");
  redirect(`/organiser/invoices/${invoiceId}?requested=1`);
}
